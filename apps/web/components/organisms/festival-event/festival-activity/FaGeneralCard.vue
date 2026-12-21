<template>
  <div>
    <v-card>
      <v-card-title>Général</v-card-title>

      <v-card-subtitle>
        Si tu as des questions, n'hésite pas à contacter
        <a :href="`mailto:${contact}`"> {{ contact }} </a>.
        <br />
        Tu peux aussi t'aider en allant voir les FA de l'année dernière sur
        <a :href="CTMA_URL">cetaitmieuxavant</a>.
      </v-card-subtitle>

      <v-card-text class="d-flex flex-column ga-3">
        <v-text-field v-model="name" label="Nom de l'activité" hide-details />

        <div>
          <h3 class="mb-2">Description de l'activité</h3>
          <RichEditor
            :model-value="description ?? ''"
            hide-details
            @update:model-value="updateDescription"
          />
        </div>

        <v-switch
          :model-value="general.toPublish"
          label="Publier sur le site / plaquette"
          :false-value="false"
          color="primary"
          class="my-n2"
          hide-details
          @update:model-value="updateToPublishOrAskPublic"
        />

        <v-combobox
          v-show="general.toPublish"
          :model-value="general.categories"
          label="Catégories de l'activité"
          :items="activityCategories"
          chips
          multiple
          clearable
          hide-details
          @update:model-value="updateCategories"
        />

        <v-text-field
          v-show="general.toPublish"
          v-model="photoLink"
          label="Lien de la photo de l'activité sur le drive"
          class="mt-1"
          hide-details
        />

        <v-switch
          v-show="general.toPublish"
          :model-value="general.isFlagship"
          label="Activité phare qui sera mise en avant sur les réseaux sociaux"
          :false-value="false"
          color="primary"
          class="my-n2"
          hide-details
          @update:model-value="updateIsFlagship"
        />

        <div class="time-windows-title">
          <h3>Créneaux de l'activité</h3>
          <v-btn
            icon="mdi-calendar-blank"
            aria-label="Ouvrir le planning"
            title="Ouvrir le planning"
            color="secondary"
            rounded="pill"
            density="comfortable"
            @click="openCalendar"
          />
        </div>
        <FaTimeWindowTable
          :time-windows="general.timeWindows"
          @add="addTimeWindow"
          @update="updateTimeWindow"
          @remove="removeTimeWindow"
        />
      </v-card-text>
    </v-card>

    <v-dialog v-model="isAskPublicDialogOpen" max-width="600">
      <AskPublicActivityDialogCard @close="closeAskPublicDialog" />
    </v-dialog>
  </div>
</template>

<script lang="ts" setup>
import {
  type FestivalActivity,
  type TimeWindow,
  isDraft,
} from "@overbookd/festival-event";
import type { IProvidePeriod } from "@overbookd/time";
import { useDebounceFn } from "@vueuse/core";
import { useDebouncedModel } from "~/composable/useDebouncedModel";
import { activityCategories } from "~/utils/festival-event/festival-activity/festival-activity.model";
import { CALENDAR_SECTIONS } from "~/utils/festival-event/festival-event.constant";
import { COMMUNICATION_EMAIL, HUMAINS_EMAIL } from "~/utils/mail/mail.constant";
import { CTMA_URL } from "~/utils/navigation/url.constant";

const faStore = useFestivalActivityStore();

const isAskPublicDialogOpen = ref<boolean>(false);
const openAskPublicDialog = () => (isAskPublicDialogOpen.value = true);
const closeAskPublicDialog = () => (isAskPublicDialogOpen.value = false);

const selectedActivity = computed<FestivalActivity>(
  () => faStore.selectedActivity,
);
const general = computed<FestivalActivity["general"]>(
  () => selectedActivity.value.general,
);
const isPublic = computed<boolean>(() => general.value.toPublish === true);
const contact = computed<string>(() =>
  isPublic.value ? COMMUNICATION_EMAIL : HUMAINS_EMAIL,
);

const emit = defineEmits(["open:calendar"]);
const openCalendar = () => emit("open:calendar", [CALENDAR_SECTIONS.ACTIVITY]);

const name = useDebouncedModel<string>(
  () => general.value.name,
  (name) => faStore.updateGeneral({ name }),
);

const description = ref<string>(general.value.description ?? "");
const updateDescription = useDebounceFn((description?: string) => {
  faStore.updateGeneral({ description: description || null });
}, 800);

const photoLink = useDebouncedModel<string | null>(
  () => general.value.photoLink,
  (photoLink) => faStore.updateGeneral({ photoLink: photoLink || null }),
);
const updateCategories = (categories: string[]) => {
  return faStore.updateGeneral({ categories });
};

const updateIsFlagship = (isFlagship: boolean | null) => {
  return faStore.updateGeneral({ isFlagship: isFlagship || false });
};
const updateToPublishOrAskPublic = (canBeNull: boolean | null) => {
  const toPublish = canBeNull === true;
  if (toPublish === true && !isDraft(selectedActivity.value)) {
    return openAskPublicDialog();
  }
  faStore.updateGeneral({ toPublish });
};

const addTimeWindow = (period: IProvidePeriod) => {
  faStore.addGeneralTimeWindow(period);
};
const updateTimeWindow = (timeWindow: TimeWindow) => {
  faStore.updateGeneralTimeWindow(timeWindow);
};
const removeTimeWindow = (timeWindow: TimeWindow) => {
  faStore.removeGeneralTimeWindow(timeWindow.id);
};

const selectedActitivtyId = computed<number>(() => selectedActivity.value.id);
watch(selectedActitivtyId, (newId, oldId) => {
  if (newId !== oldId) {
    description.value = selectedActivity.value.general.description ?? "";
  }
});
</script>

<style scoped>
.time-windows-title {
  display: flex;
  gap: 10px;
  align-items: center;
  margin-top: 10px;
}
</style>
