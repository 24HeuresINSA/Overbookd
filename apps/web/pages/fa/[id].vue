<template>
  <div>
    <div v-show="loading" class="loader">
      <v-progress-circular :size="120" :width="10" indeterminate />
    </div>

    <div v-show="!loading" class="fa activity">
      <FestivalEventSidebar festival-event="FA" class="sidebar" />
      <article class="container">
        <FaGeneralCard id="general" @open:calendar="openCalendar" />
        <FaInChargeCard id="in-charge" />
        <SignaCard id="signa" />
        <SecurityCard id="security" />
        <SupplyCard id="supply" />
        <FaInquiryCard id="inquiry" @open:calendar="openCalendar" />
        <FeedbackCard
          id="feedback"
          :festival-event="selectedActivity"
          @publish="publishFeedback"
        />
        <ChildFtCard id="ft" @open:calendar="openCalendar" />
      </article>
    </div>

    <v-dialog v-model="isCalendarDialogOpen" max-width="1000">
      <FaCalendarDialogCard
        :initial-sections="calendarSections"
        @close="closeCalendar"
      />
    </v-dialog>
  </div>
</template>

<script lang="ts" setup>
import {
  FESTIVAL_ACTIVITY_APPROVED,
  FESTIVAL_ACTIVITY_READY_TO_REVIEW,
  FESTIVAL_ACTIVITY_REJECTED,
} from "@overbookd/domain-events";
import type { FestivalActivity } from "@overbookd/festival-event";
import { FA_URL } from "@overbookd/web-page";
import { useLiveNotification } from "~/composable/useLiveNotification";
import {
  CALENDAR_SECTIONS,
  type CalendarSection,
} from "~/utils/festival-event/festival-event.constant";

const route = useRoute();
const faStore = useFestivalActivityStore();
const { listen } = useLiveNotification();
const teamStore = useTeamStore();

const selectedActivity = computed<FestivalActivity>(
  () => faStore.selectedActivity,
);
const activityIdFromUrl = computed<number>(() => +route.params.id);
const name = computed<string>(() => selectedActivity.value.general.name);
const headTitle = computed<string>(() => {
  const displayedName = name.value ? ` - ${name.value}` : "";
  return `FA ${activityIdFromUrl.value}${displayedName}`;
});

useHead({ title: headTitle.value });
watch(name, () => (document.title = headTitle.value));

const loading = ref<boolean>(true);
onMounted(async () => {
  await faStore.fetchActivity(activityIdFromUrl.value);
  if (selectedActivity.value.id !== activityIdFromUrl.value)
    return navigateTo(FA_URL);

  loading.value = false;

  listen(FESTIVAL_ACTIVITY_READY_TO_REVIEW, ({ data }) => {
    faStore.updateSelectedActivityStatus(data.festivalActivity);
  });

  listen(FESTIVAL_ACTIVITY_REJECTED, ({ data }) => {
    faStore.updateSelectedActivityStatus(data.festivalActivity);
  });
  listen(FESTIVAL_ACTIVITY_APPROVED, ({ data }) => {
    faStore.updateSelectedActivityStatus(data.festivalActivity);
  });
});

if (teamStore.faReviewers.length === 0) teamStore.fetchFaReviewers();

const publishFeedback = (content: string) => {
  faStore.publishFeedback({ content });
};

const isCalendarDialogOpen = ref<boolean>(false);
const calendarSections = ref<CalendarSection[]>([CALENDAR_SECTIONS.ACTIVITY]);
const openCalendar = (sections: CalendarSection[]) => {
  calendarSections.value = sections;
  isCalendarDialogOpen.value = true;
};
const closeCalendar = () => (isCalendarDialogOpen.value = false);
</script>

<style lang="scss" scoped>
$sidebar-margin: calc($card-margin * 2);
$side-nav-width: calc(350px + $sidebar-margin);

.loader {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 60vh;
  opacity: 0.5;
}

.activity {
  display: flex;
  width: 100%;
}

.sidebar {
  position: sticky;
  top: 0;
  width: $side-nav-width;
  height: fit-content;
  max-height: calc(
    100vh - $header-height - 2 * $desktop-content-vertical-padding - 10px
  );
  flex-shrink: 0;
  z-index: 10;
}

.container {
  padding-left: 20px;
  overflow-y: auto;
}

.container > * {
  flex-grow: 1;
}

article {
  display: flex;
  flex-direction: column;
  gap: 15px;
  flex-grow: 1;
}

@media screen and (max-width: $mobile-max-width) {
  .activity {
    flex-direction: column;
    overflow-y: scroll;
    height: auto;
  }

  .sidebar {
    position: relative;
    width: auto;
    margin-bottom: 20px;
  }

  .container {
    width: 100%;
    margin: unset;
    padding: unset;
  }
}
</style>
