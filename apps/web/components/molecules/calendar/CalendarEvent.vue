<template>
  <v-card
    class="calendar-event"
    :class="{ unclickable: !clickable, 'event-selected': event.selected }"
    :color="event.color || 'primary'"
    :style="presenter.css"
    :data-event-id="event.id"
    :href="clickable ? event.link : undefined"
    :ripple="clickable"
    @click="propagateClick"
    @contextmenu.prevent="propagateRightClick"
  >
    <v-tooltip activator="parent" location="top">
      <CalendarEventContent :name="event.name" :hour="presenter.periodText" />
    </v-tooltip>
    <CalendarEventContent :name="event.name" :hour="presenter.periodText" />
  </v-card>
</template>

<script lang="ts" setup>
import { CalendarEventPresenter } from "~/utils/calendar/calendar.presenter";
import type { DayPresenter } from "~/utils/calendar/day.presenter";
import type { DisplayableCalendarEvent } from "~/utils/calendar/calendar.organizer";

const props = defineProps({
  event: {
    type: Object as PropType<DisplayableCalendarEvent>,
    required: true,
  },
  day: {
    type: Object as PropType<DayPresenter>,
    required: true,
  },
  clickable: {
    type: Boolean,
    default: false,
  },
});

const emit = defineEmits(["click", "click-right"]);
const propagateClick = () => {
  if (props.clickable) emit("click", props.event);
};
const propagateRightClick = () => {
  if (props.clickable) emit("click-right", props.event);
};

const presenter = computed<CalendarEventPresenter>(() => {
  return new CalendarEventPresenter(props.event, props.day);
});
</script>

<style lang="scss" scoped>
.calendar-event {
  position: absolute;
  margin: 0 !important;
  border-radius: 6px !important;
  opacity: 0.8;
  scroll-margin-top: 90px;
  scroll-margin-bottom: 10px;

  &:hover {
    opacity: 1;
  }
}

.event-selected {
  border: 3px solid rgba(var(--v-theme-on-surface));
  opacity: 1;
}
</style>
