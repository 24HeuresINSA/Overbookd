import {
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { AssignmentEvent } from "@overbookd/assignment";
import { Charisma } from "@overbookd/charisma";
import { Consumer } from "@overbookd/http";
import { OverbookdOidcRole, oidcRoles } from "@overbookd/oidc";
import {
  BE_AFFECTED,
  HAVE_PERSONAL_ACCOUNT,
  MANAGE_ADMINS,
  MANAGE_USERS,
  Permission,
} from "@overbookd/permission";
import { Balance } from "@overbookd/personal-account";
import { ForgetMember } from "@overbookd/registration";
import { ADMIN, INVITE, PERSONNE } from "@overbookd/team-code";
import { Edition, OverDate } from "@overbookd/time";
import {
  MyUserInformation,
  Profile,
  User,
  UserPersonalData,
  UserUpdateForm,
  UserWithAccountStatus,
  UserWithProfilePicture,
} from "@overbookd/user";
import { toPlanningEventFromAssignment } from "../assignment/common/repository/planning.prisma";
import { selectPlanningEventFor } from "../assignment/common/repository/planning.query";
import { RequestHydratedUser } from "../authentication-zitadel/request-hydrated-user";
import {
  MinimalCharismaPeriod,
  SELECT_CHARISMA_PERIOD,
} from "../common/query/charisma.query";
import { IS_NOT_DELETED } from "../common/query/not-deleted.query";
import {
  SELECT_TEAM_CODES,
  SELECT_USER_IDENTIFIER,
  SELECT_USER_WITH_PROFILE_PICTURE,
} from "../common/query/user.query";
import { PrismaService } from "../prisma.service";
import { extractTeamCodes } from "../team/team.utils";
import { retrievePermissions } from "../team/utils/permissions";
import {
  DatabaseMyUserInformation,
  DatabaseUserPersonalData,
} from "./user.model";
import {
  SELECT_CONSUMER,
  SELECT_MY_USER_INFORMATION,
  SELECT_USER_PERSONAL_DATA,
  SELECT_USER_PERSONAL_DATA_FOR_USER_MANAGER,
  hasPermission,
} from "./user.query";
import { ZitadelService } from "./zitadel.service";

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
        where: { userId_teamCode: { userId, teamCode: team } },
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
    currentUser: RequestHydratedUser,
  ): Promise<UserPersonalData | null> {
    const select = UserService.selectPersonalDataFor(currentUser);

    const [user, charismaPeriods] = await Promise.all([
      this.prisma.user.findUnique({ where: { id }, select }),
      this.selectCharismaPeriods(),
    ]);
    return UserService.formatToPersonalData(user, charismaPeriods);
  }

  async getMyInformation({
    id,
  }: RequestHydratedUser): Promise<MyUserInformation> {
    const [user, charismaPeriods] = await Promise.all([
      this.prisma.user.findUnique({
        where: { id },
        select: SELECT_MY_USER_INFORMATION,
      }),
      this.selectCharismaPeriods(),
    ]);
    return UserService.formatToMyInformation(user, charismaPeriods);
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
      data: { hasApprovedEULA: true },
    });
  }

  async signVolunteerCharter({ id }: RequestHydratedUser): Promise<void> {
    await this.prisma.user.update({
      where: { id },
      data: { hasSignedVolunteerCharter: true },
    });
  }

  async getVolunteers(
    currentUser: RequestHydratedUser,
  ): Promise<UserPersonalData[]> {
    const select = UserService.selectPersonalDataFor(currentUser);
    const [volunteers, charismaPeriods] = await Promise.all([
      this.prisma.user.findMany({
        where: { ...IS_NOT_DELETED, ...hasPermission(BE_AFFECTED) },
        select,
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
            membershipApplications: { where: { edition: Edition.current } },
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

  getUsersWithPermission(permission: Permission): Promise<User[]> {
    return this.prisma.user.findMany({
      orderBy: { id: "asc" },
      where: { ...IS_NOT_DELETED, ...hasPermission(permission) },
      select: SELECT_USER_IDENTIFIER,
    });
  }

  async getAllPersonalAccountConsumers(): Promise<Consumer[]> {
    const consumers = await this.prisma.user.findMany({
      where: { ...IS_NOT_DELETED, ...hasPermission(HAVE_PERSONAL_ACCOUNT) },
      select: SELECT_CONSUMER,
    });
    return consumers.map(
      ({ teams, transactionsFrom, transactionsTo, ...consumer }) => ({
        ...consumer,
        teams: teams.map(({ teamCode }) => teamCode),
        balance: Balance.calculate({ transactionsFrom, transactionsTo }),
      }),
    );
  }

  getTransferPayees(): Promise<UserWithProfilePicture[]> {
    return this.prisma.user.findMany({
      where: { ...IS_NOT_DELETED, ...hasPermission(HAVE_PERSONAL_ACCOUNT) },
      select: SELECT_USER_WITH_PROFILE_PICTURE,
    });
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
    if (userData.note !== undefined && !author.can(MANAGE_USERS)) {
      throw new ForbiddenException(
        "Tu ne peux pas modifier la note des humain·es",
      );
    }

    const [user, charismaPeriods] = await Promise.all([
      this.prisma.user.update({
        where: { id: targetId },
        select: {
          ...UserService.selectPersonalDataFor(author),
          zitadelId: true,
        },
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

  private static selectPersonalDataFor(reader: RequestHydratedUser) {
    return reader.can(MANAGE_USERS)
      ? SELECT_USER_PERSONAL_DATA_FOR_USER_MANAGER
      : SELECT_USER_PERSONAL_DATA;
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

  static formatToMyInformation(
    user: DatabaseMyUserInformation,
    charismaPeriods: MinimalCharismaPeriod[],
  ): MyUserInformation {
    const {
      _count,
      transactionsFrom,
      transactionsTo,
      hasApprovedEULA,
      hasSignedVolunteerCharter,
      membershipApplications,
      ...personalData
    } = user;

    return {
      ...this.formatToPersonalData(personalData, charismaPeriods),
      hasApprovedEULA,
      hasSignedVolunteerCharter,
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
