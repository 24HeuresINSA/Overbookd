import { PrismaService } from "../../../../prisma.service";
import { Gear, Inquiries } from "../festival-task-common.model";

export class PrismaInquiries implements Inquiries {
  constructor(private readonly prisma: PrismaService) {}

  async find(slug: string): Promise<Gear | null> {
    return this.prisma.orm.CatalogGear.select("slug", "name")
      .where({ slug, isPonctualUsage: true })
      .first();
  }
}
