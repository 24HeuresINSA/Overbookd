import { InquiryOwner } from "@overbookd/festival-event";
import { BARRIERES, LOG_ELEC, LOG_MATOS } from "@overbookd/team-code";
import { PrismaService } from "../../../../prisma.service";
import { Gear, Inquiries } from "../festival-activity-common.model";

const owners: InquiryOwner[] = [LOG_MATOS, BARRIERES, LOG_ELEC];

type DatabaseWithOwner = {
  category: { ownerCode: string | null } | null;
};

export class PrismaInquiries implements Inquiries {
  constructor(private readonly prisma: PrismaService) {}

  async find(slug: string): Promise<Gear | null> {
    const res = await this.prisma.orm.CatalogGear.select("slug", "name")
      .where({ slug })
      .include("category", (category) => category.select("ownerCode"))
      .first();
    if (!res) return null;

    const owner = retrieveOwner(res);
    return { slug: res.slug, name: res.name, owner };
  }
}

function retrieveOwner({ category }: DatabaseWithOwner): InquiryOwner {
  return owners.find((owner) => owner === category!.ownerCode) ?? LOG_MATOS;
}
