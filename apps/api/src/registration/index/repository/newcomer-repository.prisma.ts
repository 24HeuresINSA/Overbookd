import {
  NewcomerRepository,
  NewcomerToCreate,
  NewcomerToUpsert,
  RegistrationTeamCode,
  Registree,
} from "@overbookd/registration";
import { PrismaService } from "../../../prisma.service";

export class PrismaNewcomerRepository implements NewcomerRepository {
  constructor(private readonly prisma: PrismaService) {}

  async isEmailUsed(email: string): Promise<boolean> {
    const existing = await this.prisma.user.findFirst({
      where: { email },
      select: { id: true },
    });
    return existing !== null;
  }

  async create(fulfilledForm: NewcomerToCreate): Promise<Registree> {
    const { mobilePhone, oidcId, ...similarProperties } = fulfilledForm;
    const data = this.buildUserData(
      { ...similarProperties, mobilePhone },
      oidcId,
    );

    const { id } = await this.prisma.user.create({
      data,
      select: { id: true },
    });

    return {
      ...similarProperties,
      id,
      mobilePhone,
    };
  }

  async upsert(fulfilledForm: NewcomerToUpsert): Promise<Registree> {
    const {
      mobilePhone,
      oidcId,
      id: existingId,
      ...similarProperties
    } = fulfilledForm;
    const data = this.buildUserData(
      { ...similarProperties, mobilePhone },
      oidcId,
    );

    const { id } =
      existingId !== undefined
        ? await this.prisma.user.update({
            where: { id: existingId },
            data,
            select: { id: true },
          })
        : await this.prisma.user.upsert({
            where: { zitadelId: oidcId },
            update: data,
            create: data,
            select: { id: true },
          });

    return {
      ...similarProperties,
      id,
      mobilePhone,
    };
  }

  private buildUserData(
    form: Omit<NewcomerToCreate, "oidcId">,
    oidcId: string,
  ) {
    const { mobilePhone, ...similarProperties } = form;
    return {
      ...similarProperties,
      zitadelId: oidcId,
      phoneNumber: mobilePhone,
      teams: {
        createMany: {
          data: form.teams.map((team: RegistrationTeamCode) => ({
            teamCode: team,
          })),
          skipDuplicates: true,
        },
      },
    };
  }
}
