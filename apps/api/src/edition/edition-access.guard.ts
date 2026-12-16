import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from "@nestjs/common";
import {
  checkEditionAccess,
  EditionAccessDenied,
  type EditionVisitor,
} from "@overbookd/edition";
import { HARD } from "@overbookd/team-code";
import { RequestHydratedUser } from "../authentication-zitadel/request-hydrated-user";
import { RawRequestUserData } from "../authentication-zitadel/guards/zitadel.auth.guard";
import { EditionContext } from "./edition.context";

const READ_METHODS = ["GET", "HEAD", "OPTIONS"];

@Injectable()
export class EditionAccessGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const edition = EditionContext.edition;
    if (!edition) return true;

    const request = context.switchToHttp().getRequest();
    const intent = READ_METHODS.includes(request.method) ? "read" : "write";
    try {
      checkEditionAccess(edition, toVisitor(request.user), intent);
      return true;
    } catch (error) {
      if (error instanceof EditionAccessDenied) {
        throw new ForbiddenException(error.message);
      }
      throw error;
    }
  }
}

function toVisitor(
  rawUser: RawRequestUserData | undefined,
): EditionVisitor | undefined {
  if (!rawUser) return undefined;
  const user = RequestHydratedUser.fromRequestRawUser(rawUser);
  return {
    canBrowsePastEditions: user.canBrowsePastEditions ?? false,
    canSeeHiddenEditions: user.canSeeHiddenEditions ?? false,
    canCorrect: user.isMemberOf(HARD),
  };
}
