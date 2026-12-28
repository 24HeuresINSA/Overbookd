import { READY_TO_ASSIGN } from "@overbookd/festival-event-constants";
import { and } from "@prisma/orm-postgres/orm-client";
import { FieldsOf } from "../../../orm";

export function existsAndIsNotReadyToAssign({
  isDeleted,
  status,
}: FieldsOf<"FestivalTask">) {
  return and(isDeleted.eq(false), status.neq(READY_TO_ASSIGN));
}
