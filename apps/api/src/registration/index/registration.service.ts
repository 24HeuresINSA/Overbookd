import { BadRequestException } from "@nestjs/common";
import {
  STAFF_REGISTERED,
  VOLUNTEER_REGISTERED,
} from "@overbookd/domain-events";
import {
  RegistrationCompletedStep,
  RegistrationFormStep,
  RegistrationFormStepUser,
  RegistrationFormStepWithoutData,
  RegistrationLoginStep,
  registrationSteps,
} from "@overbookd/http";
import { oidcRoles } from "@overbookd/oidc";
import {
  ApplyFor,
  ExistingAccountFulfilledRegistration,
  FulfilledRegistration,
  LOGIN_REQUIRED,
  MemberRegistered,
  Membership,
  NewcomerRepository,
  RegisterNewcomer,
  Registree,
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
  newcomers: Readonly<Pick<NewcomerRepository, "isRegistrationCompleted">>;
  user: Readonly<UserForRegistrationRepository>;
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
    if (zitadelUser) return { next: registrationSteps.LOGIN };
    return { next: registrationSteps.FORM };
  }

  async checkAuthenticatedUser(
    user: RequestHydratedUser,
    withFormData: boolean,
  ): Promise<RegistrationFormStep | RegistrationCompletedStep> {
    if (!user.id) {
      if (user.zitadelRoles.includes(oidcRoles.GUEST)) {
        const form: ExistingAccountFulfilledRegistration = {
          email: user.email,
          firstName: user.givenName,
          lastName: user.familyName,
          nickname: user.nickname,
          mobilePhone: user.phoneNumber,
          birthDate: user.birthDate,
          teams: [],
          hasApprovedEULA: true,
          status: registrationAccountStatuses.EXISTING,
        };
        try {
          const account = { email: user.email, accountId: user.zitadelId };
          await this.member.register.withExistingAccount(account, form, STAFF);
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

    const isCompleted = await this.repository.newcomers.isRegistrationCompleted(
      user.id,
    );
    if (isCompleted) return { next: registrationSteps.COMPLETED };

    const existingUser = withFormData
      ? await this.repository.user.getById(user.id)
      : undefined;
    return {
      next: registrationSteps.FORM,
      user: existingUser,
      accountStatus: registrationAccountStatuses.EXISTING,
    };
  }

  async registerNewAccount(
    registration: FulfilledRegistration,
    token?: string,
  ): Promise<RegistrationLoginStep | RegistrationCompletedStep> {
    const membership = this.getMembership(token);
    const registree = await this.member.register.withNewAccount(
      registration,
      membership,
    );
    if (registree === LOGIN_REQUIRED) return { next: registrationSteps.LOGIN };

    await this.applyFor(registree, token);
    return { next: registrationSteps.COMPLETED };
  }

  async registerExistingAccount(
    user: RequestHydratedUser,
    registration: FulfilledRegistration,
    token?: string,
  ): Promise<RegistrationCompletedStep> {
    const membership = this.getMembership(token);
    const account = {
      email: user.email,
      accountId: user.zitadelId,
      memberId: user.id,
    };
    const registree = await this.member.register.withExistingAccount(
      account,
      registration,
      membership,
    );
    await this.updateZitadelUser(user.zitadelId, registree);
    await this.applyFor(registree, token);
    return { next: registrationSteps.COMPLETED };
  }

  private getMembership(token?: string): Membership {
    if (!token) return VOLUNTEER;
    if (!checkStaffInvitationTokenValidity(token)) {
      throw new BadRequestException("Le lien d'invitation a expiré");
    }
    return STAFF;
  }

  private async applyFor(
    registree: MemberRegistered,
    token?: string,
  ): Promise<void> {
    if (token) await this.member.applyFor.staff(registree.id);
    else await this.member.applyFor.volunteer(registree.id);

    this.publishNewcomerRegisteredEvent(registree);
  }

  private updateZitadelUser(zitadelId: string, registree: Registree) {
    return this.service.zitadel.updateZitadelUser(zitadelId, {
      profile: {
        givenName: registree.firstName,
        familyName: registree.lastName,
        nickName: registree.nickname,
      },
      phoneNumber: registree.mobilePhone,
      dateOfBirth: registree.birthDate,
    });
  }

  private publishNewcomerRegisteredEvent(registree: MemberRegistered) {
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
