import type { NextFunction, Request, Response } from "express";
import { EditionNotFound } from "@overbookd/edition";
import { EDITION_HEADER } from "@overbookd/http";
import { PrismaService } from "../prisma.service";
import { EditionContext } from "./edition.context";

const SELECT_EDITION = { id: true, isReadOnly: true, isHidden: true };
const ALWAYS_IN_CURRENT_EDITION = ["/editions", "/users/sync"];

export function scopeRequestToEdition(prisma: PrismaService) {
  return async (request: Request, response: Response, next: NextFunction) => {
    try {
      const current = await prisma.edition.findFirstOrThrow({
        select: SELECT_EDITION,
        orderBy: { id: "desc" },
      });
      const requestedId = findRequestedEditionId(request) ?? current.id;
      const requested =
        requestedId === current.id
          ? current
          : await prisma.edition.findUnique({
              where: { id: requestedId },
              select: SELECT_EDITION,
            });
      if (!requested) {
        response.status(400).json({
          message: new EditionNotFound(requestedId).message,
          error: "Bad Request",
          statusCode: 400,
        });
        return;
      }

      const edition = {
        ...requested,
        isCurrent: requested.id === current.id,
        currentId: current.id,
      };
      EditionContext.run(edition, next);
    } catch (error) {
      next(error);
    }
  };
}

function findRequestedEditionId(request: Request): number | undefined {
  const isAlwaysInCurrentEdition = ALWAYS_IN_CURRENT_EDITION.some(
    (path) => request.path === path || request.path.startsWith(`${path}/`),
  );
  if (isAlwaysInCurrentEdition) return undefined;

  const id = Number.parseInt(request.header(EDITION_HEADER) ?? "");
  return Number.isNaN(id) ? undefined : id;
}
