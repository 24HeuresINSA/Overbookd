import { BE_AFFECTED } from "@overbookd/permission";
import {
  BaseFulfilledRegistration,
  MemberAccount,
  NewcomerRepository,
  RegistrationTeamCode,
  Registree,
} from "@overbookd/registration";
import { Edition } from "@overbookd/time";
import { PrismaService } from "../../../prisma.service";
import { retrievePermissions } from "../../../team/utils/permissions";

const SELECT_TEAMS_WITH_PERMISSIONS = {
  teams: {
    select: {
      team: {
        select: {
          code: true,
          permissions: { select: { permissionName: true } },
        },
      },
    },
  },
};

export class PrismaNewcomerRepository implements NewcomerRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findMemberAccount(email: string): Promise<MemberAccount | undefined> {
    const member = await this.prisma.user.findFirst({
      where: { email: { equals: email, mode: "insensitive" } },
      select: { id: true, zitadelId: true },
    });
    if (!member) return undefined;
    return { id: member.id, accountId: member.zitadelId ?? undefined };
  }

  async isRegistrationCompleted(memberId: number): Promise<boolean> {
    const [member, application] = await Promise.all([
      this.prisma.user.findUnique({
        where: { id: memberId },
        select: SELECT_TEAMS_WITH_PERMISSIONS,
      }),
      this.prisma.membershipApplication.findFirst({
        where: { user: { id: memberId }, edition: Edition.current },
        select: { userId: true },
      }),
    ]);
    const canBeAssigned =
      member !== null &&
      retrievePermissions(member.teams).includes(BE_AFFECTED);
    return canBeAssigned || application !== null;
  }

  async create(
    personalData: BaseFulfilledRegistration,
    accountId: string,
  ): Promise<Registree> {
    const { id } = await this.prisma.user.create({
      data: { ...toDatabaseUser(personalData), zitadelId: accountId },
      select: { id: true },
    });
    return { ...personalData, id };
  }

  async update(
    memberId: number,
    personalData: BaseFulfilledRegistration,
  ): Promise<Registree> {
    await this.prisma.user.update({
      where: { id: memberId },
      data: toDatabaseUser(personalData),
      select: { id: true },
    });
    return { ...personalData, id: memberId };
  }

  async linkAccount(memberId: number, accountId: string): Promise<boolean> {
    const { count } = await this.prisma.user.updateMany({
      where: { id: memberId, zitadelId: null },
      data: { zitadelId: accountId },
    });
    return count === 1;
  }
}

function toDatabaseUser({
  mobilePhone,
  teams,
  ...similarProperties
}: BaseFulfilledRegistration) {
  return {
    ...similarProperties,
    phoneNumber: mobilePhone,
    teams: {
      createMany: {
        data: teams.map((team: RegistrationTeamCode) => ({ teamCode: team })),
        skipDuplicates: true,
      },
    },
  };
}
