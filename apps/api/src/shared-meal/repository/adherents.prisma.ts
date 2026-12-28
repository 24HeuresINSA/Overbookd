import { Adherent, MealsAdherents } from "@overbookd/personal-account";
import { buildUserNameWithNickname } from "@overbookd/user";
import { USER_NAME } from "../../common/query/user.query";
import { PrismaService } from "../../prisma.service";

export class PrismaAdherents implements MealsAdherents {
  constructor(private readonly prisma: PrismaService) {}

  async find(id: Adherent["id"]): Promise<Adherent | undefined> {
    const adherent = await this.prisma.orm.User.select(...USER_NAME)
      .where({ id })
      .first();
    if (!adherent) return undefined;

    const name = buildUserNameWithNickname(adherent);
    return { id, name };
  }
}
