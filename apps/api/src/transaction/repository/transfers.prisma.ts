import {
  Balance,
  TransferForm,
  TransferResponse,
  Transfers,
} from "@overbookd/personal-account";
import { selectTransactionsForBalance } from "../../common/query/transaction.query";
import { required } from "../../orm";
import { PrismaService } from "../../prisma.service";

export class PrismaTransfers implements Transfers {
  constructor(private readonly prisma: PrismaService) {}

  async create(transfer: TransferForm): Promise<TransferResponse> {
    const { payee, payor } = await this.prisma.orm.Transaction.select("id")
      .include("payee", (payee) =>
        required(payee.with(selectTransactionsForBalance)),
      )
      .include("payor", (payor) =>
        required(payor.with(selectTransactionsForBalance)),
      )
      .create(transfer);
    const payorWithBalance = {
      id: payor.id,
      balance: Balance.calculate(payor),
    };
    const payeeWithBalance = {
      id: payee.id,
      balance: Balance.calculate(payee),
    };
    return { from: payorWithBalance, to: payeeWithBalance };
  }
}
