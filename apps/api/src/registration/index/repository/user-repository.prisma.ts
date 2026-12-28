import { RegistrationFormStepUser } from "@overbookd/http";
import {
  RegistrationTeams,
  isRegistrationTeamCode,
} from "@overbookd/registration";
import { UserName } from "@overbookd/user";
import { existing } from "../../../common/query/existing";
import { USER_NAME } from "../../../common/query/user.query";
import { orm } from "../../../orm";
import { PrismaService } from "../../../prisma.service";
import { extractTeamCodes } from "../../../team/team.utils";
import { DatabaseTeamCode } from "../../../user/user.model";
import { selectTeamWithCode } from "../../../user/user.query";
import { UserForRegistrationRepository } from "../registration.service";

const selectUser = orm.User.fragment((users) =>
  users
    .select(...USER_NAME, "email", "phoneNumber", "birthDate", "comment")
    .include("teams", selectTeamWithCode),
);

type DatabaseUser = UserName & {
  email: string;
  phoneNumber: string;
  birthDate: Date;
  comment: string | null;
  teams: DatabaseTeamCode[];
};

export class PrismaUserForRegistrationRepository implements UserForRegistrationRepository {
  constructor(private readonly prisma: PrismaService) {}

  async getZitadelIdByEmail(email: string): Promise<string | null> {
    const user = await this.prisma.orm.User.select("zitadelId")
      .where({ email })
      .first();
    return user?.zitadelId ?? null;
  }

  async getByEmail(email: string): Promise<RegistrationFormStepUser> {
    const user = await this.prisma.orm.User.with(selectUser)
      .where({ email })
      .first();
    if (!user) return undefined!;
    return this.formatUser(user);
  }

  async getById(id: number): Promise<RegistrationFormStepUser> {
    const user = await this.prisma.orm.User.with(selectUser)
      .where({ id })
      .first();
    if (!user) return undefined!;
    return this.formatUser(user);
  }

  async updateZitadelIdByEmail(
    email: string,
    zitadelId: string,
  ): Promise<void> {
    await existing(
      this.prisma.orm.User.where({ email }).updateFirst({ zitadelId }),
    );
  }

  private formatUser(user: DatabaseUser): RegistrationFormStepUser {
    const teamCodes = extractTeamCodes(user.teams);
    return {
      firstName: user.firstName,
      lastName: user.lastName,
      nickname: user.nickname!,
      email: user.email,
      birthDate: user.birthDate,
      comment: user.comment!,
      mobilePhone: user.phoneNumber,
      teams: teamCodes.filter(isRegistrationTeamCode) as RegistrationTeams,
    };
  }
}
