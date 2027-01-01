import { BadRequestException } from "@nestjs/common";
import {
  STAFF_REGISTERED,
  VOLUNTEER_REGISTERED,
} from "@overbookd/domain-events";
import {
  AuthenticatedNewcomerForm,
  RegistrationCompletedStep,
  RegistrationFormStep,
  RegistrationFormStepUser,
  RegistrationFormStepWithoutData,
  RegistrationLoginStep,
  UnauthenticatedNewcomerForm,
  registrationSteps,
} from "@overbookd/http";
import { oidcRoles } from "@overbookd/oidc";
import { BE_AFFECTED } from "@overbookd/permission";
import {
  ApplyFor,
  BaseFulfilledRegistration,
  Membership,
  NewcomerRegistered,
  NewcomerRepository,
  RegisterNewcomer,
  STAFF,
  VOLUNTEER,
  isStaffRegistered,
  isVolunteerRegistered,
  normalizeEmail,
  registrationAccountStatuses,
} from "@overbookd/registration";
import { RequestHydratedUser } from "../../authentication-zitadel/request-hydrated-user";
import { DomainEventService } from "../../domain-event/domain-event.service";
import { ZitadelService } from "../../user/zitadel.service";
import { checkStaffInvitationTokenValidity } from "../membership-application/staff/jwt.utils";

type Member = {
  register: Readonly<RegisterNewcomer>;
  applyFor: Readonly<ApplyFor>;
};

type Service = {
  event: Readonly<DomainEventService>;
  zitadel: Readonly<ZitadelService>;
};

export type UserForRegistrationRepository = {
  getById: (id: number) => Promise<RegistrationFormStepUser>;
};

type Repository = {
  user: Readonly<UserForRegistrationRepository>;
  newcomers: Readonly<Pick<NewcomerRepository, "hasCurrentApplication">>;
};

export class RegistrationService {
  constructor(
    private readonly member: Member,
    private readonly service: Service,
    private readonly repository: Repository,
  ) {}

  async checkUnauthenticatedUser(
    email: string,
  ): Promise<RegistrationLoginStep | RegistrationFormStepWithoutData> {
    const zitadelUser = await this.service.zitadel.getZitadelUserByEmail(
      normalizeEmail(email),
    );

    if (!zitadelUser) {
      return { next: registrationSteps.FORM };
    }

    return { next: registrationSteps.LOGIN };
  }

  async checkAuthenticatedUser(
    user: RequestHydratedUser,
    withFormData: boolean,
  ): Promise<RegistrationFormStep | RegistrationCompletedStep> {
    if (!user.id) {
      if (user.zitadelRoles.includes(oidcRoles.GUEST)) {
        const form: BaseFulfilledRegistration = {
          email: user.email,
          firstName: user.givenName,
          lastName: user.familyName,
          nickname: user.nickname,
          mobilePhone: user.phoneNumber,
          birthDate: user.birthDate,
          teams: [],
          hasApprovedEULA: true,
        };
        try {
          await this.member.register.upsertFromOidc(form, STAFF, {
            oidcId: user.zitadelId,
          });
          return { next: registrationSteps.COMPLETED };
        } catch {
          // Invalid form (like phone or birthDate missing)
        }
      }

      const zitadelUser = withFormData
        ? {
            email: user.email,
            firstName: user.givenName,
            lastName: user.familyName,
            nickname: user.nickname,
            mobilePhone: user.phoneNumber,
            birthDate: user.birthDate,
          }
        : undefined;
      return {
        next: registrationSteps.FORM,
        user: zitadelUser,
        accountStatus: registrationAccountStatuses.EXISTING,
      };
    }

    if (user.can(BE_AFFECTED)) {
      return { next: registrationSteps.COMPLETED };
    }

    const hasCurrentApplication =
      await this.repository.newcomers.hasCurrentApplication(user.id);
    if (hasCurrentApplication) {
      return { next: registrationSteps.COMPLETED };
    }

    const existingUser = withFormData
      ? await this.repository.user.getById(user.id)
      : undefined;
    return {
      next: registrationSteps.FORM,
      user: existingUser,
      accountStatus: registrationAccountStatuses.EXISTING,
    };
  }

  async registerUnauthenticated(
    form: UnauthenticatedNewcomerForm,
    token?: string,
  ): Promise<void> {
    const membership = this.validateInvitationAndGetMembership(token);

    const registree = await this.member.register.createNewAccount(
      form,
      membership,
    );

    await this.applyForMembership(registree.id, membership);
    this.publishNewcomerRegisteredEvent(registree);
  }

  async registerAuthenticated(
    user: RequestHydratedUser,
    form: AuthenticatedNewcomerForm,
    token?: string,
  ): Promise<void> {
    const membership = this.validateInvitationAndGetMembership(token);

    const registree = await this.member.register.upsertExistingAccount(
      { ...form, email: user.email },
      membership,
      {
        oidcId: user.zitadelId,
        id: user.id,
        isEnrolled: user.can(BE_AFFECTED),
      },
    );

    await this.applyForMembership(registree.id, membership);
    this.publishNewcomerRegisteredEvent(registree);
  }

  private validateInvitationAndGetMembership(token?: string): Membership {
    if (!token) return VOLUNTEER;

    if (!checkStaffInvitationTokenValidity(token)) {
      throw new BadRequestException("Le lien d'invitation a expiré");
    }

    return STAFF;
  }

  private applyForMembership(
    registreeId: number,
    membership: Membership,
  ): Promise<void> {
    return membership === STAFF
      ? this.member.applyFor.staff(registreeId)
      : this.member.applyFor.volunteer(registreeId);
  }

  private publishNewcomerRegisteredEvent(
    registree: NewcomerRegistered<Membership>,
  ) {
    if (isStaffRegistered(registree)) {
      return this.service.event.publish({
        type: STAFF_REGISTERED,
        data: registree,
      });
    }

    if (isVolunteerRegistered(registree)) {
      return this.service.event.publish({
        type: VOLUNTEER_REGISTERED,
        data: registree,
      });
    }
  }
}
