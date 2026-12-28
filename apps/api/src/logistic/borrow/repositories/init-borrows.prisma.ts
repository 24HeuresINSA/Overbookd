import { Borrow, BorrowsForInit } from "@overbookd/logistic";
import { PrismaService } from "../../../prisma.service";
import { selectBorrow, toBorrow } from "./borrow.query";

export class PrismaInitBorrows implements BorrowsForInit {
  constructor(private prisma: PrismaService) {}

  async add({
    id,
    lender,
    availableOn,
    unavailableOn,
  }: Borrow): Promise<Borrow> {
    const created = await this.prisma.orm.Borrow.with(selectBorrow).create({
      id,
      lender,
      availableOn,
      unavailableOn,
    });
    return toBorrow(created);
  }
}
