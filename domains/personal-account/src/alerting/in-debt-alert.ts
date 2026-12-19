import { NEGATIVE_BALANCE } from "./in-debt-alerting.constant";
import { PersonalAccountAlert } from "./personal-account-alert";

export class InDebtAlert extends PersonalAccountAlert {
  constructor(balance: number) {
    super(NEGATIVE_BALANCE, balance);
  }
}
