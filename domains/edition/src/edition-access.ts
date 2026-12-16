import type { Edition } from "./edition.js";
import { EditionAccessDenied } from "./edition.error.js";

export type RequestedEdition = Pick<
  Edition,
  "id" | "isReadOnly" | "isHidden"
> & {
  isCurrent: boolean;
};

export type EditionVisitor = {
  canBrowsePastEditions: boolean;
  canSeeHiddenEditions: boolean;
  canCorrect: boolean;
};

export type EditionIntent = "read" | "write";

export function checkEditionAccess(
  edition: RequestedEdition,
  visitor: EditionVisitor | undefined,
  intent: EditionIntent,
): void {
  if (edition.isCurrent) return;
  if (!visitor) {
    if (intent === "read" && !edition.isHidden) return;
    throw new EditionAccessDenied(
      "Les éditions passées sont réservées aux membres connecté·es",
    );
  }
  if (!visitor.canBrowsePastEditions) {
    throw new EditionAccessDenied("Tu n'as pas accès aux éditions passées");
  }
  if (edition.isHidden && !visitor.canSeeHiddenEditions) {
    throw new EditionAccessDenied(`La ${edition.id}e édition est masquée`);
  }
  if (intent === "read") return;
  if (edition.isReadOnly) {
    throw new EditionAccessDenied(
      `La ${edition.id}e édition est en lecture seule`,
    );
  }
  if (!visitor.canCorrect) {
    throw new EditionAccessDenied(
      `Seul·es les admins et les hards de la ${edition.id}e édition peuvent la corriger`,
    );
  }
}
