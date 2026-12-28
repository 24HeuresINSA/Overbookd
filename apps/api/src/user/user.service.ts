import {
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { AssignmentEvent } from "@overbookd/assignment";
import { Charisma } from "@overbookd/charisma";
import { Consumer } from "@overbookd/http";
import { oidcRoles, OverbookdOidcRole } from "@overbookd/oidc";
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
import {
  isAssignedToOnExistingTask,
  selectPlanningEventFor,
} from "../assignment/common/repository/planning.query";
import { RequestHydratedUser } from "../authentication-zitadel/request-hydrated-user";
import {
  CHARISMA_PERIOD,
  MinimalCharismaPeriod,
} from "../common/query/charisma.query";
import { existing } from "../common/query/existing";
import { IS_NOT_DELETED } from "../common/query/not-deleted.query";
import {
  hasPermission,
  selectTeamCode,
  selectUserIdentifier,
  selectUserWithProfilePicture,
  USER_IDENTIFIER,
} from "../common/query/user.query";
import { PrismaService } from "../prisma.service";
import { extractTeamCodes } from "../team/team.utils";
import { retrievePermissions } from "../team/utils/permissions";
import {
  DatabaseMyUserInformation,
  DatabaseUserPersonalData,
} from "./user.model";
import {
  selectConsumer,
  selectMyUserInformation,
  selectUpdatedUser,
  selectUpdatedUserForUserManager,
  selectUserPersonalData,
  selectUserPersonalDataForUserManager,
} from "./user.query";
import { ZitadelService } from "./zitadel.service";

function withBirthDateAsDate<T extends { birthDate?: Date }>(form: T): T {
  return { ...form, birthDate: form.birthDate && new Date(form.birthDate) };
}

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
    const updatedUser = await existing(
      this.prisma.orm.User.select("birthDate", "phoneNumber")
        .where({ id: user.id })
        .updateFirst(data),
    );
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
    const hasTeam = await this.prisma.orm.UserTeam.where({
      teamCode: team,
      userId,
    }).first();
    if (hasZitadelRole && !hasTeam) {
      await this.prisma.orm.UserTeam.createAndCount(
        [team, ...additionalTeams].map((teamCode) => ({ userId, teamCode })),
        { onConflict: "skip" },
      );
      return;
    }
    if (!hasZitadelRole && hasTeam) {
      await existing(
        this.prisma.orm.UserTeam.where({
          userId,
          teamCode: team,
        }).deleteFirst(),
      );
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
    const [user, charismaPeriods] = await Promise.all([
      this.prisma.orm.User.with(UserService.selectPersonalDataFor(currentUser))
        .where({ id })
        .first(),
      this.selectCharismaPeriods(),
    ]);
    return UserService.formatToPersonalData(user!, charismaPeriods);
  }

  async getMyInformation({
    id,
  }: RequestHydratedUser): Promise<MyUserInformation> {
    const [user, charismaPeriods] = await Promise.all([
      this.prisma.orm.User.with(selectMyUserInformation).where({ id }).first(),
      this.selectCharismaPeriods(),
    ]);
    return UserService.formatToMyInformation(user!, charismaPeriods);
  }

  async updateMyInformation(
    author: RequestHydratedUser,
    profile: Partial<Profile>,
  ): Promise<MyUserInformation | null> {
    const [updatedUser, charismaPeriods, _] = await Promise.all([
      existing(
        this.prisma.orm.User.with(selectMyUserInformation)
          .where({ id: author.id })
          .updateFirst(withBirthDateAsDate(profile)),
      ),
      this.selectCharismaPeriods(),
      this.zitadelService.updateZitadelUser(author.zitadelId, {
        profile: {
          givenName: profile.firstName!,
          familyName: profile.lastName!,
          nickName: profile.nickname!,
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
    await existing(
      this.prisma.orm.User.where({ id }).updateFirst({ hasApprovedEULA: true }),
    );
  }

  async signVolunteerCharter({ id }: RequestHydratedUser): Promise<void> {
    await existing(
      this.prisma.orm.User.where({ id }).updateFirst({
        hasSignedVolunteerCharter: true,
      }),
    );
  }

  async getVolunteers(
    currentUser: RequestHydratedUser,
  ): Promise<UserPersonalData[]> {
    const [volunteers, charismaPeriods] = await Promise.all([
      this.prisma.orm.User.with(UserService.selectPersonalDataFor(currentUser))
        .where(IS_NOT_DELETED)
        .where(hasPermission(BE_AFFECTED))
        .orderBy(({ id }) => id.asc())
        .all(),
      this.selectCharismaPeriods(),
    ]);
    return volunteers.map((volunteer) =>
      UserService.formatToPersonalData(volunteer, charismaPeriods),
    );
  }

  async getAllUsers(): Promise<UserWithAccountStatus[]> {
    const users = await this.prisma.orm.User.select(
      ...USER_IDENTIFIER,
      "email",
      "zitadelId",
      "isDeleted",
      "lastLoginAt",
    )
      .include("teams", selectTeamCode)
      .include("membershipApplications", (applications) =>
        applications.where({ edition: Edition.current }).count(),
      )
      .orderBy(({ id }) => id.asc())
      .all();
    return users.map(({ teams, membershipApplications, ...user }) => ({
      ...user,
      teams: teams.map(({ teamCode }) => teamCode),
      hasMembershipApplication: membershipApplications > 0,
    }));
  }

  async getUsersWithPermission(permission: Permission): Promise<User[]> {
    return this.prisma.orm.User.with(selectUserIdentifier)
      .where(IS_NOT_DELETED)
      .where(hasPermission(permission))
      .orderBy(({ id }) => id.asc())
      .all();
  }

  async getAllPersonalAccountConsumers(): Promise<Consumer[]> {
    const consumers = await this.prisma.orm.User.with(selectConsumer)
      .where(IS_NOT_DELETED)
      .where(hasPermission(HAVE_PERSONAL_ACCOUNT))
      .all();
    return consumers.map(
      ({ teams, transactionsFrom, transactionsTo, ...consumer }) => ({
        ...consumer,
        teams: teams.map(({ teamCode }) => teamCode),
        balance: Balance.calculate({ transactionsFrom, transactionsTo }),
      }),
    );
  }

  async getTransferPayees(): Promise<UserWithProfilePicture[]> {
    return this.prisma.orm.User.with(selectUserWithProfilePicture)
      .where(IS_NOT_DELETED)
      .where(hasPermission(HAVE_PERSONAL_ACCOUNT))
      .all();
  }

  async getVolunteerAssignments(
    volunteerId: number,
  ): Promise<AssignmentEvent[]> {
    const assignments = await this.prisma.orm.Assignment.with(
      selectPlanningEventFor(volunteerId),
    )
      .where(isAssignedToOnExistingTask(volunteerId))
      .all();

    return assignments.map(toPlanningEventFromAssignment);
  }

  private async getUserTeams(userId: number): Promise<string[]> {
    const teams = await this.prisma.orm.Team.select("code")
      .where(({ users }) => users.some({ userId }))
      .all();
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
      existing(
        this.prisma.orm.User.with(UserService.selectUpdatedUserFor(author))
          .where({ id: targetId })
          .updateFirst(withBirthDateAsDate(userData)),
      ),
      this.selectCharismaPeriods(),
    ]);

    if (user.zitadelId) {
      await this.zitadelService.updateZitadelUser(user.zitadelId, {
        profile: {
          givenName: userData.firstName,
          familyName: userData.lastName,
          nickName: userData.nickname!,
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
    return this.prisma.orm.CharismaPeriod.select(...CHARISMA_PERIOD).all();
  }

  private static selectPersonalDataFor(reader: RequestHydratedUser) {
    return reader.can(MANAGE_USERS)
      ? selectUserPersonalDataForUserManager
      : selectUserPersonalData;
  }

  private static selectUpdatedUserFor(reader: RequestHydratedUser) {
    return reader.can(MANAGE_USERS)
      ? selectUpdatedUserForUserManager
      : selectUpdatedUser;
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
      assigned: tasksCount,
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
      tasksCount,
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
