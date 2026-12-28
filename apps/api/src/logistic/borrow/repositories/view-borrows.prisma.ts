import { Borrow } from "@overbookd/logistic";
import { PrismaService } from "../../../prisma.service";
import { BorrowsForView } from "../borrow.service";
import { selectBorrow, toBorrow } from "./borrow.query";

export class PrismaViewBorrows implements BorrowsForView {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(): Promise<Borrow[]> {
    const borrows = await this.prisma.orm.Borrow.with(selectBorrow).all();
    return borrows.map(toBorrow);
  }

  async findOne(id: number): Promise<Borrow | undefined> {
    const borrow = await this.prisma.orm.Borrow.with(selectBorrow)
      .where({ id })
      .first();
    if (!borrow) return undefined;
    return toBorrow(borrow);
  }
}
