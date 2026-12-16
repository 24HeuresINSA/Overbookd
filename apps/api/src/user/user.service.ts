import {
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { PrismaService } from "../prisma.service";
import { retrievePermissions } from "../team/utils/permissions";
import {
  MyUserInformation,
  Profile,
  User,
  UserPersonalData,
  UserWithAccountStatus,
  UserUpdateForm,
} from "@overbookd/user";
import {
  Consumer,
  DatabaseConsumer,
  DatabaseMyUserInformation,
  DatabaseUserPersonalData,
} from "./user.model";
import {
  SELECT_MY_USER_INFORMATION,
  SELECT_USER_PERSONAL_DATA,
  SELECT_USER_PERSONAL_DATA_FOR_USER_MANAGER,
  hasPermission,
} from "./user.query";
import {
  BE_AFFECTED,
  HAVE_PERSONAL_ACCOUNT,
  MANAGE_ADMINS,
  MANAGE_EDITIONS,
  MANAGE_USERS,
  PAY_CONTRIBUTION,
  type Permission,
} from "@overbookd/permission";
import { AssignmentEvent } from "@overbookd/assignment";
import { selectPlanningEventFor } from "../assignment/common/repository/planning.query";
import { toPlanningEventFromAssignment } from "../assignment/common/repository/planning.prisma";
import { SELECT_TRANSACTIONS_FOR_BALANCE } from "../common/query/transaction.query";
import { Balance } from "@overbookd/personal-account";
import {
  SELECT_TEAM_CODES,
  SELECT_USER_IDENTIFIER,
} from "../common/query/user.query";
import { IS_NOT_DELETED } from "../common/query/not-deleted.query";
import {
  MinimalCharismaPeriod,
  SELECT_CHARISMA_PERIOD,
} from "../common/query/charisma.query";
import { extractTeamCodes } from "../team/team.utils";
import { Charisma } from "@overbookd/charisma";
import { ADMIN, INVITE, PERSONNE } from "@overbookd/team-code";
import { OverbookdOidcRole, oidcRoles } from "@overbookd/oidc";
import { OverDate } from "@overbookd/time";
import { ZitadelService } from "./zitadel.service";
import { RequestHydratedUser } from "../authentication-zitadel/request-hydrated-user";
import { ForgetMember } from "@overbookd/registration";
import { EditionContext } from "../edition/edition.context";

@Injectable()
export class UserService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly zitadelService: ZitadelService,
    private readonly forget: ForgetMember,
  ) {}

  async userSync(user: RequestHydratedUser): Promise<void> {
    if (!user.id) {
      throw new UnauthorizedException(
        "L'utilisateur n'est pas enregistré dans la base de données.",
      );
    }

    this.zitadelService.addZitadelRoleIfNotGranted(
      user.zitadelId,
      oidcRoles.USER,
    );

    const data = {
      email: user.email,
      zitadelId: user.zitadelId,
      firstName: user.givenName,
      lastName: user.familyName,
      nickname: user.nickname,
      phoneNumber: user.phoneNumber,
      birthDate: user.birthDate,
      profilePicture: user.profilePicture,
      lastLoginAt: OverDate.today().date,
    };
    const updatedUser = await this.prisma.user.update({
      where: { id: user.id },
      data,
      select: { birthDate: true, phoneNumber: true },
    });
    await this.updateAdminTeamFromZitadel(user.id, user.zitadelRoles);
    await this.updateGuestTeamFromZitadel(user.id, user.zitadelRoles);

    if (!user.birthDate || !user.phoneNumber) {
      await this.zitadelService.updateZitadelUser(user.zitadelId, {
        phoneNumber: updatedUser.phoneNumber,
        dateOfBirth: updatedUser.birthDate,
      });
    }
  }

  private async updateTeamFromZitadel(
    userId: number,
    userRoles: OverbookdOidcRole[],
    zitadelRole: OverbookdOidcRole,
    team: string,
    additionalTeams: string[] = [],
  ): Promise<void> {
    const hasZitadelRole = userRoles.includes(zitadelRole);
    const hasTeam = await this.prisma.userTeam.findFirst({
      where: { teamCode: team, userId },
    });
    if (hasZitadelRole && !hasTeam) {
      await this.prisma.userTeam.createMany({
        data: [team, ...additionalTeams].map((teamCode) => ({
          userId,
          teamCode,
        })),
        skipDuplicates: true,
      });
      return;
    }
    if (!hasZitadelRole && hasTeam) {
      await this.prisma.userTeam.delete({
        where: {
          userId_teamCode_editionId: {
            userId,
            teamCode: team,
            editionId: EditionContext.id,
          },
        },
      });
    }
  }

  private async updateAdminTeamFromZitadel(
    userId: number,
    userRoles: OverbookdOidcRole[],
  ): Promise<void> {
    return this.updateTeamFromZitadel(
      userId,
      userRoles,
      oidcRoles.ADMIN,
      ADMIN,
    );
  }

  private async updateGuestTeamFromZitadel(
    userId: number,
    userRoles: OverbookdOidcRole[],
  ): Promise<void> {
    return this.updateTeamFromZitadel(
      userId,
      userRoles,
      oidcRoles.GUEST,
      INVITE,
      [PERSONNE],
    );
  }

  async getById(
    id: number,
    currentUser?: RequestHydratedUser,
  ): Promise<UserPersonalData | null> {
    const select =
      currentUser && currentUser.can(MANAGE_USERS)
        ? SELECT_USER_PERSONAL_DATA_FOR_USER_MANAGER
        : SELECT_USER_PERSONAL_DATA;

    const [user, charismaPeriods] = await Promise.all([
      this.prisma.user.findUnique({ where: { id }, select }),
      this.selectCharismaPeriods(),
    ]);
    return UserService.formatToPersonalData(user, charismaPeriods);
  }

  async getMyInformation(
    author: RequestHydratedUser,
  ): Promise<MyUserInformation> {
    const [user, charismaPeriods] = await Promise.all([
      this.prisma.user.findUnique({
        where: { id: author.id },
        select: SELECT_MY_USER_INFORMATION,
      }),
      this.selectCharismaPeriods(),
    ]);
    const information = UserService.formatToMyInformation(
      user,
      charismaPeriods,
    );
    if (EditionContext.isCurrent) return information;
    return pastEditionInformation(information, author);
  }

  async updateMyInformation(
    author: RequestHydratedUser,
    profile: Partial<Profile>,
  ): Promise<MyUserInformation | null> {
    const [updatedUser, charismaPeriods, _] = await Promise.all([
      this.prisma.user.update({
        where: { id: author.id },
        data: profile,
        select: SELECT_MY_USER_INFORMATION,
      }),
      this.selectCharismaPeriods(),
      this.zitadelService.updateZitadelUser(author.zitadelId, {
        profile: {
          givenName: profile.firstName,
          familyName: profile.lastName,
          nickName: profile.nickname,
        },
        phoneNumber: profile.phoneNumber,
        dateOfBirth: profile.birthDate,
      }),
    ]);

    return UserService.formatToMyInformation(updatedUser, charismaPeriods);
  }

  async approveEndUserLicenceAgreement({
    id,
  }: RequestHydratedUser): Promise<void> {
    await this.prisma.user.update({
      where: { id },
      data: { eulaApprovedEdition: EditionContext.id },
    });
  }

  async signVolunteerCharter({ id }: RequestHydratedUser): Promise<void> {
    await this.prisma.user.update({
      where: { id },
      data: { volunteerCharterSignedEdition: EditionContext.id },
    });
  }

  async getVolunteers(
    currentUser: RequestHydratedUser,
  ): Promise<UserPersonalData[]> {
    const select = currentUser.can(MANAGE_USERS)
      ? SELECT_USER_PERSONAL_DATA_FOR_USER_MANAGER
      : SELECT_USER_PERSONAL_DATA;
    const [volunteers, charismaPeriods] = await Promise.all([
      this.prisma.user.findMany({
        where: { ...IS_NOT_DELETED, ...hasPermission(BE_AFFECTED) },
        select: select,
        orderBy: { id: "asc" },
      }),
      this.selectCharismaPeriods(),
    ]);
    return volunteers.map((volunteer) =>
      UserService.formatToPersonalData(volunteer, charismaPeriods),
    );
  }

  async getAllUsers(): Promise<UserWithAccountStatus[]> {
    const users = await this.prisma.user.findMany({
      orderBy: { id: "asc" },
      select: {
        ...SELECT_USER_IDENTIFIER,
        ...SELECT_TEAM_CODES,
        email: true,
        zitadelId: true,
        isDeleted: true,
        lastLoginAt: true,
        _count: {
          select: {
            membershipApplications: true,
          },
        },
      },
    });
    return users.map(({ teams, _count, ...user }) => ({
      ...user,
      teams: teams.map(({ teamCode }) => teamCode),
      hasMembershipApplication: _count.membershipApplications > 0,
    }));
  }

  getAdherents(): Promise<User[]> {
    return this.prisma.user.findMany({
      orderBy: { id: "asc" },
      where: { ...IS_NOT_DELETED, ...hasPermission(PAY_CONTRIBUTION) },
      select: SELECT_USER_IDENTIFIER,
    });
  }

  async getAllPersonalAccountConsumers(): Promise<Consumer[]> {
    const [consumers, charismaPeriods] = await Promise.all([
      this.prisma.user.findMany({
        where: { ...IS_NOT_DELETED, ...hasPermission(HAVE_PERSONAL_ACCOUNT) },
        select: {
          ...SELECT_USER_PERSONAL_DATA,
          ...SELECT_TRANSACTIONS_FOR_BALANCE,
        },
      }),
      this.selectCharismaPeriods(),
    ]);
    return consumers.map((consumer) =>
      UserService.formatToConsumer(consumer, charismaPeriods),
    );
  }

  async getVolunteerAssignments(
    volunteerId: number,
  ): Promise<AssignmentEvent[]> {
    const assignments = await this.prisma.assignment.findMany({
      where: {
        assignees: { some: { userId: volunteerId } },
        festivalTask: IS_NOT_DELETED,
      },
      select: selectPlanningEventFor(volunteerId),
    });

    return assignments.map(toPlanningEventFromAssignment);
  }

  private async getUserTeams(userId: number): Promise<string[]> {
    const teams = await this.prisma.team.findMany({
      select: { code: true },
      where: {
        users: { some: { userId } },
      },
    });
    return teams.map((t) => t.code);
  }

  async updateUser(
    targetId: number,
    userData: UserUpdateForm,
    author: RequestHydratedUser,
  ): Promise<UserPersonalData> {
    if (!this.canUpdateUser(author, targetId)) {
      throw new ForbiddenException(
        "Tu ne peux pas modifier cet·te utilisateur·rice",
      );
    }

    const [user, charismaPeriods] = await Promise.all([
      this.prisma.user.update({
        where: { id: targetId },
        select: { ...SELECT_USER_PERSONAL_DATA, zitadelId: true },
        data: userData,
      }),
      this.selectCharismaPeriods(),
    ]);

    if (user.zitadelId) {
      await this.zitadelService.updateZitadelUser(user.zitadelId, {
        profile: {
          givenName: userData.firstName,
          familyName: userData.lastName,
          nickName: userData.nickname,
        },
        email: user.email,
        phoneNumber: userData.phoneNumber,
        dateOfBirth: userData.birthDate,
      });
    }

    return UserService.formatToPersonalData(user, charismaPeriods);
  }

  async deleteUser(id: number, author: RequestHydratedUser): Promise<void> {
    const teams = await this.getUserTeams(id);
    if (teams.includes(ADMIN) && !author.can(MANAGE_ADMINS)) {
      throw new UnauthorizedException(
        "Tu ne peux pas supprimer un membre de l'équipe admin.",
      );
    }

    await this.forget.apply(id);
  }

  async shouldAnonymizeUser(id: number): Promise<boolean> {
    return this.forget.shouldAnonymize(id);
  }

  private async selectCharismaPeriods(): Promise<MinimalCharismaPeriod[]> {
    return this.prisma.charismaPeriod.findMany({
      select: SELECT_CHARISMA_PERIOD,
    });
  }

  static formatToPersonalData(
    user: DatabaseUserPersonalData,
    charismaPeriods: MinimalCharismaPeriod[],
  ): UserPersonalData {
    const {
      teams,
      availabilities,
      charismaEventParticipations,
      preference,
      ...userWithoutTeams
    } = user;

    const charisma = Charisma.init()
      .addEvents(charismaEventParticipations)
      .addAvailabilities(availabilities, charismaPeriods)
      .calculate();
    return {
      ...userWithoutTeams,
      charisma,
      teams: extractTeamCodes(teams),
      preference: preference
        ? { assignment: preference.assignment }
        : undefined,
    };
  }

  static formatToConsumer(
    user: DatabaseConsumer,
    charismaPeriods: MinimalCharismaPeriod[],
  ): Consumer {
    const { transactionsFrom, transactionsTo, ...personalData } = user;
    return {
      ...this.formatToPersonalData(personalData, charismaPeriods),
      balance: Balance.calculate({ transactionsFrom, transactionsTo }),
    };
  }

  static formatToMyInformation(
    user: DatabaseMyUserInformation,
    charismaPeriods: MinimalCharismaPeriod[],
  ): MyUserInformation {
    const {
      _count,
      transactionsFrom,
      transactionsTo,
      eulaApprovedEdition,
      volunteerCharterSignedEdition,
      membershipApplications,
      ...personalData
    } = user;

    return {
      ...this.formatToPersonalData(personalData, charismaPeriods),
      hasApprovedEULA: eulaApprovedEdition === EditionContext.id,
      hasSignedVolunteerCharter:
        volunteerCharterSignedEdition === EditionContext.id,
      permissions: retrievePermissions(user.teams),
      tasksCount: _count.assigned,
      balance: Balance.calculate({ transactionsFrom, transactionsTo }),
      membershipApplication: membershipApplications?.at(0)?.membership ?? null,
    };
  }

  private canUpdateUser(
    author: RequestHydratedUser,
    targetUserId: number,
  ): boolean {
    return author.can(MANAGE_USERS) || author.id === targetUserId;
  }
}

// Admins come from Zitadel and editions are managed from the current one,
// whichever edition is browsed: show the same rights as the API enforces
function pastEditionInformation(
  information: MyUserInformation,
  author: RequestHydratedUser,
): MyUserInformation {
  const pastTeams = information.teams.filter((team) => team !== ADMIN);
  const teams = author.isAdmin ? [...pastTeams, ADMIN] : pastTeams;
  const permissions: Permission[] = author.permissions ?? [];
  return {
    ...information,
    teams,
    permissions: author.canSeeHiddenEditions
      ? [...new Set<Permission>([...permissions, MANAGE_EDITIONS])]
      : permissions,
  };
}
