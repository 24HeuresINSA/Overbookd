<template>
  <DialogCard @close="close">
    <template #title>{{ title }}</template>
    <template #content>
      <p>
        La {{ editionOrdinal(currentId) }} édition passera en lecture seule pour
        tout le monde. Tu pourras la déverrouiller pour la corriger, mais ses
        transactions ne pourront plus jamais être modifiées.
      </p>
      <p class="mt-2">
        Le catalogue matos, la signa, les fûts, les lieux de signa, les droits
        des équipes et les soldes des comptes perso sont reportés, ainsi que les
        repas partagés pas encore clôturés. Les admins restent admins, les hards
        et les vieux deviennent vieux et rejoignent l'équipe personne, et les
        membres des équipes conducteur, conducteur FEN, voiture, camion et FEN y
        restent.
      </p>
      <div class="start-edition__dates">
        <DateField v-model="orgaWeekStart" label="Lundi de la semaine orga" />
        <DateField v-model="eventStart" label="Vendredi de la manif" />
      </div>
      <p v-if="areDatesInvalid" class="text-error">
        La semaine orga doit commencer avant la manif.
      </p>
    </template>
    <template #actions>
      <v-btn
        :text="title"
        prepend-icon="mdi-rocket-launch"
        color="primary"
        size="large"
        :disabled="areDatesInvalid"
        @click="start"
      />
    </template>
  </DialogCard>
</template>

<script lang="ts" setup>
import { Duration, OverDate } from "@overbookd/time";
import { editionOrdinal } from "~/utils/edition/edition-label";

const props = defineProps({
  currentId: {
    type: Number,
    required: true,
  },
});

const emit = defineEmits(["close"]);
const close = () => emit("close");

const editionStore = useEditionStore();

const title = computed<string>(
  () => `Démarrer la ${editionOrdinal(props.currentId + 1)} édition`,
);

const eventStart = ref<Date>(OverDate.now().plus(Duration.ONE_WEEK).date);
const orgaWeekStart = ref<Date>(OverDate.now().date);
const areDatesInvalid = computed<boolean>(
  () => orgaWeekStart.value >= eventStart.value,
);

const start = () => {
  close();
  editionStore.startNext({
    eventStart: eventStart.value,
    orgaWeekStart: orgaWeekStart.value,
  });
};
</script>

<style lang="scss" scoped>
.start-edition__dates {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 16px;
}
</style>
