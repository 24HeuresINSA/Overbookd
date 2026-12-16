import { NEGATIVE_BALANCE } from "./in-debt-alerting.constant.js";
import { PersonalAccountAlert } from "./personal-account-alert.js";

export class InDebtAlert extends PersonalAccountAlert {
  constructor(balance: number) {
    super(NEGATIVE_BALANCE, balance);
  }
}
