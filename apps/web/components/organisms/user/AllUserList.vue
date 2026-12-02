<template>
  <v-data-table
    :headers="headers"
    :items="filteredUsers"
    :items-per-page="20"
    density="comfortable"
    no-data-text="Aucun·e utilisateur·ice trouvé·e"
    :mobile="isMobile"
    :class="{ unclickable: !canViewUserDetails }"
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

const userStore = useUserStore();
const layoutStore = useLayoutStore();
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
const filteredUsers = computed<UserWithAccountStatus[]>(() =>
  matchingSearchItems(searchableUsers.value, search.value),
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

.teams {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}
</style>
