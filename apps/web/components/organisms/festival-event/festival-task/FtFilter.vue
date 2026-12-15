<template>
  <FestivalEventFilterCard
    v-model:search="filters.search"
    v-model:team="filters.team"
    v-model:writer="filters.writer"
    v-model:status="filters.status"
    identifier="FT"
  >
    <template #additional-filters>
      <SearchUser
        v-if="isHumainMember"
        v-model="filters.reviewer"
        :list="assignableReviewers"
        label="Relecteur·rice"
        clearable
        hide-details
        @update:model-value="updateReviewerParam"
      />
      <div class="review-filters desktop-only">
        <div v-for="reviewer of reviewerTeams" :key="reviewer.code">
          <v-btn-toggle
            v-model="filters[reviewer.code]"
            color="primary"
            class="review-filter"
            group
            @update:model-value="updateReviewParams(reviewer.code, $event)"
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
      </div>
    </template>
  </FestivalEventFilterCard>
</template>

<script lang="ts" setup>
import type { ReviewStatus, Reviewer } from "@overbookd/festival-event";
import type { Team } from "@overbookd/team";
import type { User } from "@overbookd/user";
import {
  TaskFilterBuilder,
  type TaskFilters,
} from "~/utils/festival-event/festival-task/festival-task.filter";
import { reviewStatusLabel } from "~/utils/festival-event/festival-event.utils";
import { updateQueryParams } from "~/utils/http/url-params.utils";
import { REVIEWER_QUERY_PARAM } from "~/utils/festival-event/festival-event.constant";
import { HUMAIN, LOG_ELEC, LOG_MATOS } from "@overbookd/team-code";

const route = useRoute();
const myStore = useMyStore();
const teamStore = useTeamStore();
const userStore = useUserStore();

const filters = defineModel<TaskFilters>({ required: true });
const updateFilters = () => {
  filters.value = TaskFilterBuilder.getFromRouteQuery(route.query);
};
onMounted(async () => {
  await Promise.all([
    userStore.fetchVolunteers(),
    userStore.taskWriters.length === 0
      ? userStore.fetchTaskWriters()
      : undefined,
  ]);
  updateFilters();
});
watch(() => route.query, updateFilters);

const reviewers: Reviewer<"FT">[] = [HUMAIN, LOG_MATOS, LOG_ELEC];
type ReviewerTeam = Team & { code: Reviewer<"FT"> };
const reviewerTeams = computed<ReviewerTeam[]>(() => {
  return reviewers
    .map((reviewer) => teamStore.getTeamByCode(reviewer))
    .filter((team): team is ReviewerTeam => team !== undefined);
});
const reviewStatusLabels = [...reviewStatusLabel.entries()];

const isHumainMember = computed<boolean>(() => myStore.isMemberOf(HUMAIN));
const assignableReviewers = computed<User[]>(() =>
  userStore.volunteers.filter(({ teams }) => teams.includes(HUMAIN)),
);

const updateReviewParams = (
  reviewer: Reviewer<"FT">,
  review?: ReviewStatus<"FT">,
) => {
  updateQueryParams(reviewer, review);
};

const updateReviewerParam = (reviewer?: User) => {
  updateQueryParams(REVIEWER_QUERY_PARAM, reviewer?.id);
};
</script>

<style lang="scss" scoped>
.review-filters {
  margin-top: 10px;
}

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
</style>
