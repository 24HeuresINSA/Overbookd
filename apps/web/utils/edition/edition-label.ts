import type { Edition } from "@overbookd/edition";

export function editionOrdinal(id: number): string {
  return `${id}e`;
}

export function editionLabel({ id, name }: Pick<Edition, "id" | "name">) {
  return name ?? `${id}ème`;
}
