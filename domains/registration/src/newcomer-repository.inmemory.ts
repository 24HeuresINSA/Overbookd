import { numberGenerator } from "@overbookd/list";
import type { Registree } from "./newcomer";
import { normalizeEmail } from "./register-form/fields/email-field";
import type { BaseFulfilledRegistration } from "./register-form/fulfilled-registration";
import type { MemberAccount, NewcomerRepository } from "./register-newcomer";

type Member = Registree & { accountId?: string };

export class InMemoryNewcomerRepository implements NewcomerRepository {
  private idGenerator: Generator<number>;

  constructor(
    private members: Member[] = [],
    private readonly completedMemberIds: number[] = [],
  ) {
    this.idGenerator = numberGenerator(members.length + 1);
  }

  get registrees(): Registree[] {
    return this.members.map(
      ({ accountId: _accountId, ...registree }) => registree,
    );
  }

  accountIdOf(memberId: number): string | undefined {
    return this.members.find(({ id }) => id === memberId)?.accountId;
  }

  findMemberAccount(email: string): Promise<MemberAccount | undefined> {
    const member = this.members.find(
      (member) => normalizeEmail(member.email) === normalizeEmail(email),
    );
    if (!member) return Promise.resolve(undefined);
    const { id, accountId } = member;
    return Promise.resolve({ id, accountId });
  }

  isRegistrationCompleted(memberId: number): Promise<boolean> {
    return Promise.resolve(this.completedMemberIds.includes(memberId));
  }

  create(
    fulfilledForm: BaseFulfilledRegistration,
    accountId: string,
  ): Promise<Registree> {
    const registree = { ...fulfilledForm, id: this.idGenerator.next().value };
    this.members = [...this.members, { ...registree, accountId }];
    return Promise.resolve(registree);
  }

  update(
    memberId: number,
    fulfilledForm: BaseFulfilledRegistration,
  ): Promise<Registree> {
    const registree = { ...fulfilledForm, id: memberId };
    this.members = this.members.map((member) =>
      member.id === memberId
        ? { ...registree, accountId: member.accountId }
        : member,
    );
    return Promise.resolve(registree);
  }

  linkAccount(memberId: number, accountId: string): Promise<boolean> {
    const member = this.members.find(({ id }) => id === memberId);
    if (!member || member.accountId !== undefined) {
      return Promise.resolve(false);
    }
    this.members = this.members.map((member) =>
      member.id === memberId ? { ...member, accountId } : member,
    );
    return Promise.resolve(true);
  }
}
