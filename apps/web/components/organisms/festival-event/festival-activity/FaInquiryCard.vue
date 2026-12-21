<template>
  <div>
    <v-card>
      <v-card-title>Demande de matos</v-card-title>
      <v-card-subtitle>
        Si tu as des questions, demande aux orgas matos, élec ou barrières !
      </v-card-subtitle>

      <v-card-text class="d-flex flex-column ga-3">
        <div v-show="shouldInitInquiry" class="init-inquiry">
          <p>
            Tu n'as aucune demande de matos et ta FA est en relecture. Pour
            ajouter une demande, tu dois initialiser une demande en ajoutant un
            créneau et un matos.
          </p>
          <v-btn
            v-show="shouldInitInquiry"
            text="Initialiser une demande de matos"
            color="primary"
            class="init-inquiry__btn"
            @click="openInitInquiryDialog"
          />
        </div>
        <div v-show="canClearInquiry" class="init-inquiry">
          <p>
            Tu as déjà des demandes de matos et ta FA est en relecture. Pour
            supprimer <strong>toutes</strong> tes demandes et les crénaux
            associés tu dois les réinitialiser.
          </p>
          <v-btn
            v-show="canClearInquiry"
            text="Réinitialiser les demandes de matos"
            color="deep-orange"
            class="init-inquiry__btn"
            @click="clearInquiry"
          />
        </div>

        <div class="time-windows-title">
          <h3>Créneaux des demandes</h3>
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
          :time-windows="inquiry.timeWindows"
          :disabled="shouldInitInquiry"
          @add="addTimeWindow"
          @update="updateTimeWindow"
          @remove="removeTimeWindow"
        />

        <v-form v-show="!shouldInitInquiry" class="inquiry-form">
          <InquiryFormFields
            v-model:gear="gear"
            v-model:quantity="quantity"
            class="inquiry-form__fields"
            hide-details
          />
          <v-btn
            icon="mdi-plus"
            aria-label="Ajouter la demande de matos"
            title="Ajouter la demande de matos"
            color="primary"
            class="inquiry-form__btn"
            :disabled="cantAddInquiry"
            @click="addInquiry"
          />
        </v-form>

        <div class="inquiry-table">
          <h2 class="inquiry-table__title">Matos</h2>
          <InquiryTable
            :inquiries="inquiry.gears"
            :time-windows="inquiry.timeWindows"
            :owner="LOG_MATOS"
            :hide-drive="shouldHideDrive"
            @link-drive="linkDrive"
            @update="updateInquiry"
            @remove="removeInquiry"
          />
        </div>

        <v-divider thickness="4" />

        <div class="inquiry-table">
          <h2 class="inquiry-table__title">Elec</h2>
          <InquiryTable
            :inquiries="inquiry.electricity"
            :time-windows="inquiry.timeWindows"
            :owner="LOG_ELEC"
            :hide-drive="shouldHideDrive"
            @link-drive="linkDrive"
            @update="updateInquiry"
            @remove="removeInquiry"
          />
        </div>

        <v-divider thickness="4" />

        <div class="inquiry-table">
          <h2 class="inquiry-table__title">Barrières</h2>
          <InquiryTable
            :inquiries="inquiry.barriers"
            :time-windows="inquiry.timeWindows"
            :owner="BARRIERES"
            :hide-drive="shouldHideDrive"
            @link-drive="linkDrive"
            @update="updateInquiry"
            @remove="removeInquiry"
          />
        </div>
      </v-card-text>
    </v-card>

    <v-dialog v-model="isInitInquiryDialogOpen" max-width="600">
      <InitFaInquiryDialogCard @close="closeInitInquiryDialog" />
    </v-dialog>

    <v-dialog v-model="isResetApprovalsDialogOpen" max-width="600">
      <ConfirmationDialogCard
        @close="declineResetApprovals"
        @confirm="confirmResetApprovals"
      >
        <template #title>Réinitialisation des validations</template>
        <template #content>
          Attention ! Modifier les créneaux matos
          <strong>réinitialisera les validations déjà effectuées</strong> par
          {{ approversToResetLabel }}. Es-tu sûr de vouloir continuer ?
        </template>
        <template #confirm-btn-content>
          <v-icon icon="mdi-plus-circle-outline" left />Continuer
        </template>
      </ConfirmationDialogCard>
    </v-dialog>
  </div>
</template>

<script lang="ts" setup>
import {
  type AssignDrive,
  type FestivalActivity,
  findInquiryApproversToResetOnTimeWindowsUpdate,
  getNameFromReviewer,
  type InquiryOwner,
  type InquiryRequest,
  isDraft,
  type TimeWindow,
} from "@overbookd/festival-event";
import type { CatalogGear } from "@overbookd/logistic";
import { BARRIERES, LOG_ELEC, LOG_MATOS } from "@overbookd/team-code";
import type { IProvidePeriod } from "@overbookd/time";
import { CALENDAR_SECTIONS } from "~/utils/festival-event/festival-event.constant";

