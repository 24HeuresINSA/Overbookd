import {
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from "@nestjs/common";
import { JoinTeams, LeaveTeam } from "@overbookd/access-manager";
import { Permission, VALIDATE_FA, VALIDATE_FT } from "@overbookd/permission";
import { SlugifyService } from "@overbookd/slugify";
import { Team } from "@overbookd/team";
import { ADMIN } from "@overbookd/team-code";
import { toStandAloneUser } from "@overbookd/user";
import { existing } from "../common/query/existing";
import {
  selectUserIdentifier,
  selectUserWithTeamCodes,
} from "../common/query/user.query";
import { PrismaService } from "../prisma.service";

export type UpdateTeamForm = {
  name?: string;
  color?: string;
  icon?: string;
};

@Injectable()
export class TeamService {
  private readonly logger = new Logger(TeamService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly joinTeams: JoinTeams,
    private readonly leaveTeam: LeaveTeam,
  ) {}

  async findAll(): Promise<Team[]> {
    return this.prisma.orm.Team.orderBy(({ name }) => name.asc()).all();
  }

  async findFaReviewers(): Promise<Team[]> {
    return this.findTeamsAbleTo(VALIDATE_FA);
  }

  async findFtReviewers(): Promise<Team[]> {
    return this.findTeamsAbleTo(VALIDATE_FT);
  }

  private async findTeamsAbleTo(permissionName: Permission): Promise<Team[]> {
    return this.prisma.orm.Team.where(({ permissions }) =>
      permissions.some({ permissionName }),
    ).all();
  }

  async createTeam(payload: Team): Promise<Team> {
    const code = SlugifyService.apply(payload.code ?? payload.name);
    return this.prisma.orm.Team.create({ ...payload, code });
  }

  async updateTeam(code: string, payload: UpdateTeamForm): Promise<Team> {
    return existing(this.prisma.orm.Team.where({ code }).updateFirst(payload));
  }

  async deleteTeam(code: string): Promise<void> {
    if (code === ADMIN) {
      throw new UnauthorizedException("Touche pas à l'équipe admin !");
    }
    await existing(this.prisma.orm.Team.where({ code }).deleteFirst());
  }

  user(userId: number) {
    return {
      joins: async (teams: string[]) => {
        const member = await this.generateMember(userId);
        await this.joinTeams.apply({ member, teams });
        return this.listTeamsFor(userId);
      },
      leave: async (team: string) => {
        const member = await this.generateMember(userId);
        return this.leaveTeam.apply({ member, team });
      },
    };
  }

  private async generateMember(userId: number) {
    const member = await this.prisma.orm.User.with(selectUserIdentifier)
      .where({ id: userId })
      .first();
    if (member === null) throw new NotFoundException("Utilisateur inconnu");

    return toStandAloneUser(member);
  }

  private async listTeamsFor(userId: number) {
    const user = await this.prisma.orm.User.with(selectUserWithTeamCodes)
      .where({ id: userId })
      .first();
    return user!.teams.map((t) => t.teamCode);
  }
}
