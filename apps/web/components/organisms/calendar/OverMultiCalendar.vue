<template>
  <OverCalendar
    v-model="dayModel"
    :mode="DAY_MODE"
    class="multi-calendar"
    :can-use-calendar-shortcuts
    display-day-in-manager
  >
    <template #additional-actions>
      <slot name="additional-actions" />
      <Pagination
        v-if="!hidePagination"
        v-model:page="page"
        v-model:items-per-page="itemsPerPage"
        class="multi-calendar__pagination"
        :items-per-page-options="paginationOptions"
        :items-length="volunteers.length"
        hide-navigation
      />
    </template>
    <template #header>
      <div
        ref="headerScrollRef"
        class="multi-calendar__scroll"
        @scroll="syncScroll(HEADER)"
      >
        <div class="multi-calendar__volunteers">
          <div v-if="fitsInOnePage" class="multi-calendar__volunteers__arrow" />
          <v-icon
            v-else
            class="multi-calendar__volunteers__arrow"
            icon="mdi-chevron-left"
            aria-label="Page précédente"
            title="Page précédente"
            size="large"
            :disabled="isFirstPage"
            @click="previousPage"
          />
          <slot
            v-for="volunteer in displayedVolunteers"
            :key="volunteer.id"
            name="volunteer-header"
            :volunteer="volunteer"
          />
          <div
            v-if="fitsInOnePage"
            class="multi-calendar__volunteers__arrow with-border"
          />
          <v-icon
            v-else
            class="multi-calendar__volunteers__arrow with-border"
            icon="mdi-chevron-right"
            aria-label="Page suivante"
            title="Page suivante"
            size="large"
            :disabled="isLastPage"
            @click="nextPage"
          />
        </div>
      </div>
    </template>

    <template #content>
      <div
        ref="contentScrollRef"
        class="multi-calendar__scroll multi-calendar__scroll--hidden-bar"
        @scroll="syncScroll(CONTENT)"
      >
        <div class="multi-calendar__volunteers">
          <div class="multi-calendar__padding" />
          <DailyCalendarContent
            v-for="volunteer in displayedVolunteers"
            :key="volunteer.id"
            :day
            :events="withEventToAdd(volunteer.events)"
            :availabilities="volunteer.availabilities"
            :clickable-events
            class="multi-calendar__volunteer"
            @click:event="(event) => propagateEventClick(event, volunteer.id)"
            @click-right:event="
              (event) => propagateEventRightClick(event, volunteer.id)
            "
            @click:period="(event) => propagatePeriodClick(event, volunteer.id)"
          />
          <div class="multi-calendar__padding with-border" />
        </div>
      </div>
    </template>
  </OverCalendar>
</template>

<script lang="ts" setup generic="T extends VolunteerForCalendar">
import { OverDate, type Period } from "@overbookd/time";
import { DayPresenter } from "~/utils/calendar/day.presenter";
import type { VolunteerForCalendar } from "~/utils/calendar/volunteer";
import type { CalendarEvent } from "~/utils/calendar/event";
import { DAY_MODE } from "~/utils/calendar/calendar-mode";
import {
  CalendarEventOrganizer,
  type DisplayableCalendarEvent,
} from "~/utils/calendar/calendar.organizer";

const dayModel = defineModel<Date>({
  default: () => OverDate.now().date,
});
const day = computed<DayPresenter>({
  get: () => new DayPresenter(OverDate.fromLocal(dayModel.value)),
  set: (value) => (dayModel.value = value.date.date),
});

const page = defineModel<number>("page", { default: 0 });
const itemsPerPage = defineModel<number>("itemsPerPage", {
  default: 10,
});

const { volunteers, eventToAdd } = defineProps({
  volunteers: {
    type: Array as PropType<T[]>,
    default: () => [],
  },
  eventToAdd: {
    type: Object as PropType<CalendarEvent | undefined>,
    default: () => undefined,
  },
  hidePagination: {
    type: Boolean,
    default: false,
  },
  clickableEvents: {
    type: Boolean,
    default: false,
  },
  canUseCalendarShortcuts: {
    type: Boolean,
    default: true,
  },
});

