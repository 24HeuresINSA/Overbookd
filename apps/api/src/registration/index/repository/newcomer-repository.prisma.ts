import {
  BaseFulfilledRegistration,
  NewcomerRepository,
  Registree,
} from "@overbookd/registration";
import { PrismaService } from "../../../prisma.service";

export class PrismaNewcomerRepository implements NewcomerRepository {
  constructor(private readonly prisma: PrismaService) {}

  async isEmailUsed(email: string): Promise<boolean> {
    const existing = await this.prisma.orm.User.select("id")
      .where({ email })
      .first();
    return existing !== null;
  }

  async save(fulfilledForm: BaseFulfilledRegistration): Promise<Registree> {
    const { mobilePhone, ...similarProperties } = fulfilledForm;
    const { teams, ...personalData } = similarProperties;
    const user = { ...personalData, phoneNumber: mobilePhone };

    const { id } = await this.prisma.transaction(async (orm) => {
      const { id } = await orm.User.select("id").upsert({
        create: user,
        update: user,
        conflictOn: ["email"],
      });
      await orm.UserTeam.createAndCount(
        teams.map((teamCode) => ({ userId: id, teamCode })),
        { onConflict: "skip" },
      );
      return { id };
    });

    return {
      ...similarProperties,
      id,
      mobilePhone,
    };
  }
}
