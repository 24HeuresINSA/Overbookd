<template>
  <div
    v-touch="{
      start: startSwipe,
      move: trackSwipe,
      end: endSwipe,
      left: () => canSwipe && moveToNextWeekOrDay(),
      right: () => canSwipe && moveToPreviousWeekOrDay(),
    }"
    class="calendar-with-manager"
    @touchcancel="canSwipe = false"
  >
    <slot name="manager">
      <CalendarManager
        v-model="day"
        :day-mode="isDayMode"
        :display-day="displayDayInManager"
        :can-use-calendar-shortcuts="canUseCalendarShortcuts"
        @previous="moveToPreviousWeekOrDay"
        @next="moveToNextWeekOrDay"
      >
        <template #additional-actions>
          <slot name="additional-actions" />
        </template>
      </CalendarManager>
    </slot>
    <div
      ref="calendar"
      class="calendar"
      :class="{ 'daily-calendar': isDayMode }"
    >
      <div class="empty-case sticky-header" :class="{ overlay: isInOverlay }" />
      <header
        class="calendar-header sticky-header"
        :class="{ overlay: isInOverlay }"
      >
        <slot name="header">
          <DailyCalendarHeader
            v-if="isDayMode"
            :day="day"
            display-arrows
            @previous="moveToPreviousWeekOrDay"
            @next="moveToNextWeekOrDay"
          />
          <WeeklyCalendarHeader v-else :day="day" />
        </slot>
      </header>

      <div class="calendar-time">
        <div
          v-for="hour in HOURS_IN_DAY"
          :key="hour"
          class="calendar-time__hour"
        >
          <p class="hour-indicator">{{ formatDateNumberValue(hour) }}:00</p>
        </div>
      </div>

      <div class="calendar-content-rows">
        <div
          v-for="hour in HOURS_IN_DAY"
          :key="hour"
          class="calendar-content-rows__hour-separator"
          :class="getShiftDelimiterClass(hour)"
        />
      </div>

      <div class="calendar-content">
        <slot name="content">
          <DailyCalendarContent
            v-if="isDayMode"
            :events="displayableEvents"
            :day="day"
            :clickable-events="clickableEvents"
            :availabilities="availabilities"
            @click:event="propagateEventClick"
            @click-right:event="propagateEventRightClick"
            @click:period="propagatePeriodClick"
          />
          <WeeklyCalendarContent
            v-else
            :events="displayableEvents"
            :day="day"
            :clickable-events="clickableEvents"
            :availabilities="availabilities"
            @click:event="propagateEventClick"
            @click-right:event="propagateEventRightClick"
            @click:period="propagatePeriodClick"
          />
        </slot>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import {
  Duration,
  formatDateNumberValue,
  HOURS_IN_DAY,
  OverDate,
  Period,
  type IProvidePeriod,
} from "@overbookd/time";
import { DAY_MODE, type CalendarMode } from "~/utils/calendar/calendar-mode";
import type { CalendarEvent } from "~/utils/calendar/event";
import { SHIFT_HOURS } from "@overbookd/volunteer-availability";
import { DayPresenter } from "~/utils/calendar/day.presenter";
import {
  CalendarEventOrganizer,
  type DisplayableCalendarEvent,
} from "~/utils/calendar/calendar.organizer";

const publicHolidayStore = usePublicHolidayStore();
const layoutStore = useLayoutStore();

const { events, mode } = defineProps({
  events: {
    type: Array as PropType<CalendarEvent[]>,
    default: () => [],
  },
  mode: {
    type: String as PropType<CalendarMode | undefined>,
    default: undefined,
  },
  clickableEvents: {
    type: Boolean,
    default: false,
  },
  availabilities: {
    type: Array as PropType<IProvidePeriod[]>,
    default: () => [],
  },
  displayDayInManager: {
    type: Boolean,
    default: false,
  },
  canUseCalendarShortcuts: {
    type: Boolean,
    default: true,
  },
});

const dayModel = defineModel<Date>({
  default: () => OverDate.now().date,
});
const day = computed<DayPresenter>({
  get: () => new DayPresenter(OverDate.fromLocal(dayModel.value)),
  set: (value) => (dayModel.value = value.date.date),
});
const isDayMode = computed<boolean>(() =>
  mode ? mode === DAY_MODE : layoutStore.isMobile,
);

const displayableEvents = computed<DisplayableCalendarEvent[]>(() => {
  const calendarEventOrganizer = new CalendarEventOrganizer(events);
  return calendarEventOrganizer.displayableEvents;
});

const shiftDelimiterMap = new Map<number, string>([
  [SHIFT_HOURS.DAY + 1, "day-start"],
  [SHIFT_HOURS.DAY, "day-end"],
  [SHIFT_HOURS.PARTY + 1, "party-start"],
  [SHIFT_HOURS.PARTY, "party-end"],
  [SHIFT_HOURS.NIGHT + 1, "night-start"],
  [SHIFT_HOURS.NIGHT, "night-end"],
]);
const getShiftDelimiterClass = (hour: number): string => {
  return shiftDelimiterMap.get(hour) || "";
};

const dayGapDuration = computed<Duration>(() =>
  isDayMode.value ? Duration.ONE_DAY : Duration.ONE_WEEK,
);
const moveToPreviousWeekOrDay = () => {
  dayModel.value = day.value.date.minus(dayGapDuration.value).date;
};
const moveToNextWeekOrDay = () => {
  dayModel.value = day.value.date.plus(dayGapDuration.value).date;
};

