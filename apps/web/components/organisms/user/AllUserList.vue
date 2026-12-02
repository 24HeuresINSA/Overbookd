<template>
  <v-data-table
    :headers="headers"
    :items="filteredUsers"
    :items-per-page="20"
    density="comfortable"
    no-data-text="Aucun·e utilisateur·ice trouvé·e"
    :mobile="isMobile"
    :class="{ unclickable: !canViewUserDetails }"
    :row-props="highlightInconsistentTeams"
    hover
    @click:row="openUserDialog"
  >
    <template #top>
      <v-text-field
        v-model="search"
        label="Rechercher un·e utilisateur·ice"
        prepend-inner-icon="mdi-magnify"
        clearable
        hide-details
        @click:clear="search = ''"
      />
    </template>

    <template #item.teams="{ item }">
      <div class="teams">
        <TeamChip
          v-for="team of item.teams"
          :key="team"
          :team="team"
          show-hidden
        />
      </div>
    </template>

    <template #item.isDeleted="{ item }">
      <v-chip
        :text="item.isDeleted ? 'Supprimé' : 'Actif'"
        :color="item.isDeleted ? 'error' : 'success'"
        size="small"
        variant="elevated"
      />
    </template>

    <template #item.zitadelId="{ item }">
      <span v-if="item.zitadelId">{{ item.zitadelId }}</span>
      <span v-else>✕</span>
    </template>
  </v-data-table>

  <v-dialog v-model="isUserDialogOpen" :width="canAssignVolunteer ? 1400 : 700">
    <VolunteerInformationDialogCard
      v-if="selectedUser"
      :volunteer="selectedUser"
      @updated="closeUserDialog"
      @close="closeUserDialog"
    />
  </v-dialog>
</template>

<script lang="ts" setup>
import {
  buildUserNameWithNickname,
  type UserWithAccountStatus,
} from "@overbookd/user";
import type { TableHeaders } from "~/utils/vuetify/component-props";
import {
  matchingSearchItems,
  type Searchable,
} from "~/utils/search/search.utils";
import { toSearchable } from "~/utils/search/searchable-user.utils";
import {
  AFFECT_VOLUNTEER,
  VIEW_VOLUNTEER_DETAILS,
} from "@overbookd/permission";
import { HARD, PERSONNE, SOFT, VIEUX } from "@overbookd/team-code";

const userStore = useUserStore();
const layoutStore = useLayoutStore();
const teamStore = useTeamStore();
const myStore = useMyStore();
const availabilityStore = useVolunteerAvailabilityStore();

onMounted(() => userStore.fetchAllUsers());

const headers: TableHeaders = [
  {
    title: "Nom",
    key: "name",
    value: buildUserNameWithNickname,
    sortable: true,
  },
  { title: "Email", key: "email", sortable: true },
  {
    title: "Équipes",
    key: "teams",
    sortable: true,
    sort: (a: string[], b: string[]) => a.length - b.length,
  },
  { title: "Statut", key: "isDeleted", sortable: true },
  { title: "ID Zitadel", key: "zitadelId", sortable: true },
];
const isMobile = computed<boolean>(() => layoutStore.isMobile);

const search = ref<string>("");
const searchableUsers = computed<Searchable<UserWithAccountStatus>[]>(() =>
  userStore.allUsers.map(toSearchable),
);

const MEMBERSHIP_TEAMS = [SOFT, HARD, VIEUX];

const getTeamName = (code: string): string =>
  teamStore.getTeamByCode(code)?.name ?? code;
const personneTeamName = computed<string>(() => getTeamName(PERSONNE));
const membershipTeamNames = computed<string>(() => {
  const names = [SOFT, HARD, VIEUX].map(getTeamName);
  return `${names.slice(0, -1).join(", ")} ou ${names.at(-1)}`;
});
const getTeamsInconsistency = (
  user: UserWithAccountStatus,
): string | undefined => {
  if (user.isDeleted) return undefined;
  const isPersonne = user.teams.includes(PERSONNE);
  const isMember = user.teams.some((team) => MEMBERSHIP_TEAMS.includes(team));
  if (isPersonne && !isMember) {
    return `Fait partie de l'équipe ${personneTeamName.value} mais d'aucune des équipes ${membershipTeamNames.value}`;
  }
  if (!isPersonne && isMember) {
    return `Fait partie de l'équipe ${membershipTeamNames.value} mais pas de l'équipe ${personneTeamName.value}`;
  }
  return undefined;
};
const hasInconsistentTeams = (user: UserWithAccountStatus): boolean =>
  getTeamsInconsistency(user) !== undefined;
const highlightInconsistentTeams = (row: { item: UserWithAccountStatus }) => {
  const inconsistency = getTeamsInconsistency(row.item);
  return {
    class: { "inconsistent-teams": inconsistency !== undefined },
    title: inconsistency,
  };
};

const filteredUsers = computed<UserWithAccountStatus[]>(() =>
  matchingSearchItems(searchableUsers.value, search.value).toSorted(
    (a, b) => Number(hasInconsistentTeams(b)) - Number(hasInconsistentTeams(a)),
  ),
);

const canViewUserDetails = computed<boolean>(() =>
  myStore.can(VIEW_VOLUNTEER_DETAILS),
);
const canAssignVolunteer = computed<boolean>(() =>
  myStore.can(AFFECT_VOLUNTEER),
);

const selectedUser = computed(() => userStore.selectedUser);
const isUserDialogOpen = ref<boolean>(false);
const openUserDialog = async (
  _: MouseEvent,
  { item }: { item: UserWithAccountStatus },
) => {
  if (!canViewUserDetails.value) return;
  await userStore.findUserById(item.id);
  if (selectedUser.value?.id !== item.id) return;
  if (canAssignVolunteer.value) {
    availabilityStore.fetchVolunteerAvailabilities(item.id);
  }
  isUserDialogOpen.value = true;
};
const closeUserDialog = () => {
  isUserDialogOpen.value = false;
};
</script>

<style lang="scss" scoped>
.unclickable :deep(.v-data-table__tr--clickable) {
  cursor: default;
}

:deep(.inconsistent-teams) {
  background-color: rgba(var(--v-theme-error), 0.3);
}

.teams {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}
</style>
