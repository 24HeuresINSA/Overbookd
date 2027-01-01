import {
  NewcomerRepository,
  NewcomerToCreate,
  NewcomerToUpsert,
  RegistrationTeamCode,
  Registree,
} from "@overbookd/registration";
import { Edition } from "@overbookd/time";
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

  async hasCurrentApplication(id: number): Promise<boolean> {
    const application = await this.prisma.membershipApplication.findFirst({
      where: {
        user: { id },
        edition: Edition.current,
      },
      select: { userId: true },
    });
    return application !== null;
  }

  async create(fulfilledForm: NewcomerToCreate): Promise<Registree> {
    const data = this.buildUserData(fulfilledForm);

    const { id } = await this.prisma.user.create({
      data,
      select: { id: true },
    });

    const { oidcId: _oidcId, ...registree } = fulfilledForm;
    return { ...registree, id };
  }

  async upsert(fulfilledForm: NewcomerToUpsert): Promise<Registree> {
    const { id: existingId, ...newcomer } = fulfilledForm;
    const data = this.buildUserData(newcomer);

    const { id } =
      existingId !== undefined
        ? await this.prisma.user.update({
            where: { id: existingId },
            data,
            select: { id: true },
          })
        : await this.prisma.user.upsert({
            where: { zitadelId: newcomer.oidcId },
            update: data,
            create: data,
            select: { id: true },
          });

    const { oidcId: _oidcId, ...registree } = newcomer;
    return { ...registree, id };
  }

  private buildUserData(form: NewcomerToCreate) {
    const { mobilePhone, oidcId, ...similarProperties } = form;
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
