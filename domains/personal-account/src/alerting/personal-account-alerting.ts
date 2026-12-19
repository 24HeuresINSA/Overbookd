import { Adherents } from "./adherents";
import { InDebtAlert } from "./in-debt-alert";

export class PersonalAccountAlerting {
  constructor(private readonly adherents: Adherents) {}

  async for(adherentId: number) {
    const balance = await this.adherents.getBalance(adherentId);
    if (balance >= 0) return undefined;
    return new InDebtAlert(balance);
  }
}
