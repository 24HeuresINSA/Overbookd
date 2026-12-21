<template>
  <DialogCard without-actions @close="closeCalendar">
    <template #title> Créneaux de l'activité </template>
    <template #content>
      <OverCalendar
        v-model="calendarMarker"
        :events="filteredAllTimeWindowEvents"
      >
        <template #additional-actions>
          <div class="d-flex gc-4 flex-wrap justify-center">
            <v-switch
              v-model="displayActivityEvents"
              color="primary"
              label="Animations"
              class="my-n2"
            />
            <v-switch
              v-model="displayInquiryEvents"
              color="secondary"
              label="Matos"
              class="my-n2"
            />
            <v-switch
              v-model="displayTaskEvents"
              color="tertiary"
              label="Mobilisations"
              class="my-n2"
            />
          </div>
        </template>
      </OverCalendar>
    </template>
  </DialogCard>
</template>

<script lang="ts" setup>
import type { FestivalActivity } from "@overbookd/festival-event";
import { READY_TO_ASSIGN } from "@overbookd/festival-event-constants";
import { getColorByStatus } from "~/domain/common/status-color";
import {
  createCalendarEvent,
  findEarliestEvent,
  type CalendarEvent,
} from "~/utils/calendar/event";
import {
  CALENDAR_SECTIONS,
  type CalendarSection,
} from "~/utils/festival-event/festival-event.constant";

const { initialSections } = defineProps({
  initialSections: {
    type: Array as PropType<CalendarSection[]>,
    required: true,
  },
});

const configurationStore = useConfigurationStore();
const faStore = useFestivalActivityStore();

const selectedActivity = computed<FestivalActivity>(
  () => faStore.selectedActivity,
);

const calendarMarker = ref<Date>(configurationStore.eventStartDate);
const displayActivityEvents = ref<boolean>(
  initialSections.includes(CALENDAR_SECTIONS.ACTIVITY),
);
const displayInquiryEvents = ref<boolean>(
  initialSections.includes(CALENDAR_SECTIONS.INQUIRY),
);
const displayTaskEvents = ref<boolean>(
  initialSections.includes(CALENDAR_SECTIONS.MOBILIZATION),
);

const filteredActivityEvents = computed<CalendarEvent[]>(() => {
  if (!displayActivityEvents.value) return [];
  return selectedActivity.value.general.timeWindows.map(({ start, end }) => {
    const event = { start, end, name: "Animation", color: "primary" };
    return createCalendarEvent(event);
  });
});
const filteredInquiryEvents = computed<CalendarEvent[]>(() => {
  if (!displayInquiryEvents.value) return [];
  return selectedActivity.value.inquiry.timeWindows.map(({ start, end }) => {
    const event = { start, end, name: "Matos", color: "secondary" };
    return createCalendarEvent(event);
  });
});
const filteredTaskEvents = computed<CalendarEvent[]>(() => {
  if (!displayTaskEvents.value) return [];
  return selectedActivity.value.tasks.flatMap((task) => {
    const periods =
      task.status === READY_TO_ASSIGN ? task.assignments : task.mobilizations;
    return periods.map(({ start, end }) => {
      const event = {
        start,
        end,
        name: task.name,
        color: getColorByStatus(task.status),
      };
      return createCalendarEvent(event);
    });
  });
});

const filteredAllTimeWindowEvents = computed<CalendarEvent[]>(() => {
  return [
    ...filteredActivityEvents.value,
    ...filteredInquiryEvents.value,
    ...filteredTaskEvents.value,
  ];
});

const firstEvent = findEarliestEvent(filteredAllTimeWindowEvents.value);
if (firstEvent) calendarMarker.value = firstEvent.start;

const emit = defineEmits(["close"]);
const closeCalendar = () => emit("close");
</script>

<style scoped>
.v-switch {
  display: flex;
}
</style>
