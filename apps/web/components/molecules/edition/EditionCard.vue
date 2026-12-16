<template>
  <v-card class="edition-card" @click="emit('click')">
    <v-card-title class="edition-card__identity">
      <EditionLogo
        :edition="edition.id"
        :size="150"
        class="edition-card__logo"
      />
      <span class="edition-card__name">{{ editionLabel(edition) }}</span>
    </v-card-title>
    <v-card-subtitle opacity="1" class="edition-card__details">
      <span>
        {{ editionOrdinal(edition.id) }} · {{ festivalYearOf(edition) }}
      </span>
      <span v-if="edition.eventStart" class="text-medium-emphasis">
        Manif le {{ formatDateWithExplicitMonthAndDay(edition.eventStart) }}
      </span>
      <EditionStatusChips :edition="edition" class="edition-card__chips" />
    </v-card-subtitle>
  </v-card>
</template>

<script lang="ts" setup>
import { festivalYearOf } from "@overbookd/edition";
import type { EditionWithLogo } from "@overbookd/http";
import { formatDateWithExplicitMonthAndDay } from "@overbookd/time";
import { editionLabel, editionOrdinal } from "~/utils/edition/edition-label";

defineProps({
  edition: {
    type: Object as PropType<EditionWithLogo>,
    required: true,
  },
});

const emit = defineEmits(["click"]);
</script>

<style lang="scss" scoped>
.edition-card {
  padding-bottom: 12px;

  &__identity {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    padding-top: 16px;
  }

  // v-avatar rounds itself with a class: override it for logos and numbers alike
  &__logo {
    border-radius: 20px !important;
  }

  &__name {
    font-size: 1.2rem;
    text-wrap: wrap;
    text-align: center;
  }

  &__details {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
  }

  &__chips {
    justify-content: center;
  }
}
</style>
