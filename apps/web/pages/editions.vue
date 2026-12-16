<template>
  <DesktopPageTitle />
  <div class="editions">
    <div class="editions__toolbar">
      <v-btn
        :text="startNextLabel"
        prepend-icon="mdi-rocket-launch"
        color="primary"
        @click="isStartDialogOpen = true"
      />
      <v-btn-toggle
        v-model="displayMode"
        color="primary"
        class="editions__display-toggle"
        mandatory
      >
        <v-btn
          :value="CARDS"
          icon="mdi-view-grid"
          aria-label="Affichage cartes"
          title="Affichage cartes"
          :rounded="false"
        />
        <v-btn
          :value="TABLE"
          icon="mdi-view-list"
          aria-label="Affichage tableau"
          title="Affichage tableau"
          :rounded="false"
        />
      </v-btn-toggle>
    </div>

    <v-card v-if="displayMode === TABLE">
      <v-data-table
        :headers="headers"
        :items="editionStore.editions"
        :mobile="layoutStore.isMobile"
        hide-default-footer
        :items-per-page="-1"
        hover
        @click:row="openRow"
      >
        <template #item.id="{ item }">
          <div class="editions__identity">
            <EditionLogo :edition="item.id" :size="32" class="editions__logo" />
            <span class="font-weight-bold">{{ editionLabel(item) }}</span>
          </div>
        </template>
        <template #item.year="{ item }">
          {{ festivalYearOf(item) }}
        </template>
        <template #item.eventStart="{ item }">
          {{ formatEventStart(item) }}
        </template>
        <template #item.status="{ item }">
          <EditionStatusChips :edition="item" />
        </template>
      </v-data-table>
    </v-card>

    <div v-else class="editions__cards">
      <EditionCard
        v-for="edition in editionStore.editions"
        :key="edition.id"
        :edition="edition"
        @click="open(edition)"
      />
    </div>
  </div>

  <v-dialog v-model="isStartDialogOpen" max-width="600">
    <StartEditionDialogCard
      :current-id="currentEditionId"
      @close="isStartDialogOpen = false"
    />
  </v-dialog>

  <v-dialog
    :model-value="editedEdition !== undefined"
    max-width="800"
    @update:model-value="close"
  >
    <EditionFormDialogCard
      v-if="editedEdition"
      :edition="editedEdition"
      @close="close"
    />
  </v-dialog>
</template>

<script lang="ts" setup>
import { festivalYearOf } from "@overbookd/edition";
import type { EditionWithLogo } from "@overbookd/http";
import { formatDateWithExplicitMonthAndDay } from "@overbookd/time";
import { editionLabel, editionOrdinal } from "~/utils/edition/edition-label";
import type { TableHeaders } from "~/utils/vuetify/component-props";

useHead({ title: "Éditions" });

const TABLE = "table";
const CARDS = "cards";
type DisplayMode = typeof TABLE | typeof CARDS;

const editionStore = useEditionStore();
const layoutStore = useLayoutStore();
await editionStore.fetchVisible();

const displayMode = ref<DisplayMode>(layoutStore.isMobile ? CARDS : TABLE);

const currentEditionId = computed<number>(() => editionStore.current?.id ?? 0);
const startNextLabel = computed<string>(
  () => `Démarrer la ${editionOrdinal(currentEditionId.value + 1)} édition`,
);

const headers: TableHeaders = [
  { title: "Édition", value: "id" },
  { title: "Année", value: "year" },
  { title: "Manif", value: "eventStart" },
  { title: "Statut", value: "status" },
];

const formatEventStart = ({ eventStart }: EditionWithLogo): string =>
  eventStart ? formatDateWithExplicitMonthAndDay(eventStart) : "-";

const editedEditionId = ref<number | undefined>();
const editedEdition = computed<EditionWithLogo | undefined>(() =>
  editionStore.editions.find(({ id }) => id === editedEditionId.value),
);
const open = (edition: EditionWithLogo) => (editedEditionId.value = edition.id);
const openRow = (_: PointerEvent, { item }: { item: EditionWithLogo }) =>
  open(item);
const close = () => (editedEditionId.value = undefined);

const isStartDialogOpen = ref<boolean>(false);
</script>

<style lang="scss" scoped>
.editions {
  display: flex;
  flex-direction: column;
  gap: $card-gap;

  &__toolbar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: 10px;
  }

  &__display-toggle {
    height: 42px !important;
    border: 1px solid rgba(var(--v-border-color), 0.3);
  }

  &__identity {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  // v-avatar rounds itself with a class: override it for logos and numbers alike
  &__logo {
    border-radius: 8px !important;
  }

  &__cards {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(250px, 320px));
    gap: $card-gap;
    justify-content: center;
  }
}
</style>
