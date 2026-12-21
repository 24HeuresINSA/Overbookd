<template>
  <div class="assignment">
    <FilterableVolunteerList @select-volunteer="selectVolunteer" />
    <TaskOrgaCalendar
      class="calendar"
      :can-use-calendar-shortcuts="canUseCalendarShortcuts"
      @open-assignment-details="openAssignmentDetailsDialog"
    />
    <FilterableTaskList />
  </div>

  <v-dialog v-model="openFunnelDialog" width="1000px">
    <AssignmentFunnelDialogCard
      v-if="volunteer && assignment"
      :volunteer="volunteer"
      :assignment="assignment"
      @close="closeFunnelDialog"
      @volunteers-assigned="refreshTaskAssignments"
    />
  </v-dialog>

  <v-dialog v-model="displayAssignmentDetailsDialog" width="1000px">
    <AssignmentDetailsDialogCard
      v-if="assignmentDetails"
      :assignment-details="assignmentDetails"
      @close="closeAssignmentDetailsDialog"
      @unassign="unassignVolunteer"
    />
  </v-dialog>
</template>

<script lang="ts" setup>
import type {
  AssignableVolunteer,
  Assignment,
  AssignmentWithDetails,
} from "@overbookd/assignment";
import type { UnassignForm } from "~/utils/assignment/assignment";
import { getSelectedTaskFromRouteQuery } from "~/utils/assignment/filters/task-orga.filter";

useHead({ title: "Affect Tâche-Orga" });

const route = useRoute();
const assignTaskToVolunteerStore = useAssignTaskToVolunteerStore();

onMounted(async () => {
  await Promise.all([
    assignTaskToVolunteerStore.fetchAssignableTasks(),
    assignTaskToVolunteerStore.fetchAllTasks(),
  ]);
  const taskId = getSelectedTaskFromRouteQuery(route.query);
  if (taskId === undefined) return;
  await assignTaskToVolunteerStore.selectTask(taskId);
});

const volunteer = computed<AssignableVolunteer | null>(
  () => assignTaskToVolunteerStore.selectedVolunteer,
);
const assignment = computed<Assignment | null>(
  () => assignTaskToVolunteerStore.selectedAssignment,
);

const canUseCalendarShortcuts = computed<boolean>(() => {
  return !displayAssignmentDetailsDialog.value && !openFunnelDialog.value;
});

const openFunnelDialog = ref<boolean>(false);
const closeFunnelDialog = () => (openFunnelDialog.value = false);
const refreshTaskAssignments = ({ taskId }: Assignment) => {
  assignTaskToVolunteerStore.selectTask(taskId);
};

const selectVolunteer = (volunteer: AssignableVolunteer) => {
  assignTaskToVolunteerStore.selectVolunteer(volunteer);
  openFunnelDialog.value = true;
};

const assignmentDetails = computed<AssignmentWithDetails | null>(
  () => assignTaskToVolunteerStore.assignmentDetails,
);
const unassignVolunteer = (form: UnassignForm) => {
  assignTaskToVolunteerStore.unassign(form);
};

const displayAssignmentDetailsDialog = ref<boolean>(false);
const openAssignmentDetailsDialog = () => {
  displayAssignmentDetailsDialog.value = true;
};
const closeAssignmentDetailsDialog = () => {
  displayAssignmentDetailsDialog.value = false;
};
</script>

<style lang="scss" scoped>
$layout-padding: 15px;

.assignment {
  display: flex;
  height: calc(100vh - $header-height - $layout-padding * 2 - 1px);
}

.calendar {
  flex-grow: 10;
  overflow-y: scroll;
}
</style>
