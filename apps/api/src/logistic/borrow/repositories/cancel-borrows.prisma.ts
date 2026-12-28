import { BorrowsForCancel } from "@overbookd/logistic";
import { existing } from "../../../common/query/existing";
import { PrismaService } from "../../../prisma.service";

export class PrismaCancelBorrows implements BorrowsForCancel {
  constructor(private prisma: PrismaService) {}

  async remove(id: number): Promise<void> {
    await existing(this.prisma.orm.Borrow.where({ id }).deleteFirst());
  }
}
