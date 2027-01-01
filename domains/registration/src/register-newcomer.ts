import type { Membership, NewcomerRegistered, Registree } from "./newcomer";
import {
  accountStatuses,
  isNewAccountRegistration,
  type BaseFulfilledRegistration,
  type FulfilledRegistration,
} from "./register-form/fulfilled-registration";
import { RegisterForm } from "./register-form/register-form";
import {
  AlreadyHasApplication,
  AlreadyRegistered,
  EmailAlreadyUsed,
  NotFulfilledRegistration,
} from "./register-form/registration.error";

export type NewcomerToCreate = BaseFulfilledRegistration & {
  oidcId: string;
};

export type NewcomerToUpsert = NewcomerToCreate & {
  id?: number;
};

export type NewAccountRegistration = BaseFulfilledRegistration & {
  password: string;
};

type ExistingOidcAccount = {
  oidcId: string;
  id?: number;
  isEnrolled?: boolean;
};

export type NewcomerRepository = {
  isEmailUsed: (email: string) => Promise<boolean>;
  hasCurrentApplication: (id: number) => Promise<boolean>;
  create: (fulfilledForm: NewcomerToCreate) => Promise<Registree>;
  upsert: (fulfilledForm: NewcomerToUpsert) => Promise<Registree>;
};

export type OidcAccounts = {
  create: (form: NewAccountRegistration) => Promise<string>;
  update: (oidcId: string, form: BaseFulfilledRegistration) => Promise<void>;
};

export class RegisterNewcomer {
  constructor(
    private readonly newcomerRepository: NewcomerRepository,
    private readonly oidcAccounts: OidcAccounts,
  ) {}

  async createNewAccount(
    form: NewAccountRegistration,
    membership: Membership,
  ): Promise<NewcomerRegistered<Membership>> {
    const fulfilledForm = buildRegisterForm(
      { ...form, status: accountStatuses.NEW },
      membership,
    ).complete();

    if (!isNewAccountRegistration(fulfilledForm)) {
      throw new NotFulfilledRegistration(["Mot de passe manquant"]);
    }

    const isUsed = await this.newcomerRepository.isEmailUsed(
      fulfilledForm.email,
    );
    if (isUsed) throw new EmailAlreadyUsed();

    const { status: _status, ...accountForm } = fulfilledForm;
    const oidcId = await this.oidcAccounts.create(accountForm);

    const personalData = stripRegistrationData(fulfilledForm);
    const registree = await this.newcomerRepository.create({
      ...personalData,
      oidcId,
    });
    return { ...registree, membership };
  }

  async upsertExistingAccount(
    form: BaseFulfilledRegistration,
    membership: Membership,
    account: ExistingOidcAccount,
  ): Promise<NewcomerRegistered<Membership>> {
    await this.ensureCanRegister(account);

    const personalData = this.validateExistingAccount(form, membership);

    await this.oidcAccounts.update(account.oidcId, personalData);

    const registree = await this.newcomerRepository.upsert({
      ...personalData,
      oidcId: account.oidcId,
      id: account.id,
    });
    return { ...registree, membership };
  }

  async upsertFromOidc(
    form: BaseFulfilledRegistration,
    membership: Membership,
    account: Pick<ExistingOidcAccount, "oidcId" | "id">,
  ): Promise<NewcomerRegistered<Membership>> {
    const personalData = this.validateExistingAccount(form, membership);

    const registree = await this.newcomerRepository.upsert({
      ...personalData,
      ...account,
    });
    return { ...registree, membership };
  }

  private async ensureCanRegister(account: ExistingOidcAccount): Promise<void> {
    if (account.id === undefined) return;
    if (account.isEnrolled) throw new AlreadyRegistered();

    const hasApplication = await this.newcomerRepository.hasCurrentApplication(
      account.id,
    );
    if (hasApplication) throw new AlreadyHasApplication();
  }

  private validateExistingAccount(
    form: BaseFulfilledRegistration,
    membership: Membership,
  ): BaseFulfilledRegistration {
    const fulfilledForm = buildRegisterForm(
      { ...form, status: accountStatuses.EXISTING },
      membership,
    ).complete();
    return stripRegistrationData(fulfilledForm);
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
