<template>
  <DialogCard @close="close">
    <template #title>
      {{ taskTitle }}
      <v-btn
        icon="mdi-open-in-new"
        aria-label="Ouvrir la FT dans un nouvel onglet"
        title="Ouvrir la FT dans un nouvel onglet"
        variant="flat"
        density="comfortable"
        @click="openTaskInNewTab"
      />
    </template>
    <template #content>
      <OverMultiCalendar
        v-model="day"
        :volunteers="candidatesForCalendar"
        :event-to-add="assignmentAsEvent"
        hide-pagination
      >
        <template #additional-actions>
          <v-btn
            :disabled="!funnel?.canFulfillMoreRemainingDemands"
            color="success"
            icon="mdi-account-multiple-plus"
            aria-label="Ajouter le bénévole"
            title="Ajouter le bénévole"
            rounded="pill"
            size="small"
            @click="addCandidate"
          />
          <v-btn
            :disabled="!funnel?.canAssign"
            color="success"
            prepend-icon="mdi-checkbox-marked-circle-outline"
            text="Affecter"
            @click="assign"
          />
        </template>
        <template #volunteer-header="{ volunteer: candidate }">
          <CandidateForAssignmentHeader
            v-if="funnel"
            :candidate="candidate"
            :funnel="funnel"
            class="volunteer-header"
            @revoke="revokeLastCandidate"
            @next="nextCandidate"
            @previous="previousCandidate"
            @temporary-assign="temporaryAssign"
          />
        </template>
      </OverMultiCalendar>
    </template>
  </DialogCard>
</template>

<script lang="ts" setup>
import {
  type AssignableVolunteer,
  type Assignment,
  type IActAsFunnel,
  type IDefineCandidate,
  ReadyToStart,
} from "@overbookd/assignment";
import { FT_URL } from "@overbookd/web-page";
import { toCalendarBreak } from "~/domain/common/break-events";
import { getColorByStatus } from "~/domain/common/status-color";
import { AssignmentsRepository } from "~/repositories/assignment/assignments.repository";
import { candidateFactory } from "~/utils/assignment/funnel";
import {
  type CalendarEvent,
  createCalendarEvent,
} from "~/utils/calendar/event";
import type { VolunteerForCalendar } from "~/utils/calendar/volunteer";
import { openPageWithIdInNewTab } from "~/utils/navigation/router.utils";

const { assignment, volunteer } = defineProps({
  assignment: {
    type: Object as PropType<Assignment>,
    required: true,
  },
  volunteer: {
    type: Object as PropType<AssignableVolunteer>,
    required: true,
  },
});

const funnel = ref<IActAsFunnel | null>(null);
onMounted(async () => {
  funnel.value = await ReadyToStart.init(
    candidateFactory(),
    new AssignmentsRepository(),
  )
    .select(assignment)
    .select(volunteer);
});

const day = ref<Date>(assignment.start);

const taskTitle = computed(() => {
  const { taskId, name } = assignment;
  return `[${taskId}] ${name}`;
});
const openTaskInNewTab = () => {
  openPageWithIdInNewTab(FT_URL, assignment.taskId);
};

type AssignableVolunteerForCalendar = VolunteerForCalendar &
  AssignableVolunteer;
const candidatesForCalendar = computed<AssignableVolunteerForCalendar[]>(() => {
  if (!funnel.value) return [];
  return funnel.value.candidates.map((candidate) => ({
    ...candidate,
    events: [
      ...retreiveCandidateTasksAsEvents(candidate),
      ...retrieveCandidateBreaksAsEvents(candidate),
    ],
  }));
});
const retreiveCandidateTasksAsEvents = (
  candidate: IDefineCandidate,
): CalendarEvent[] => {
  return candidate.planning.map((assignment) => {
    return createCalendarEvent({
      start: assignment.start,
      end: assignment.end,
      name: assignment.task.name,
      color: getColorByStatus(assignment.task.status),
    });
  });
};
const retrieveCandidateBreaksAsEvents = (
  candidate: IDefineCandidate,
): CalendarEvent[] => {
  return candidate.breakPeriods.map(toCalendarBreak);
};
const assignmentAsEvent = computed<CalendarEvent>(() => {
  return createCalendarEvent({
    start: assignment.start,
    end: assignment.end,
    name: assignment.name,
  });
});

const addCandidate = async () => {
  if (!funnel.value?.canFulfillMoreRemainingDemands) return;
  funnel.value = await funnel.value.addCandidate();
};
const revokeLastCandidate = async () => {
  if (!funnel.value?.canRevokeLastCandidate) return;
  funnel.value = await funnel.value.revokeLastCandidate();
};
const nextCandidate = async () => {
  if (!funnel.value?.canChangeLastCandidate) return;
  funnel.value = await funnel.value.nextCandidate();
};
const previousCandidate = async () => {
  if (!funnel.value?.canChangeLastCandidate) return;
  funnel.value = await funnel.value.previousCandidate();
};
const temporaryAssign = (team: string, candidate: AssignableVolunteer) => {
  if (!funnel.value) return;
  funnel.value = funnel.value.fulfillDemand({
    volunteer: candidate.id,
    team,
  });
};

const emit = defineEmits(["volunteers-assigned", "close"]);
const assign = async () => {
  if (!funnel.value || !funnel.value.canAssign) return;
  await funnel.value.assign();
  emit("volunteers-assigned", assignment);
  close();
};
const close = () => emit("close");

const handleKeydown = (event: KeyboardEvent) => {
  const target = event.target as HTMLElement;
  if (
    target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement ||
    target.isContentEditable
  )
    return;
  switch (event.key) {
    case "Backspace":
    case "Delete":
      return revokeLastCandidate();
    case "=":
    case "+":
      return addCandidate();
    case "Enter":
      return assign();
    case "ArrowUp":
      event.preventDefault();
      return previousCandidate();
    case "ArrowDown":
      event.preventDefault();
      return nextCandidate();
  }
};

onMounted(() => {
  window.addEventListener("keydown", handleKeydown);
});
onUnmounted(() => {
  window.removeEventListener("keydown", handleKeydown);
});
</script>

<style scoped lang="scss">
@use "~/assets/calendar.scss" as *;
</style>
