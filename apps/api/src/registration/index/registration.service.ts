import { BadRequestException } from "@nestjs/common";
import {
  STAFF_REGISTERED,
  VOLUNTEER_REGISTERED,
} from "@overbookd/domain-events";
import {
  RegistrationCompletedStep,
  RegistrationFormStep,
  RegistrationFormStepUser,
  RegistrationFormStepWithData,
  RegistrationLoginStep,
  registrationSteps,
} from "@overbookd/http";
import { oidcRoles } from "@overbookd/oidc";
import { BE_AFFECTED } from "@overbookd/permission";
import {
  ApplyFor,
  ExistingAccountFulfilledRegistration,
  FulfilledRegistration,
  Membership,
  NewAccountFulfilledRegistration,
  NewcomerRegistered,
  RegisterNewcomer,
  STAFF,
  VOLUNTEER,
  isNewAccountRegistration,
  isStaffRegistered,
  isVolunteerRegistered,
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
  getZitadelIdByEmail: (email: string) => Promise<string | null>;
  getByEmail: (email: string) => Promise<RegistrationFormStepUser>;
  getById: (id: number) => Promise<RegistrationFormStepUser>;
  updateZitadelIdByEmail: (email: string, zitadelId: string) => Promise<void>;
};

export type MembershipApplicationForRegistrationRepository = {
  hasValidApplication: (id: number) => Promise<boolean>;
};

type Repository = {
  user: Readonly<UserForRegistrationRepository>;
  application: Readonly<MembershipApplicationForRegistrationRepository>;
};

export class RegistrationService {
  constructor(
    private readonly member: Member,
    private readonly service: Service,
    private readonly repository: Repository,
  ) {}

  async checkUnauthenticatedUser(
    email: string,
  ): Promise<RegistrationLoginStep | RegistrationFormStepWithData> {
    email = email.toLowerCase().trim();
    const zitadelUser = await this.service.zitadel.getZitadelUserByEmail(email);

    if (!zitadelUser) {
      const existingUser = await this.repository.user.getByEmail(email);
      return {
        next: registrationSteps.FORM,
        user: existingUser,
        accountStatus: registrationAccountStatuses.NEW,
      };
    }

    return { next: registrationSteps.LOGIN };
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
          mobilePhone: user.phoneNumber!,
          birthDate: user.birthDate!,
          teams: [],
          hasApprovedEULA: true,
          status: registrationAccountStatuses.EXISTING,
        };
        try {
          await this.member.register.fromRegisterForm(form, STAFF);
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

    const hasValidApplication =
      await this.repository.application.hasValidApplication(user.id);
    if (hasValidApplication) {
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

  async register(
    fulfilledRegistration: FulfilledRegistration,
    token?: string,
  ): Promise<void> {
    const isValidRegistration = token
      ? checkStaffInvitationTokenValidity(token)
      : true;

    if (!isValidRegistration) {
      throw new BadRequestException("Le lien d'invitation a expiré");
    }

    const membership = this.getMembership(token);

    const zitadelUserPromise = isNewAccountRegistration(fulfilledRegistration)
      ? this.createZitadelUser(fulfilledRegistration)
      : this.updateZitadelUser(fulfilledRegistration);

    const [registree, _] = await Promise.all([
      this.member.register.fromRegisterForm(fulfilledRegistration, membership),
      zitadelUserPromise,
    ]);

    if (token) await this.member.applyFor.staff(registree.id);
    else await this.member.applyFor.volunteer(registree.id);

    this.publishNewcomerRegisteredEvent(registree);
  }

  private getMembership(token?: string): Membership {
    return token ? STAFF : VOLUNTEER;
  }

  private async createZitadelUser(form: NewAccountFulfilledRegistration) {
    const newZitadelUser = await this.service.zitadel.createZitadelUser({
      profile: {
        givenName: form.firstName,
        familyName: form.lastName,
        nickName: form.nickname,
      },
      email: form.email,
      phoneNumber: form.mobilePhone,
      dateOfBirth: form.birthDate,
      password: form.password,
    });
    return this.repository.user.updateZitadelIdByEmail(
      form.email,
      newZitadelUser.userId,
    );
  }

  private async updateZitadelUser(form: ExistingAccountFulfilledRegistration) {
    const zitadelId =
      (await this.repository.user.getZitadelIdByEmail(form.email)) ??
      (await this.service.zitadel.getZitadelUserByEmail(form.email))!.userId;

    return this.service.zitadel.updateZitadelUser(zitadelId, {
      profile: {
        givenName: form.firstName,
        familyName: form.lastName,
        nickName: form.nickname,
      },
      phoneNumber: form.mobilePhone,
      dateOfBirth: form.birthDate,
    });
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
