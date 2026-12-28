import { IS_NOT_DELETED } from "../../common/query/not-deleted.query";
import { USER_NAME } from "../../common/query/user.query";
import { PrismaService } from "../../prisma.service";
import { Member, Members } from "../mail.service";

export class PrismaMembers implements Members {
  constructor(private readonly prisma: PrismaService) {}

  byId(id: number): Promise<Member | null> {
    return this.prisma.orm.User.select("email", ...USER_NAME)
      .where({ id, ...IS_NOT_DELETED })
      .first();
  }
}
