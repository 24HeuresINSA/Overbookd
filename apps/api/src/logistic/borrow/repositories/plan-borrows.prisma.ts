import { Borrow, BorrowsForPlan } from "@overbookd/logistic";
import { existing } from "../../../common/query/existing";
import { PrismaService } from "../../../prisma.service";
import { selectBorrow, toBorrow } from "./borrow.query";

export class PrismaPlanBorrows implements BorrowsForPlan {
  constructor(private prisma: PrismaService) {}

  async find(id: number): Promise<Borrow | undefined> {
    const borrow = await this.prisma.orm.Borrow.with(selectBorrow)
      .where({ id })
      .first();
    if (!borrow) return undefined;
    return toBorrow(borrow);
  }

  async save({ gears, ...borrow }: Borrow): Promise<Borrow> {
    const { id: borrowId } = borrow;
    const saved = await this.prisma.transaction(async (orm) => {
      await existing(orm.Borrow.where({ id: borrowId }).updateFirst(borrow));
      for (const { slug, quantity } of gears) {
        await orm.BorrowGearRequest.upsert({
          create: { borrowId, gearSlug: slug, quantity },
          update: { quantity },
        });
      }
      await orm.BorrowGearRequest.where({ borrowId })
        .where(({ gearSlug }) => gearSlug.notIn(gears.map(({ slug }) => slug)))
        .deleteAndCount();

      return existing(
        orm.Borrow.with(selectBorrow).where({ id: borrowId }).first(),
      );
    });
    return toBorrow(saved);
  }
}
