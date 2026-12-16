import type { Edition } from "@overbookd/edition";

export const EDITION_HEADER = "x-overbookd-edition";

export type EditionWithLogo = Edition & { hasLogo: boolean };
