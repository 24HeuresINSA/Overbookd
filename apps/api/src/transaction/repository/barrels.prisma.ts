import { NotFoundException } from "@nestjs/common";
import { ConfiguredBarrel } from "@overbookd/personal-account";
import { PrismaService } from "../../prisma.service";
import { Barrels } from "../transaction.service";

export class PrismaBarrels implements Barrels {
  constructor(private readonly prisma: PrismaService) {}

  async findBySlug(slug: string): Promise<ConfiguredBarrel> {
    const barrel = await this.prisma.orm.Barrel.where({ slug }).first();
    if (!barrel) throw new NotFoundException("Fût introuvable");
    return barrel;
  }
}
