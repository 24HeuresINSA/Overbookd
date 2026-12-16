import { AuthGuard } from "@nestjs/passport";
import {
  retrievePermissions,
  TeamWithNestedPermissions,
} from "../../team/utils/permissions";
import { ConnectedZitadelUser } from "../zitadel-types";
import { PrismaService } from "../../prisma.service";
import { Reflector } from "@nestjs/core";
import {
  ExecutionContext,
  HttpException,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { lastValueFrom, Observable } from "rxjs";
import { AdditionalOverbookdUserData } from "../request-hydrated-user";
import { IS_PUBLIC_KEY } from "../decorators/public.decorator";
import { SSE_KEY } from "../decorators/sse-auth.decorator";
import { HARD, VIEUX } from "@overbookd/team-code";
import { isPermission, MANAGE_EDITIONS } from "@overbookd/permission";
import { OIDC_ROLES_CLAIMS, oidcRoles } from "@overbookd/oidc";
import { EditionContext } from "../../edition/edition.context";

const VETERAN_TEAMS: string[] = [HARD, VIEUX];

type EditionAccess = Pick<
  AdditionalOverbookdUserData,
  "permissions" | "canBrowsePastEditions" | "canSeeHiddenEditions"
>;

export type RawRequestUserData = ConnectedZitadelUser & {
  overbookdData: AdditionalOverbookdUserData;
};

@Injectable()
export class ZitadelAuthGuard extends AuthGuard("zitadel") {
  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
  ) {
    super();
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const skipAuth = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (skipAuth) return true;

    const request = context.switchToHttp().getRequest();

    const sseAuth = this.reflector.getAllAndOverride<boolean>(SSE_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (sseAuth) {
      if (!request.headers.authorization && request.query.token) {
        request.headers.authorization = `Bearer ${request.query.token}`;
      }
    }

    try {
      const result = await super.canActivate(context);
      const canActivate =
        result instanceof Observable ? await lastValueFrom(result) : result;

      const zitadelUser: ConnectedZitadelUser | undefined = request.user;
      if (!zitadelUser) return canActivate;

      const rawOverbookdData = await this.prisma.user.findFirst({
        where: {
          OR: [{ email: zitadelUser.email }, { zitadelId: zitadelUser.sub }],
        },
        select: {
          id: true,
          teams: {
            select: {
              team: {
                select: {
                  code: true,
                  permissions: {
                    select: {
                      permissionName: true,
                    },
                  },
                },
              },
            },
          },
        },
      });
      if (!rawOverbookdData) return canActivate;

      const teams = rawOverbookdData.teams.map(({ team }) => team.code);
      const access = await this.editionAccess(rawOverbookdData, teams);
      const isAdmin = oidcRoles.ADMIN in (zitadelUser[OIDC_ROLES_CLAIMS] ?? {});
      const userData: RawRequestUserData = {
        ...zitadelUser,
        overbookdData: {
          id: rawOverbookdData.id,
          teams,
          permissions: access.permissions,
          canBrowsePastEditions: isAdmin || access.canBrowsePastEditions,
          canSeeHiddenEditions: isAdmin || access.canSeeHiddenEditions,
        },
      };
      request.user = userData;

      return canActivate;
    } catch (error) {
      if (error instanceof UnauthorizedException)
        throw new HttpException({ message: "Session expirée" }, 440);
      throw error;
    }
  }

  private async editionAccess(
    user: { id: number; teams: TeamWithNestedPermissions[] },
    teams: string[],
  ): Promise<EditionAccess> {
    const edition = EditionContext.edition;
    if (!edition || edition.isCurrent) {
      return currentEditionAccess(user.teams, teams);
    }
    return this.pastEditionAccess(user, teams);
  }

  private async pastEditionAccess(
    user: { id: number; teams: TeamWithNestedPermissions[] },
    teams: string[],
  ): Promise<EditionAccess> {
    const currentTeams = await EditionContext.runInCurrentEdition(() =>
      this.prisma.userTeam.findMany({
        where: { userId: user.id },
        select: {
          teamCode: true,
          team: {
            select: {
              permissions: {
                where: { permissionName: MANAGE_EDITIONS },
                select: { permissionName: true },
              },
            },
          },
        },
      }),
    );
    const canBrowsePastEditions = currentTeams.some(({ teamCode }) =>
      isVeteran(teamCode),
    );
    const canSeeHiddenEditions = currentTeams.some(
      ({ team }) => team.permissions.length > 0,
    );
    if (!canBrowsePastEditions) {
      return { permissions: [], canBrowsePastEditions, canSeeHiddenEditions };
    }

    const hardPermissions = await this.prisma.teamPermission.findMany({
      where: { teamCode: HARD },
      select: { permissionName: true },
    });
    const browsingPermissions = hardPermissions
      .map(({ permissionName }) => permissionName)
      .filter(isPermission);
    const correctingPermissions = teams.includes(HARD)
      ? retrievePermissions(user.teams)
      : [];
    const permissions = [
      ...new Set([...browsingPermissions, ...correctingPermissions]),
    ];
    return { permissions, canBrowsePastEditions, canSeeHiddenEditions };
  }
}

function isVeteran(team: string): boolean {
  return VETERAN_TEAMS.includes(team);
}

function currentEditionAccess(
  teamsWithPermissions: TeamWithNestedPermissions[],
  teams: string[],
): EditionAccess {
  const permissions = retrievePermissions(teamsWithPermissions);
  return {
    permissions,
    canBrowsePastEditions: teams.some(isVeteran),
    canSeeHiddenEditions: permissions.includes(MANAGE_EDITIONS),
  };
}
