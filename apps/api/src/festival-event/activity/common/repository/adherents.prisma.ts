import { Adherent } from "@overbookd/festival-event";
import { selectUserIdentifier } from "../../../../common/query/user.query";
import { PrismaService } from "../../../../prisma.service";
import { Adherents } from "../festival-activity-common.model";

export class PrismaAdherents implements Adherents {
  constructor(private readonly prisma: PrismaService) {}

  async find(id: Adherent["id"]): Promise<Adherent | null> {
    return this.prisma.orm.User.with(selectUserIdentifier)
      .where({ id })
      .first();
  }
}
