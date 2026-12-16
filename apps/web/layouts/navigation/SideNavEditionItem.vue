<template>
  <v-list v-if="edition" class="navigation-list" density="compact" nav>
    <v-menu
      :disabled="!editionStore.canBrowsePastEditions"
      location="end"
      offset="10"
    >
      <template #activator="{ props }">
        <v-list-item
          v-bind="props"
          class="navigation-item edition-item"
          :class="{ 'unfolded-item': !isFolded }"
          link
        >
          <template #prepend>
            <EditionLogo :edition="edition.id" class="edition-logo" />
          </template>
          <template #title>
            <span class="navigation-item__title">{{
              editionLabel(edition)
            }}</span>
          </template>
        </v-list-item>
      </template>
      <v-card>
        <EditionChoiceList />
      </v-card>
    </v-menu>
  </v-list>
</template>

<script lang="ts" setup>
import type { EditionWithLogo } from "@overbookd/http";
import { editionLabel } from "~/utils/edition/edition-label";

defineProps({
  isFolded: {
    type: Boolean,
    required: true,
  },
});

const editionStore = useEditionStore();
const edition = computed<EditionWithLogo | undefined>(
  () => editionStore.selected,
);
</script>

<style lang="scss" scoped>
@use "./side-nav-list.scss" as *;

.edition-item {
  padding: 0 !important;
}

// v-avatar sets its size inline: fill the item box like the other items backgrounds
.edition-logo {
  width: 44px !important;
  height: 40px !important;
  border-radius: 10px !important;
  margin-right: 2px;
}
</style>
