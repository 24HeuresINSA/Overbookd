<template>
  <div class="edition-status-chips">
    <v-chip
      v-if="isCurrent"
      text="En cours"
      prepend-icon="mdi-play-circle"
      color="success"
      size="small"
    />
    <v-chip
      v-else-if="edition.isReadOnly"
      text="Lecture seule"
      prepend-icon="mdi-lock"
      size="small"
    />
    <v-chip
      v-else
      text="Déverrouillée"
      prepend-icon="mdi-lock-open-variant"
      color="warning"
      size="small"
    />
    <v-chip
      v-if="edition.isHidden"
      text="Masquée"
      prepend-icon="mdi-eye-off"
      size="small"
    />
  </div>
</template>

<script lang="ts" setup>
import type { EditionWithLogo } from "@overbookd/http";

const props = defineProps({
  edition: {
    type: Object as PropType<EditionWithLogo>,
    required: true,
  },
});

const editionStore = useEditionStore();
const isCurrent = computed<boolean>(
  () => props.edition.id === editionStore.current?.id,
);
</script>

<style scoped>
.edition-status-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}
</style>
