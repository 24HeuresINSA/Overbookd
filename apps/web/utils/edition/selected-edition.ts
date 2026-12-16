// Per tab: each tab browses its own edition and keeps it on refresh
const SELECTED_EDITION_KEY = "overbookd-edition";
export const EDITION_QUERY_PARAM = "edition";

export function parseEditionId(value: string | null): number | undefined {
  const id = Number.parseInt(value ?? "");
  return Number.isNaN(id) ? undefined : id;
}

export function readSelectedEdition(): number | undefined {
  return parseEditionId(sessionStorage.getItem(SELECTED_EDITION_KEY));
}

export function saveSelectedEdition(id: number | undefined) {
  if (id === undefined) sessionStorage.removeItem(SELECTED_EDITION_KEY);
  else sessionStorage.setItem(SELECTED_EDITION_KEY, id.toString());
}
