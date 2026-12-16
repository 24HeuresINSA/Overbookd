const SELECTED_EDITION_KEY = "overbookd-edition";

export function parseEditionId(value: string | null): number | undefined {
  const id = Number.parseInt(value ?? "");
  return Number.isNaN(id) ? undefined : id;
}

export function readSelectedEdition(): number | undefined {
  return parseEditionId(localStorage.getItem(SELECTED_EDITION_KEY));
}

export function saveSelectedEdition(id: number | undefined) {
  if (id === undefined) localStorage.removeItem(SELECTED_EDITION_KEY);
  else localStorage.setItem(SELECTED_EDITION_KEY, id.toString());
}
