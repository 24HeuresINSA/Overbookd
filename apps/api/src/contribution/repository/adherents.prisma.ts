import { Adherent, Adherents } from "@overbookd/contribution";
import { PrismaService } from "../../prisma.service";
import { selectAdherent } from "./contribution.query";

export class PrismaAdherents implements Adherents {
  constructor(private readonly prisma: PrismaService) {}

  async find(id: Adherent["id"]): Promise<Adherent | undefined> {
    const prismaAdherent = await this.prisma.orm.User.with(selectAdherent)
      .where({ id })
      .first();
    if (!prismaAdherent) return undefined;
    const { teams: teamCodes, ...adherent } = prismaAdherent;
    const teams = teamCodes.map(({ teamCode }) => teamCode);
    return { ...adherent, teams };
  }
}
