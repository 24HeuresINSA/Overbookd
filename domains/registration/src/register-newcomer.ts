import type { MemberRegistered, Membership, Registree } from "./newcomer";
import type {
  BaseFulfilledRegistration,
  ExistingAccountFulfilledRegistration,
  FulfilledRegistration,
} from "./register-form/fulfilled-registration";
import { accountStatuses } from "./register-form/fulfilled-registration";
import { RegisterForm } from "./register-form/register-form";
import {
  AccountAlreadyExists,
  NotNewAccountRegistration,
  RegistrationAlreadyCompleted,
} from "./register-form/registration.error";

export const LOGIN_REQUIRED = "LOGIN_REQUIRED";

export type MemberAccount = {
  id: number;
  accountId?: string;
};

export type NewcomerRepository = {
  findMemberAccount: (email: string) => Promise<MemberAccount | undefined>;
  isRegistrationCompleted: (memberId: number) => Promise<boolean>;
  create: (
    personalData: BaseFulfilledRegistration,
    accountId: string,
  ) => Promise<Registree>;
  update: (
    memberId: number,
    personalData: BaseFulfilledRegistration,
  ) => Promise<Registree>;
  linkAccount: (memberId: number, accountId: string) => Promise<boolean>;
};

export type Accounts = {
  exists: (email: string) => Promise<boolean>;
  create: (
    personalData: BaseFulfilledRegistration,
    password: string,
  ) => Promise<string>;
};

type AuthenticatedAccount = {
  email: string;
  accountId: string;
  memberId?: number;
};

export class RegisterNewcomer {
  constructor(
    private readonly newcomers: NewcomerRepository,
    private readonly accounts: Accounts,
  ) {}

  async withNewAccount(
    form: FulfilledRegistration,
    membership: Membership,
  ): Promise<MemberRegistered | typeof LOGIN_REQUIRED> {
    if (form.status !== accountStatuses.NEW) {
      throw new NotNewAccountRegistration();
    }
    const personalData = validatePersonalData(form, membership);

    const [hasAccount, member] = await Promise.all([
      this.accounts.exists(personalData.email),
      this.newcomers.findMemberAccount(personalData.email),
    ]);
    if (hasAccount || member?.accountId !== undefined) {
      throw new AccountAlreadyExists();
    }

    const accountId = await this.accounts.create(personalData, form.password);
    if (member !== undefined) {
      await this.link(member.id, accountId);
      return LOGIN_REQUIRED;
    }

    const registree = await this.newcomers.create(personalData, accountId);
    return { ...registree, membership };
  }

  async withExistingAccount(
    account: AuthenticatedAccount,
    form: FulfilledRegistration,
    membership: Membership,
  ): Promise<MemberRegistered> {
    const ownForm: ExistingAccountFulfilledRegistration = {
      ...form,
      email: account.email,
      status: accountStatuses.EXISTING,
    };
    const personalData = validatePersonalData(ownForm, membership);

    const memberId = account.memberId ?? (await this.findOwnMember(account));
    if (memberId === undefined) {
      const registree = await this.newcomers.create(
        personalData,
        account.accountId,
      );
      return { ...registree, membership };
    }

    const isCompleted = await this.newcomers.isRegistrationCompleted(memberId);
    if (isCompleted) throw new RegistrationAlreadyCompleted();

    const registree = await this.newcomers.update(memberId, personalData);
    return { ...registree, membership };
  }

  private async findOwnMember({
    email,
    accountId,
  }: AuthenticatedAccount): Promise<number | undefined> {
    const member = await this.newcomers.findMemberAccount(email);
    if (member === undefined) return undefined;
    if (member.accountId === accountId) return member.id;
    if (member.accountId !== undefined) throw new AccountAlreadyExists();

    await this.link(member.id, accountId);
    return member.id;
  }

  private async link(memberId: number, accountId: string): Promise<void> {
    const isLinked = await this.newcomers.linkAccount(memberId, accountId);
    if (!isLinked) throw new AccountAlreadyExists();
  }
}

function validatePersonalData(
  form: FulfilledRegistration,
  membership: Membership,
): BaseFulfilledRegistration {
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
  const withPassword =
    form.status === accountStatuses.NEW
      ? withComment.fillPassword(form.password)
      : withComment.clearPassword();
  const withEULA = form.hasApprovedEULA
    ? withPassword.approveEndUserLicenceAgreement()
    : withPassword.denyEndUserLicenceAgreement();
  const withVolunteerCharter = form.hasSignedVolunteerCharter
    ? withEULA.signVolunteerCharter()
    : withEULA.denyVolunteerCharter();
  return withoutAccountData(withVolunteerCharter.complete());
}

function withoutAccountData(
  registration: FulfilledRegistration,
): BaseFulfilledRegistration {
  if (registration.status === accountStatuses.NEW) {
    const {
      status: _status,
      password: _password,
      ...personalData
    } = registration;
    return personalData;
  }
  const { status: _status, ...personalData } = registration;
  return personalData;
}
