import { ForbiddenException } from "@nestjs/common";
import { EditionContext } from "./edition.context";

export const PAST_EDITION_TRANSACTIONS =
  "Les transactions d'une édition passée ne peuvent plus être modifiées";

export function refuseTransactionsOutsideCurrentEdition(): void {
  if (!EditionContext.isCurrent) {
    throw new ForbiddenException(PAST_EDITION_TRANSACTIONS);
  }
}
