<template>
  <v-card>
    <v-data-table
      :headers="headers"
      :items="displayedVolunteers"
      :loading
      loading-text="Chargement des bénévoles..."
      no-data-text="Aucun bénévole trouvé"
      :mobile="isMobile"
      density="compact"
      multi-sort
      hover
      @click:row="propagateClickedVolunteer"
    >
      <template #item.volunteer="{ item }">
        {{ buildUserNameWithNickname(item) }}
      </template>

      <template
        v-for="category in displayableCategories"
        #[`item.${category}`]="{ item }"
        :key="category"
      >
        {{ taskCategoryEmojis[category] }}
        {{ retrieveStat(item.stats, category) }}
      </template>

      <template #item.total="{ item }">
        {{ retrieveTotalDuration(item.stats).toString() }}
      </template>

      <template #item.withFriends="{ item }">
        {{ Duration.ms(item.withFriendsAssignmentDuration) }}
        ({{ computeWithFriendsPercentage(item) }}%)
      </template>

      <template
        #item.friendCount="{
          item: {
            friendCount: { volunteerCount, candidateCount },
          },
        }"
      >
        <div v-if="!volunteerCount && !candidateCount">0</div>
        <div v-if="volunteerCount">
          {{ volunteerCount }} {{ pluralize("bénévole", volunteerCount) }}
        </div>
        <div v-if="candidateCount">
          {{ candidateCount }}
          {{ pluralize("candidat·e", candidateCount, "·s") }}
        </div>
      </template>

      <template #item.actions="{ item }">
        <v-btn
          icon="mdi-human-greeting"
          aria-label="Ouvrir en affect orga-tâche"
          title="Ouvrir en affect orga-tâche"
          size="small"
          variant="flat"
          @click.stop="openAssignmentPageInNewTab(item.id)"
        />
      </template>
    </v-data-table>
  </v-card>
</template>

<script lang="ts" setup>
import {
  BAR,
  COLLAGE,
  FUN,
  MANUTENTION,
  RELOU,
  STATIQUE,
} from "@overbookd/festival-event-constants";
import type {
  AssignmentStat,
  VolunteerWithAssignmentStats,
} from "@overbookd/http";
import { Duration } from "@overbookd/time";
import {
  buildUserNameWithNickname,
  type UserPersonalData,
} from "@overbookd/user";
import { ASSIGNMENT_ORGA_TASK_URL } from "@overbookd/web-page";
import {
  AUCUNE,
  displayableCategories,
  taskCategoryEmojis,
  type DisplayableCategory,
} from "~/utils/assignment/task-category";
import {
  compareVolunteersOnFriendCount,
  compareVolunteersOnNames,
  compareVolunteersOnTaskCategoryAssignmentDuration,
  compareVolunteersOnTotalAssignmentDuration,
  compareVolunteersOnWithFriendsAssignmentDuration,
  sumAssignmentDuration,
} from "~/utils/sort/sort-stats.utils";
import type { TableHeaders } from "~/utils/vuetify/component-props";

const { volunteers } = defineProps({
  volunteers: {
    type: Array as PropType<UserPersonalData[]>,
    required: true,
  },
  loading: {
    type: Boolean,
    default: false,
  },
});

const headers: TableHeaders = [
  {
    title: "Bénévole",
    value: "volunteer",
    sortable: true,
    sortRaw: compareVolunteersOnNames,
  },
  { title: "Charisme", value: "charisma", sortable: true },
  {
    title: "Créneaux statiques",
    value: STATIQUE,
    sortable: true,
    sortRaw: compareVolunteersOnTaskCategoryAssignmentDuration(STATIQUE),
  },
  {
    title: "Créneaux bar",
    value: BAR,
    sortable: true,
    sortRaw: compareVolunteersOnTaskCategoryAssignmentDuration(BAR),
  },
  {
    title: "Créneaux manutention",
    value: MANUTENTION,
    sortable: true,
    sortRaw: compareVolunteersOnTaskCategoryAssignmentDuration(MANUTENTION),
  },
  {
    title: "Créneaux fun",
    value: FUN,
    sortable: true,
    sortRaw: compareVolunteersOnTaskCategoryAssignmentDuration(FUN),
  },
  {
    title: "Créneaux relous",
    value: RELOU,
    sortable: true,
    sortRaw: compareVolunteersOnTaskCategoryAssignmentDuration(RELOU),
  },
  {
    title: "Créneaux collage",
    value: COLLAGE,
    sortable: true,
    sortRaw: compareVolunteersOnTaskCategoryAssignmentDuration(COLLAGE),
  },
  {
    title: "Créneaux indéterminés",
    value: AUCUNE,
    sortable: true,
    sortRaw: compareVolunteersOnTaskCategoryAssignmentDuration(AUCUNE),
  },
  {
    title: "Total",
    value: "total",
    sortable: true,
    sortRaw: compareVolunteersOnTotalAssignmentDuration,
  },
  {
    title: "Créneaux avec des ami·e·s",
    value: "withFriends",
    sortable: true,
    sortRaw: compareVolunteersOnWithFriendsAssignmentDuration,
  },
  {
    title: "Nombre d'ami·e·s",
    value: "friendCount",
    sortable: true,
    sortRaw: compareVolunteersOnFriendCount,
  },
  { title: "Actions", value: "actions" },
];

const userStore = useUserStore();
const layoutStore = useLayoutStore();

const isMobile = computed<boolean>(() => layoutStore.isMobile);

const emit = defineEmits(["click:volunteer"]);
const propagateClickedVolunteer = (
  _: MouseEvent,
  { item: { id } }: { item: VolunteerWithAssignmentStats },
) =>
  emit(
    "click:volunteer",
    volunteers.find((volunteer) => volunteer.id === id),
  );

const displayedVolunteers = computed<VolunteerWithAssignmentStats[]>(() => {
  const displayedVolunteersIds = new Set<number>(
    volunteers.map(({ id }) => id),
  );
  return userStore.volunteersWithAssignmentStats.filter(({ id }) =>
    displayedVolunteersIds.has(id),
  );
});

const retrieveStat = (
  stats: AssignmentStat[],
  displayableCategory: DisplayableCategory,
) => {
  const categoryStat = stats.find(
    ({ category }) => (category ?? AUCUNE) === displayableCategory,
  );
  return Duration.ms(categoryStat?.duration ?? 0).toString();
};

const retrieveTotalDuration = (stats: AssignmentStat[]) =>
  sumAssignmentDuration(stats);

const computeWithFriendsPercentage = ({
  stats,
  withFriendsAssignmentDuration,
}: VolunteerWithAssignmentStats): number => {
  const total = sumAssignmentDuration(stats).inMilliseconds;
  if (total === 0) return 0;
  return Math.round((withFriendsAssignmentDuration / total) * 100);
};

const openAssignmentPageInNewTab = (id: number) => {
  window.open(`${ASSIGNMENT_ORGA_TASK_URL}?volunteer=${id}`);
};
</script>
