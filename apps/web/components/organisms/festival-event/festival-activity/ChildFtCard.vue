<template>
  <v-card>
    <v-card-title class="d-flex align-center ga-2">
      <span>FT associées</span>
      <v-btn
        icon="mdi-calendar-blank"
        aria-label="Ouvrir le planning"
        title="Ouvrir le planning"
        color="secondary"
        rounded="pill"
        density="comfortable"
        @click="openCalendar"
      />
    </v-card-title>
    <v-card-text>
      <v-data-table
        :headers="headers"
        :items="selectedActivity.tasks"
        :items-per-page="-1"
        hide-default-footer
        no-data-text="Aucune FT associée"
        :hover="selectedActivity.tasks.length > 0"
        :mobile="isMobile"
        @click:row="openTaskFromDataTable"
        @auxclick:row="openTaskInNewTabFromDataTable"
      >
        <template #item.id="{ item }">
          <v-chip size="small">{{ item.id }}</v-chip>
        </template>
        <template #item.status="{ item }">
          <v-chip-group id="status">
            <v-chip :class="item.status.toLowerCase()" size="small">
              {{ getStatusLabel(item) }}
            </v-chip>
          </v-chip-group>
        </template>
      </v-data-table>
    </v-card-text>
  </v-card>
</template>

<script lang="ts" setup>
import type {
  FestivalActivity,
  FestivalTaskChild,
} from "@overbookd/festival-event";
import {
  BROUILLON,
  statusLabels,
  type StatusLabel,
} from "@overbookd/festival-event-constants";
import { CALENDAR_SECTIONS } from "~/utils/festival-event/festival-event.constant";
import {
  openTaskFromDataTable,
  openTaskInNewTabFromDataTable,
} from "~/utils/festival-event/open-page";
import type { TableHeaders } from "~/utils/vuetify/component-props";

const faStore = useFestivalActivityStore();
const layoutStore = useLayoutStore();

const emit = defineEmits(["open:calendar"]);
const openCalendar = () =>
  emit("open:calendar", [
    CALENDAR_SECTIONS.ACTIVITY,
    CALENDAR_SECTIONS.INQUIRY,
    CALENDAR_SECTIONS.MOBILIZATION,
  ]);

const headers: TableHeaders = [
  { title: "Numéro", value: "id", sortable: true },
  { title: "Nom", value: "name", sortable: true },
  { title: "Statut", value: "status", sortable: true },
];
const isMobile = computed<boolean>(() => layoutStore.isMobile);

const selectedActivity = computed<FestivalActivity>(
  () => faStore.selectedActivity,
);

const getStatusLabel = ({ status }: FestivalTaskChild): StatusLabel => {
  return statusLabels.get(status) ?? BROUILLON;
};
</script>