const paginationOptions = [
  { title: "5", value: 5 },
  { title: "10", value: 10 },
  { title: "20", value: 20 },
  { title: "Tous", value: -1 },
];

const displayAllVolunteers = computed<boolean>(() => itemsPerPage.value === -1);
const fitsInOnePage = computed<boolean>(
  () => displayAllVolunteers.value || volunteers.length <= itemsPerPage.value,
);

const volunteersStartIndex = computed<number>(() =>
  displayAllVolunteers.value ? 0 : page.value * itemsPerPage.value,
);
const volunteersEndIndex = computed<number>(() =>
  displayAllVolunteers.value
    ? volunteers.length
    : Math.min(
        volunteersStartIndex.value + itemsPerPage.value,
        volunteers.length,
      ),
);
const displayedVolunteers = computed<T[]>(() =>
  volunteers.slice(volunteersStartIndex.value, volunteersEndIndex.value),
);

const isFirstPage = computed<boolean>(() => page.value <= 0);
const lastPage = computed<number>(() =>
  displayAllVolunteers.value
    ? 0
    : Math.ceil(volunteers.length / itemsPerPage.value) - 1,
);
const isLastPage = computed<boolean>(() => page.value >= lastPage.value);

const previousPage = () => {
  if (isFirstPage.value) return;
  page.value -= 1;
};
const nextPage = () => {
  if (isLastPage.value) return;
  page.value += 1;
};

const withEventToAdd = (
  assignments: CalendarEvent[],
): DisplayableCalendarEvent[] => {
  const assignmentsWithMaybeEvent = eventToAdd
    ? [...assignments, eventToAdd]
    : assignments;

  const calendarEventOrganizer = new CalendarEventOrganizer(
    assignmentsWithMaybeEvent,
  );
  return calendarEventOrganizer.displayableEvents;
};

const headerScrollRef = ref<HTMLElement | null>(null);
const contentScrollRef = ref<HTMLElement | null>(null);
const isSyncingScroll = ref<boolean>(false);

const HEADER = "header";
const CONTENT = "content";

const syncScroll = (source: typeof HEADER | typeof CONTENT) => {
  if (isSyncingScroll.value) return;
  isSyncingScroll.value = true;

  const sourceEl =
    source === HEADER ? headerScrollRef.value : contentScrollRef.value;
  const targetEl =
    source === HEADER ? contentScrollRef.value : headerScrollRef.value;

  if (sourceEl && targetEl) targetEl.scrollLeft = sourceEl.scrollLeft;

  requestAnimationFrame(() => {
    isSyncingScroll.value = false;
  });
};

const emit = defineEmits(["click:event", "click:period", "click-right:event"]);
const propagateEventClick = (event: CalendarEvent, volunteerId: number) => {
  emit("click:event", event, volunteerId);
};
const propagateEventRightClick = (
  event: CalendarEvent,
  volunteerId: number,
) => {
  emit("click-right:event", event, volunteerId);
};
const propagatePeriodClick = (period: Period, volunteerId: number) => {
  emit("click:period", period, volunteerId);
};
</script>

<style lang="scss" scoped>
@use "~/assets/calendar.scss" as *;

.multi-calendar {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
}

.multi-calendar__pagination {
  margin-left: auto;
  margin-right: 16px;
}

.multi-calendar__scroll {
  display: flex;
  justify-content: center;
  overflow-x: auto;

  &--hidden-bar {
    scrollbar-width: none;
    &::-webkit-scrollbar {
      display: none;
    }
  }
}

.multi-calendar__volunteers {
  display: flex;
  flex-wrap: nowrap;
  width: 100%;

  &__arrow {
    align-self: center;
    font-size: 3rem;
    min-width: 3.5rem;
    width: 100%;
    height: 100%;
  }
}

.multi-calendar__padding {
  min-width: 3.5rem;
  width: 100%;
}

.multi-calendar__volunteer {
  flex: 0 0 150px;
  width: 150px;
  box-sizing: border-box;
  border-left: 1px solid rgba(var(--v-theme-on-surface), 0.2);

  &:first-child {
    border-left: none;
  }
}

.with-border {
  box-sizing: border-box;
  border-left: 1px solid rgba(var(--v-theme-on-surface), 0.2);
}
</style>
