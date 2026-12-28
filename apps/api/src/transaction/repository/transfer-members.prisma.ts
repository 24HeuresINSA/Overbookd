import { HAVE_PERSONAL_ACCOUNT } from "@overbookd/permission";
import { Balance, Member, TransferMembers } from "@overbookd/personal-account";
import { selectTransactionsForBalance } from "../../common/query/transaction.query";
import { hasPermission } from "../../common/query/user.query";
import { PrismaService } from "../../prisma.service";

export class PrismaTransferMembers implements TransferMembers {
  constructor(private readonly prisma: PrismaService) {}

  async getById(adherentId: number): Promise<Member> {
    const member = await this.prisma.orm.User.with(selectTransactionsForBalance)
      .where({ id: adherentId })
      .where(hasPermission(HAVE_PERSONAL_ACCOUNT))
      .first();
    const havePersonalAccount = Boolean(member);
    const balance = member ? Balance.calculate(member) : undefined;
    return { havePersonalAccount, balance: balance! };
  }
}
