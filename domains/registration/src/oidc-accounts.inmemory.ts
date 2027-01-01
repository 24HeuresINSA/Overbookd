import { numberGenerator, updateItemToList } from "@overbookd/list";
import type { BaseFulfilledRegistration } from "./register-form/fulfilled-registration";
import { EmailAlreadyUsed } from "./register-form/registration.error";
import type { NewAccountRegistration, OidcAccounts } from "./register-newcomer";

type StoredOidcAccount = {
  oidcId: string;
  email: string;
  firstName: string;
  lastName: string;
  nickname?: string;
  mobilePhone: string;
  birthDate: Date;
};

export class InMemoryOidcAccounts implements OidcAccounts {
  private idGenerator: Generator<number>;

  constructor(private storedAccounts: StoredOidcAccount[] = []) {
    this.idGenerator = numberGenerator(storedAccounts.length + 1);
  }

  get accounts(): StoredOidcAccount[] {
    return this.storedAccounts;
  }

  create(form: NewAccountRegistration): Promise<string> {
    const exists = this.storedAccounts.some(
      (account) => account.email.toLowerCase() === form.email.toLowerCase(),
    );
    if (exists) return Promise.reject(new EmailAlreadyUsed());

    const oidcId = `oidc-${this.idGenerator.next().value}`;
    this.storedAccounts = [
      ...this.storedAccounts,
      {
        oidcId,
        email: form.email,
        firstName: form.firstName,
        lastName: form.lastName,
        nickname: form.nickname,
        mobilePhone: form.mobilePhone,
        birthDate: form.birthDate,
      },
    ];
    return Promise.resolve(oidcId);
  }

  update(oidcId: string, form: BaseFulfilledRegistration): Promise<void> {
    const existingIndex = this.storedAccounts.findIndex(
      (account) => account.oidcId === oidcId,
    );
    const existing =
      existingIndex !== -1 ? this.storedAccounts.at(existingIndex) : null;
    if (!existing) {
      return Promise.reject(new Error(`OIDC account ${oidcId} not found`));
    }

    const updated: StoredOidcAccount = {
      ...existing,
      firstName: form.firstName,
      lastName: form.lastName,
      nickname: form.nickname,
      mobilePhone: form.mobilePhone,
      birthDate: form.birthDate,
    };
    this.storedAccounts = updateItemToList(
      this.storedAccounts,
      existingIndex,
      updated,
    );
    return Promise.resolve();
  }
}
