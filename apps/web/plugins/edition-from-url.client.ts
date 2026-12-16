import {
  parseEditionId,
  saveSelectedEdition,
} from "~/utils/edition/selected-edition";

export default defineNuxtPlugin(() => {
  const params = new URLSearchParams(window.location.search);
  const id = parseEditionId(params.get("edition"));
  if (id !== undefined) saveSelectedEdition(id);
});