const canSwipe = ref<boolean>(false);
const isPageZoomed = () => (window.visualViewport?.scale ?? 1) > 1;
const startSwipe = ({ originalEvent }: { originalEvent: TouchEvent }) => {
  // A one-finger move on a zoomed page does not trigger a day change.
  canSwipe.value = originalEvent.touches.length === 1 && !isPageZoomed();
};
const trackSwipe = ({ originalEvent }: { originalEvent: TouchEvent }) => {
  if (originalEvent.touches.length > 1) canSwipe.value = false;
};
const endSwipe = ({ originalEvent }: { originalEvent: TouchEvent }) => {
  // Keep a pinch invalid until a new gesture, even after one finger is lifted.
  if (originalEvent.touches.length > 0) canSwipe.value = false;
};

if (publicHolidayStore.all.length === 0) {
  publicHolidayStore.fetchAll();
}

const emit = defineEmits(["click:event", "click:period", "click-right:event"]);
const propagateEventClick = (event: CalendarEvent) => {
  emit("click:event", event);
};
const propagateEventRightClick = (event: CalendarEvent) => {
  emit("click-right:event", event);
};
const propagatePeriodClick = (period: Period) => {
  emit("click:period", period);
};

const calendar = useTemplateRef("calendar");
const isInOverlay = ref<boolean>(false);
onMounted(() => {
  isInOverlay.value = !!calendar.value?.closest(".v-overlay");
});
</script>

<style lang="scss" scoped>
@use "~/assets/calendar.scss" as *;

$first-column-width: 60px;
$calendar-content-height: $hour-height * 24;

.calendar-with-manager {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.calendar {
  position: relative;
  width: 100%;
  min-width: $calendar-day-min-width * 7 + $first-column-width + 2px;
  display: grid;
  grid-template-columns: $first-column-width 1fr;
  align-items: center;
  background-color: rgb(var(--v-theme-surface));
  border-radius: $calendar-radius;
}
.daily-calendar {
  min-width: $first-column-width + $calendar-day-min-width + 2px;
}

.empty-case {
  grid-row: 1;
  grid-column: 1;
  border-top-left-radius: $calendar-radius;
  border: 1px solid rgb(var(--v-theme-on-surface));
  height: 100%;
}

.calendar-header {
  grid-row: 1;
  grid-column: 2;
  border-top-right-radius: $calendar-radius;
  border-top: 1px solid rgb(var(--v-theme-on-surface));
  border-right: 1px solid rgb(var(--v-theme-on-surface));
  border-bottom: 1px solid rgb(var(--v-theme-on-surface));
  overflow-x: auto;
}

.sticky-header {
  position: sticky;
  top: -15px;
  background-color: rgb(var(--v-theme-surface));
  z-index: 100;

  &.overlay {
    top: -5px;
  }

  @media screen and (max-width: $mobile-max-width) {
    top: -10px;
  }
}

.calendar-time {
  height: 100%;
  width: 60px;
  grid-row: 2;
  grid-column: 1;
  border-bottom-left-radius: $calendar-radius;
  border-right: 1px solid rgb(var(--v-theme-on-surface));
  border-bottom: 1px solid rgb(var(--v-theme-on-surface));
  border-left: 1px solid rgb(var(--v-theme-on-surface));

  &__hour {
    height: $hour-height;
    display: flex;
    justify-content: end;
    align-items: end;
    position: relative;
    &::after {
      content: "";
      position: absolute;
      top: 0;
      right: 0;
      width: 10px;
      height: 1px;
      background-color: rgba(var(--v-theme-on-surface), 0.2);
    }
    &:first-child::after {
      content: none;
    }
    .hour-indicator {
      position: relative;
      font-size: 0.8rem;
      color: rgba(var(--v-theme-on-surface), 0.8);
      margin-right: 15px;
      bottom: -10px;
    }
    &:last-child .hour-indicator {
      display: none;
    }
  }
}

.calendar-content-rows {
  position: relative;
  height: $calendar-content-height;
  grid-row: 2;
  grid-column: 2;
  border-bottom-right-radius: $calendar-radius;

  &__hour-separator {
    height: $hour-height;
    border-top: 1px solid rgba(var(--v-theme-on-surface), 0.2);
    &:first-child {
      border-top: none;
    }
  }

  .day-start {
    border-top: 2px solid rgba(var(--v-theme-secondary), 0.8);
  }
  .night-start {
    border-top: 2px solid rgba(var(--v-theme-primary), 0.8);
  }
  .party-start {
    border-top: 2px solid rgba(var(--v-theme-tertiary), 0.8);
  }
  .day-end {
    border-bottom: 2px solid rgba(var(--v-theme-secondary), 0.8);
  }
  .night-end {
    border-bottom: 2px solid rgba(var(--v-theme-primary), 0.8);
  }
  .party-end {
    border-bottom: 2px solid rgba(var(--v-theme-tertiary), 0.8);
  }
}

.calendar-content {
  height: 100%;
  overflow-x: auto;
  grid-row: 2;
  grid-column: 2;
  z-index: 10;
  border-bottom-right-radius: $calendar-radius;
  border-right: 1px solid rgb(var(--v-theme-on-surface));
  border-bottom: 1px solid rgb(var(--v-theme-on-surface));
}
</style>
