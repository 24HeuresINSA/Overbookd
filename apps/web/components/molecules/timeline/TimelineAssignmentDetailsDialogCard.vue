<template>
  <DialogCard without-actions @close="close">
    <template #title>
      [{{ task.id }}] {{ task.name }}
      <v-btn
        icon="mdi-open-in-new"
        aria-label="Ouvrir la FT dans un nouvel onglet"
        title="Ouvrir la FT dans un nouvel onglet"
        variant="flat"
        density="comfortable"
        @click="openTaskInNewTab"
      />
    </template>

    <template #content>
      <div class="assignment-metadata">
        <v-chip
          color="primary"
          variant="elevated"
          class="assignment-metadata__chip"
        >
          <v-icon icon="mdi-map-marker" />
          {{ task.appointment }}
        </v-chip>
        <v-chip
          color="primary"
          variant="elevated"
          class="assignment-metadata__chip"
        >
          <v-icon icon="mdi-clock" />
          {{ timetable }}
        </v-chip>
      </div>

      <v-data-table
        :headers="headers"
        :items="assignment.assignees"
        :items-per-page="-1"
        no-data-text="Aucun bénévole affecté sur ce créneau"
        :mobile="isMobile"
        disable-pagination
        hide-default-footer
      >
        <template #item.firstName="{ item }">
          {{ buildUserName(item) }}
        </template>

        <template #item.teams="{ item }">
          <TeamChip
            v-for="team in item.teams"
            :key="team"
            :team="team"
            class="assignees__assignee-team"
          />
        </template>

        <template #item.as="{ item }">
          <TeamChip
            v-if="item?.as"
            :team="item.as"
            size="medium"
            with-name
            show-hidden
          />
          <v-chip v-else> Requis </v-chip>
        </template>

        <template #item.phoneNumber="{ item }">
          <div class="assignee-phone">
            <v-btn
              icon="mdi-phone"
              aria-label="Appeler"
              title="Appeler"
              :href="formatPhoneLink(item.phoneNumber)"
              variant="text"
              density="compact"
            />
            <h3>{{ formatPhoneNumber(item.phoneNumber) }}</h3>
          </div>
        </template>
      </v-data-table>
    </template>
  </DialogCard>
</template>

<script lang="ts" setup>
import type { TimelineAssignment, TimelineTask } from "@overbookd/http";
import { formatPhoneLink, formatPhoneNumber } from "@overbookd/registration";
import { formatDateToHumanReadable } from "@overbookd/time";
import { buildUserName } from "@overbookd/user";
import { FT_URL } from "@overbookd/web-page";
import { openPageWithIdInNewTab } from "~/utils/navigation/router.utils";
import type { TableHeaders } from "~/utils/vuetify/component-props";

const layoutStore = useLayoutStore();

const headers: TableHeaders = [
  { title: "Bénévole", value: "firstName", sortable: true },
  { title: "Equipes", value: "teams" },
  { title: "Affecté en tant que", value: "as" },
  { title: "Téléphone", value: "phoneNumber" },
];
const isMobile = computed<boolean>(() => layoutStore.isMobile);

const { task, assignment } = defineProps({
  task: {
    type: Object as PropType<TimelineTask>,
    required: true,
  },
  assignment: {
    type: Object as PropType<TimelineAssignment>,
    required: true,
  },
});

const timetable = computed<string>(() => {
  const start = formatDateToHumanReadable(assignment.start);
  const end = formatDateToHumanReadable(assignment.end);
  return `${start} - ${end}`;
});

const emit = defineEmits(["close"]);
const close = () => emit("close");

const openTaskInNewTab = () => {
  openPageWithIdInNewTab(FT_URL, task.id);
};
</script>

<style lang="scss" scoped>
.assignment-metadata {
  display: flex;
  gap: 15px;
  justify-content: center;
  &__chip {
    .v-icon {
      margin-right: 5px;
    }
  }
}

.assignees {
  &__assignee-team {
    margin-left: 4px;
  }
}

.assignee-phone {
  display: flex;
  align-items: center;
  gap: 5px;
}
</style>
