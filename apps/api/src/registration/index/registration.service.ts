import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
} from "@nestjs/common";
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
  EmailAlreadyUsed,
  Membership,
  NewAccountFulfilledRegistration,
  NewcomerRegistered,
  RegisterNewcomer,
  STAFF,
  VOLUNTEER,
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
  getById: (id: number) => Promise<RegistrationFormStepUser>;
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
  ): Promise<RegistrationLoginStep | RegistrationFormStepWithoutData> {
    email = email.toLowerCase().trim();
    const zitadelUser = await this.service.zitadel.getZitadelUserByEmail(email);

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
          await this.member.register.upsertExistingAccount(form, STAFF, {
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

  async registerUnauthenticated(
    form: UnauthenticatedNewcomerForm,
    token?: string,
  ): Promise<void> {
    const membership = this.validateInvitationAndGetMembership(token);

    const validatedForm = RegisterNewcomer.validateNewAccount(form, membership);
    await this.member.register.ensureEmailIsAvailable(validatedForm.email);

    const zitadelUserId = await this.createZitadelUser(validatedForm);

    const registree = await this.member.register.createNewAccount(
      validatedForm,
      membership,
      zitadelUserId,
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
    await this.ensureUserCanRegister(user);

    const validatedForm = RegisterNewcomer.validateExistingAccount(
      { ...form, email: user.email },
      membership,
    );

    await this.service.zitadel.updateZitadelUser(user.zitadelId, {
      profile: {
        givenName: validatedForm.firstName,
        familyName: validatedForm.lastName,
        nickName: validatedForm.nickname,
      },
      phoneNumber: validatedForm.mobilePhone,
      dateOfBirth: validatedForm.birthDate,
    });

    const registree = await this.member.register.upsertExistingAccount(
      validatedForm,
      membership,
      { oidcId: user.zitadelId, id: user.id },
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

  private async ensureUserCanRegister(
    user: RequestHydratedUser,
  ): Promise<void> {
    if (user.can(BE_AFFECTED)) {
      throw new ForbiddenException("Tu es déjà inscrit·e");
    }

    if (
      user.id &&
      (await this.repository.application.hasValidApplication(user.id))
    ) {
      throw new BadRequestException("Tu as déjà une candidature en cours");
    }
  }

  private async createZitadelUser(
    form: NewAccountFulfilledRegistration,
  ): Promise<string> {
    try {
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
      return newZitadelUser.userId;
    } catch (error) {
      if (error instanceof ConflictException) {
        throw new EmailAlreadyUsed();
      }
      throw error;
    }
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
