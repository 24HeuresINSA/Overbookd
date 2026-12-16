<template>
  <FestivalEventFilterCard
    v-model:search="filters.search"
    v-model:team="filters.team"
    v-model:author="filters.author"
    v-model:status="filters.status"
  >
    <template #additional-filters>
      <div
        v-for="reviewer of reviewerTeams"
        :key="reviewer.code"
        class="desktop-only"
      >
        <v-btn-toggle
          v-model="filters[reviewer.code]"
          color="primary"
          class="review-filter"
          group
          @update:model-value="updateReviewerParams(reviewer.code, $event)"
        >
          <v-icon size="small" class="review-filter__icon">
            {{ reviewer.icon }}
          </v-icon>
          <v-btn
            v-for="[status, label] of reviewStatusLabels"
            :key="status"
            :value="status"
            :text="label"
            class="review-filter__btn"
            size="x-small"
          />
        </v-btn-toggle>
      </div>

      <v-switch
        v-if="hasLogElecTeam"
        v-model="filters.needSupply"
        prepend-icon="mdi-flash"
        color="primary"
        label="Besoin en eau/elec"
        class="page-button"
        density="compact"
        hide-details
        @update:model-value="updateNeedSupply"
      />

      <v-btn
        v-if="canViewSecurityDashboard"
        prepend-icon="mdi-security"
        color="secondary"
        text="Récapitulatif Sécurité"
        class="desktop-only page-button"
        @click="openSecurityDashboard"
      />
      <v-btn
        v-if="canViewGearDashboard"
        prepend-icon="mdi-tools"
        color="secondary"
        text="Demandes de matériel"
        class="desktop-only page-button"
        @click="openGearDashboard"
      />
      <v-btn
        v-if="canViewAnimationsToPublish"
        prepend-icon="mdi-web-sync"
        color="secondary"
        text="Animations à publier"
        class="desktop-only page-button"
        @click="openAnimationsToPublish"
      />

      <v-btn
        v-if="canExportForSigna"
        prepend-icon="mdi-sign-direction"
        color="tertiary"
        text="Export Signa"
        :loading="signaExportLoading"
        class="desktop-only page-button"
        @click="exportSignaCsv"
      />
    </template>
  </FestivalEventFilterCard>
</template>

<script lang="ts" setup>
import type { ReviewStatus, Reviewer } from "@overbookd/festival-event";
import {
  ActivityFilterBuilder,
  type ActivityFilters,
} from "~/utils/festival-event/festival-activity/festival-activity.filter";
import { reviewStatusLabel } from "~/utils/festival-event/festival-event.utils";
import { updateQueryParams } from "~/utils/http/url-params.utils";
import type { Team } from "@overbookd/team";
import {
  FA_GEAR_DASHBOARD_URL,
  FA_TO_PUBLISH_URL,
  SECURITY_DASHBOARD_URL,
} from "@overbookd/web-page";
import {
  READ_ANIMATION_TO_PUBLISH,
  VIEW_FA_GEAR_DASHBOARD,
  VIEW_SECURITY_DASHBOARD,
  EXPORT_FOR_SIGNA,
} from "@overbookd/permission";
import {
  BARRIERES,
  COMMUNICATION,
  HUMAIN,
  LOG_ELEC,
  LOG_MATOS,
  SECU,
  SIGNA,
} from "@overbookd/team-code";
import { NEED_SUPPLY_QUERY_PARAM } from "~/utils/festival-event/festival-event.constant";
import { downloadCsv } from "~/utils/file/download.utils";
import { openPage } from "~/utils/navigation/router.utils";

const route = useRoute();
const myStore = useMyStore();
const teamStore = useTeamStore();
const userStore = useUserStore();
const faStore = useFestivalActivityStore();

const filters = defineModel<ActivityFilters>({ required: true });
const updateFilters = () => {
  filters.value = ActivityFilterBuilder.getFromRouteQuery(route.query);
};
onMounted(async () => {
  if (userStore.activityAuthors.length === 0) {
    await userStore.fetchActivityAuthors();
  }
  updateFilters();
});
watch(() => route.query, updateFilters);

const reviewers: Reviewer<"FA">[] = [
  HUMAIN,
  LOG_MATOS,
  SECU,
  BARRIERES,
  SIGNA,
  LOG_ELEC,
  COMMUNICATION,
];
type ReviewerTeam = Team & { code: Reviewer<"FA"> };
const reviewerTeams = computed<ReviewerTeam[]>(() => {
  return reviewers
    .map((reviewer) => teamStore.getTeamByCode(reviewer))
    .filter((team): team is ReviewerTeam => team !== undefined);
});
const reviewStatusLabels = [...reviewStatusLabel.entries()];

const updateReviewerParams = (
  reviewer: Reviewer<"FA">,
  review?: ReviewStatus<"FA">,
) => {
  updateQueryParams(reviewer, review);
};

const canViewSecurityDashboard = computed<boolean>(() => {
  return myStore.can(VIEW_SECURITY_DASHBOARD);
});
const openSecurityDashboard = (event: PointerEvent) => {
  openPage(event, SECURITY_DASHBOARD_URL);
};

const canViewGearDashboard = computed<boolean>(() => {
  return myStore.can(VIEW_FA_GEAR_DASHBOARD);
});
const openGearDashboard = (event: PointerEvent) => {
  openPage(event, FA_GEAR_DASHBOARD_URL);
};

const canViewAnimationsToPublish = computed<boolean>(() => {
  return myStore.can(READ_ANIMATION_TO_PUBLISH);
});
const openAnimationsToPublish = (event: PointerEvent) => {
  openPage(event, FA_TO_PUBLISH_URL);
};

const hasLogElecTeam = computed<boolean>(() => {
  return myStore.isMemberOf(LOG_ELEC);
});
const updateNeedSupply = (needSupply: boolean | null) => {
  updateQueryParams(NEED_SUPPLY_QUERY_PARAM, !!needSupply);
};

const canExportForSigna = computed<boolean>(() => {
  return myStore.can(EXPORT_FOR_SIGNA);
});
const signaExportLoading = ref<boolean>(false);
const exportSignaCsv = async () => {
  signaExportLoading.value = true;
  await faStore.fetchSignaPreviews();
  const csv = faStore.activities.forSigna.csv;
  if (csv) {
    downloadCsv("export-signa", csv);
  }
  signaExportLoading.value = false;
};
</script>

<style lang="scss" scoped>
.review-filter {
  align-items: center;
  gap: 5px;
  height: fit-content !important;

  &__icon {
    margin-top: 5px;
    margin-right: 5px;
  }
  &__btn {
    padding: 8px;
  }
}
.page-button {
  margin-top: 10px;
  width: 100%;
}
</style>
