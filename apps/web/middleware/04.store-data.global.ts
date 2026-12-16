export default defineNuxtRouteMiddleware(async () => {
  const teamStore = useTeamStore();
  const editionStore = useEditionStore();
  const oidc = useOidcAuth();

  const isLoggedIn = oidc.loggedIn.value;
  if (!isLoggedIn && editionStore.selectedId !== undefined) {
    editionStore.unselect();
  }
  const shouldFetchTeams = teamStore.teams.length === 0;
  const shouldFetchCurrentEdition = !editionStore.current;
  const shouldFetchVisibleEditions =
    editionStore.editions.length === 0 && isLoggedIn;

  const actions = [
    shouldFetchTeams ? teamStore.fetchTeams() : undefined,
    shouldFetchCurrentEdition ? editionStore.fetchCurrent() : undefined,
    shouldFetchVisibleEditions ? editionStore.fetchVisible() : undefined,
  ].filter(Boolean);
  await Promise.all(actions);
});
