export type DatabaseList = readonly (string | null)[] | null;

/** PostgreSQL allows null instead of a list, and null among its items. */
export function toList(items: DatabaseList): string[] {
  return (items ?? []).filter((item) => item !== null);
}
