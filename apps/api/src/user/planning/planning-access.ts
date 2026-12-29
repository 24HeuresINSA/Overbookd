import { ForbiddenException } from "@nestjs/common";
import { VIEW_ALL_PLANNINGS } from "@overbookd/permission";
import { RequestHydratedUser } from "../../authentication-zitadel/request-hydrated-user";

export function checkPlanningAccess(
  reader: RequestHydratedUser,
  volunteerId: number,
) {
  const isOwnPlanning = reader.id === volunteerId;
  if (isOwnPlanning || reader.can(VIEW_ALL_PLANNINGS)) return;

  throw new ForbiddenException(
    "Tu ne peux pas consulter le planning d'un·e autre bénévole",
  );
}