const faStore = useFestivalActivityStore();

const gear = ref<CatalogGear | undefined>();
const quantity = ref<number>(1);

const selectedActivity = computed<FestivalActivity>(
  () => faStore.selectedActivity,
);
const inquiry = computed<FestivalActivity["inquiry"]>(
  () => selectedActivity.value.inquiry,
);

const allInquiryRequests = computed<InquiryRequest[]>(() => [
  ...inquiry.value.gears,
  ...inquiry.value.electricity,
  ...inquiry.value.barriers,
]);
const hasInquiry = computed<boolean>(() => allInquiryRequests.value.length > 0);
const shouldInitInquiry = computed<boolean>(
  () => !isDraft(selectedActivity.value) && !hasInquiry.value,
);
const isInitInquiryDialogOpen = ref<boolean>(false);
const openInitInquiryDialog = () => (isInitInquiryDialogOpen.value = true);
const closeInitInquiryDialog = () => (isInitInquiryDialogOpen.value = false);

const canClearInquiry = computed<boolean>(() => {
  if (isDraft(selectedActivity.value)) return false;
  return hasInquiry.value;
});
const clearInquiry = () => faStore.clearInquiry();

const cantAddInquiry = computed<boolean>(() => {
  return !gear.value || quantity.value <= 0;
});
const addInquiry = () => {
  if (cantAddInquiry.value) return;
  const inquiry = {
    slug: gear.value?.slug ?? "",
    quantity: quantity.value,
  };
  faStore.addInquiryRequest(inquiry);
  gear.value = undefined;
  quantity.value = 1;
};
const updateInquiry = (inquiry: InquiryRequest, quantity: number) => {
  faStore.updateInquiryRequest(inquiry.slug, quantity);
};
const removeInquiry = (inquiry: InquiryRequest) => {
  faStore.removeInquiryRequest(inquiry.slug);
};

const emit = defineEmits(["open:calendar"]);
const openCalendar = () =>
  emit("open:calendar", [
    CALENDAR_SECTIONS.ACTIVITY,
    CALENDAR_SECTIONS.INQUIRY,
  ]);

const shouldHideDrive = computed<boolean>(() => {
  return isDraft(selectedActivity.value);
});
const linkDrive = (link: AssignDrive) => {
  faStore.linkDrive(link);
};

const approversToReset = computed<InquiryOwner[]>(() =>
  findInquiryApproversToResetOnTimeWindowsUpdate(selectedActivity.value),
);
const approversToResetLabel = computed<string>(() => {
  const names = approversToReset.value.map((team) =>
    getNameFromReviewer<"FA">(team),
  );
  const teams = names.join(", ");
  return names.length > 1 ? `les équipes ${teams}` : `l'équipe ${teams}`;
});

const isResetApprovalsDialogOpen = ref<boolean>(false);
const pendingTimeWindowAction = ref<(() => Promise<void>) | undefined>();

const withResetApprovalsConfirmation = (action: () => Promise<void>) => {
  if (approversToReset.value.length === 0) return action();
  pendingTimeWindowAction.value = action;
  isResetApprovalsDialogOpen.value = true;
};
const declineResetApprovals = () => {
  isResetApprovalsDialogOpen.value = false;
  pendingTimeWindowAction.value = undefined;
};
const confirmResetApprovals = async () => {
  const action = pendingTimeWindowAction.value;
  isResetApprovalsDialogOpen.value = false;
  pendingTimeWindowAction.value = undefined;
  if (action) await action();
};

const addTimeWindow = (period: IProvidePeriod) => {
  withResetApprovalsConfirmation(() => faStore.addInquiryTimeWindow(period));
};
const updateTimeWindow = (timeWindow: TimeWindow) => {
  withResetApprovalsConfirmation(() =>
    faStore.updateInquiryTimeWindow(timeWindow),
  );
};
const removeTimeWindow = (timeWindow: TimeWindow) => {
  withResetApprovalsConfirmation(() =>
    faStore.removeInquiryTimeWindow(timeWindow.id),
  );
};
</script>

<style lang="scss" scoped>
.inquiry-table {
  padding: 5px;
  &__title {
    font-size: 1.1rem;
  }
}

.inquiry-form {
  display: flex;
  align-items: center;
  gap: 1em;
  &__fields {
    width: 100%;
  }
}

.init-inquiry {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 0.5em;
  &__btn {
    max-width: fit-content;
    margin-left: auto;
  }
  @media screen and (max-width: $mobile-max-width) {
    flex-direction: column;
    gap: 0.2em;
    &__btn {
      margin-left: 0;
    }
  }
}

.time-windows-title {
  display: flex;
  gap: 10px;
  align-items: center;
}
</style>
