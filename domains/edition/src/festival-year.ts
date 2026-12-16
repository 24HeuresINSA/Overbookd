import type { Edition } from "./edition.js";

const FIRST_FESTIVAL_YEAR = 1975;

export function festivalYearOf({
  id,
  eventStart,
}: Pick<Edition, "id" | "eventStart">): number {
  return eventStart?.getFullYear() ?? FIRST_FESTIVAL_YEAR + id;
}
