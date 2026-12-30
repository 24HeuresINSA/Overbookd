import type { BaseFulfilledRegistration } from "./register-form/fulfilled-registration";
import type { Accounts } from "./register-newcomer";

export class InMemoryAccounts implements Accounts {
  private createdEmails: string[] = [];

  constructor(private readonly existingEmails: string[] = []) {}

  get created(): string[] {
    return this.createdEmails;
  }

  exists(email: string): Promise<boolean> {
    const emails = [...this.existingEmails, ...this.createdEmails];
    return Promise.resolve(emails.includes(email));
  }

  create({ email }: BaseFulfilledRegistration): Promise<string> {
    this.createdEmails = [...this.createdEmails, email];
    return Promise.resolve(`account-${email}`);
  }
}
