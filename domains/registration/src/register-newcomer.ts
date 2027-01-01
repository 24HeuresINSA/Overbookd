import { Membership, NewcomerRegistered, Registree } from "./newcomer";
import {
  accountStatuses,
  BaseFulfilledRegistration,
  ExistingAccountFulfilledRegistration,
  FulfilledRegistration,
  isNewAccountRegistration,
  NewAccountFulfilledRegistration,
} from "./register-form/fulfilled-registration";
import { RegisterForm } from "./register-form/register-form";
import { EmailAlreadyUsed } from "./register-form/registration.error";

export type NewcomerToCreate = BaseFulfilledRegistration & {
  oidcId: string;
};

export type NewcomerToUpsert = BaseFulfilledRegistration & {
  oidcId: string;
  id?: number;
};

type ExistingOidcAccount = {
  oidcId: string;
  id?: number;
};

export type NewcomerRepository = {
  isEmailUsed: (email: string) => Promise<boolean>;
  create: (fulfilledForm: NewcomerToCreate) => Promise<Registree>;
  upsert: (fulfilledForm: NewcomerToUpsert) => Promise<Registree>;
};

export class RegisterNewcomer {
  constructor(private readonly newcomerRepository: NewcomerRepository) {}

  static validateNewAccount(
    form: Omit<NewAccountFulfilledRegistration, "status">,
    membership: Membership,
  ): NewAccountFulfilledRegistration {
    return buildRegisterForm(
      { ...form, status: accountStatuses.NEW },
      membership,
    ).complete() as NewAccountFulfilledRegistration;
  }

  static validateExistingAccount(
    form: Omit<ExistingAccountFulfilledRegistration, "status">,
    membership: Membership,
  ): ExistingAccountFulfilledRegistration {
    return buildRegisterForm(
      { ...form, status: accountStatuses.EXISTING },
      membership,
    ).complete() as ExistingAccountFulfilledRegistration;
  }

  async ensureEmailIsAvailable(email: string): Promise<void> {
    const normalizedEmail = email.trim().toLowerCase();
    const isUsed = await this.newcomerRepository.isEmailUsed(normalizedEmail);
    if (isUsed) throw new EmailAlreadyUsed();
  }

  async createNewAccount(
    form: Omit<NewAccountFulfilledRegistration, "status">,
    membership: Membership,
    oidcId: string,
  ): Promise<NewcomerRegistered<Membership>> {
    const fulfilledForm = RegisterNewcomer.validateNewAccount(form, membership);
    await this.ensureEmailIsAvailable(fulfilledForm.email);

    const personalData = stripRegistrationData(fulfilledForm);
    const registree = await this.newcomerRepository.create({
      ...personalData,
      oidcId,
    });
    return { ...registree, membership };
  }

  async upsertExistingAccount(
    form: Omit<ExistingAccountFulfilledRegistration, "status">,
    membership: Membership,
    account: ExistingOidcAccount,
  ): Promise<NewcomerRegistered<Membership>> {
    const fulfilledForm = RegisterNewcomer.validateExistingAccount(
      form,
      membership,
    );
    const personalData = stripRegistrationData(fulfilledForm);
    const registree = await this.newcomerRepository.upsert({
      ...personalData,
      ...account,
    });
    return { ...registree, membership };
  }
}

function buildRegisterForm(
  form: FulfilledRegistration,
  membership: Membership,
): RegisterForm {
  const dataForm = RegisterForm.initFor(membership, form.status)
    .fillEmail(form.email)
    .fillFirstName(form.firstName)
    .fillLastName(form.lastName)
    .fillMobilePhone(form.mobilePhone)
    .fillBirthDate(form.birthDate)
    .fillTeams(form.teams);
  const withNickname =
    form.nickname !== undefined
      ? dataForm.fillNickname(form.nickname)
      : dataForm.clearNickname();
  const withComment =
    form.comment !== undefined
      ? withNickname.fillComment(form.comment)
      : withNickname.clearComment();
  const withPassword = isNewAccountRegistration(form)
    ? withComment.fillPassword(form.password)
    : withComment.clearPassword();
  const withEULA = form.hasApprovedEULA
    ? withPassword.approveEndUserLicenceAgreement()
    : withPassword.denyEndUserLicenceAgreement();
  return form.hasSignedVolunteerCharter
    ? withEULA.signVolunteerCharter()
    : withEULA.denyVolunteerCharter();
}

function stripRegistrationData(
  registration: FulfilledRegistration,
): BaseFulfilledRegistration {
  if (isNewAccountRegistration(registration)) {
    const {
      status: _status,
      password: _password,
      ...withoutPassword
    } = registration;
    return withoutPassword;
  }

  const { status: _status, ...rest } = registration;
  return rest;
}
