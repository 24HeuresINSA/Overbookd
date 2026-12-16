import { EditionContext } from "./edition.context";

/**
 * Archived festival activities, festival tasks and borrows keep their rows
 * but move to `edition * ARCHIVED_ID_OFFSET + id`, so the next edition
 * numbers them from 1 again. Foreign keys follow with ON UPDATE CASCADE.
 */
export const ARCHIVED_ID_OFFSET = 100_000;

type MaxId = { _max: { id: number | null } };

export async function nextIdAfter(maxIdQuery: Promise<MaxId>): Promise<number> {
  const { _max } = await maxIdQuery;
  return nextIdInRequestedEdition(_max.id);
}

function nextIdInRequestedEdition(maxId: number | null): number {
  if (maxId) return maxId + 1;
  const edition = EditionContext.edition;
  const isPastEdition = edition && !edition.isCurrent;
  return isPastEdition ? edition.id * ARCHIVED_ID_OFFSET + 1 : 1;
}
