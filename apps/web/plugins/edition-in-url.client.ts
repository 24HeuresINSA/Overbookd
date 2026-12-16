import type { LocationQuery } from "vue-router";
import {
  EDITION_QUERY_PARAM,
  parseEditionId,
  readSelectedEdition,
  saveSelectedEdition,
} from "~/utils/edition/selected-edition";

export default defineNuxtPlugin(() => {
  const params = new URLSearchParams(window.location.search);
  const id = parseEditionId(params.get(EDITION_QUERY_PARAM));
  if (id !== undefined) saveSelectedEdition(id);

  const router = useRouter();

  router.beforeEach(({ path, query, hash }) => {
    const queryWithEdition = withSelectedEdition(query);
    if (queryWithEdition === query) return;
    return { path, query: queryWithEdition, hash, replace: true };
  });

  // RouterLink builds its href from router.resolve, not from the navigation:
  // a link opened in a new tab keeps the browsed edition only through it
  const resolve = router.resolve.bind(router);
  router.resolve = ((...args: Parameters<typeof resolve>) => {
    const resolved = resolve(...args);
    const query = withSelectedEdition(resolved.query);
    if (query === resolved.query) return resolved;
    return resolve({ path: resolved.path, query, hash: resolved.hash });
  }) as typeof router.resolve;
});

function withSelectedEdition(query: LocationQuery): LocationQuery {
  const edition = readSelectedEdition();
  if (edition === undefined || EDITION_QUERY_PARAM in query) return query;
  return { ...query, [EDITION_QUERY_PARAM]: `${edition}` };
}
