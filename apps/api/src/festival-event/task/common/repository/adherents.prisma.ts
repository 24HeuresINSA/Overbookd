import { Adherent, Contact } from "@overbookd/festival-event";
import { selectUserIdentifier } from "../../../../common/query/user.query";
import { PrismaService } from "../../../../prisma.service";
import { Adherents } from "../festival-task-common.model";
import { selectContact } from "./adherent.query";

export class PrismaAdherents implements Adherents {
  constructor(private readonly prisma: PrismaService) {}

  async findOne(id: Adherent["id"]): Promise<Adherent | null> {
    return this.prisma.orm.User.with(selectUserIdentifier)
      .where({ id })
      .first();
  }

  async findMatching(ids: Adherent["id"][]): Promise<Adherent[]> {
    return this.prisma.orm.User.with(selectUserIdentifier)
      .where(({ id }) => id.in(ids))
      .all();
  }

  async findContact(id: Contact["id"]): Promise<Contact | null> {
    return this.prisma.orm.User.with(selectContact).where({ id }).first();
  }
}
