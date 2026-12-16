<template>
  <v-list density="compact" nav>
    <v-list-item
      v-for="edition in editionStore.editions"
      :key="edition.id"
      :active="edition.id === editionStore.selected?.id"
      color="primary"
      @click="editionStore.select(edition.id)"
    >
      <template #prepend>
        <EditionLogo :edition="edition.id" class="edition-choice__logo mr-3" />
      </template>
      <v-list-item-title>
        {{ editionLabel(edition) }} · {{ festivalYearOf(edition) }}
      </v-list-item-title>
    </v-list-item>
  </v-list>
</template>

<script lang="ts" setup>
import { festivalYearOf } from "@overbookd/edition";
import { editionLabel } from "~/utils/edition/edition-label";

const editionStore = useEditionStore();
</script>

<style scoped>
/* v-avatar rounds itself with a class: override it for logos and numbers alike */
.edition-choice__logo {
  border-radius: 6px !important;
}
</style>
