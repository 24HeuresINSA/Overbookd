import type { Barrels, ConfiguredBarrel } from "@overbookd/personal-account";
import { existing } from "../../common/query/existing";
import { PrismaService } from "../../prisma.service";

export class PrismaBarrels implements Barrels {
  constructor(private readonly prisma: PrismaService) {}

  async findBySlug(slug: string): Promise<ConfiguredBarrel | undefined> {
    const barrel = await this.prisma.orm.Barrel.where({ slug }).first();
    return barrel ?? undefined;
  }
  async find(): Promise<ConfiguredBarrel[]> {
    return this.prisma.orm.Barrel.all();
  }
  create(barrel: ConfiguredBarrel): Promise<ConfiguredBarrel> {
    return this.prisma.orm.Barrel.create(barrel);
  }
  save(barrel: ConfiguredBarrel): Promise<ConfiguredBarrel> {
    return existing(
      this.prisma.orm.Barrel.where({ slug: barrel.slug }).updateFirst(barrel),
    );
  }
  async remove(slug: string): Promise<void> {
    await existing(this.prisma.orm.Barrel.where({ slug }).deleteFirst());
  }
}
