import { Adherent } from "@overbookd/festival-event";
import { PrismaService } from "../../../../prisma.service";
import { SELECT_VOLUNTEER } from "../../../common/repository/volunteer.query";
import { Adherents } from "../festival-activity-common.model";

export class PrismaAdherents implements Adherents {
  constructor(private readonly prisma: PrismaService) {}

  find(id: Adherent["id"]): Promise<Adherent | null> {
    return this.prisma.user.findFirst({
      where: { id },
      select: SELECT_VOLUNTEER,
    });
  }
}
