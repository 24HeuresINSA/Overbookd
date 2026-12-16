<template>
  <DesktopPageTitle />
  <div class="editions">
    <v-card>
      <v-card-title>{{ startNextLabel }}</v-card-title>
      <v-card-text>
        <p>
          La {{ editionOrdinal(currentEditionId) }} édition passera en lecture
          seule. Le catalogue matos, la signa, les fûts, les lieux de signa, les
          droits des équipes et les soldes des comptes perso seront reportés.
          Les repas partagés pas encore clôturés passent dans la nouvelle
          édition. Les admins restent admins, les hards et les vieux deviennent
          vieux et rejoignent l'équipe personne, et les membres des équipes
          conducteur, conducteur FEN, voiture, camion et FEN y restent.
        </p>
        <div class="editions__dates">
          <DateField
            v-model="orgaWeekStart"
            label="Lundi de la semaine orga"
            hide-details
          />
          <DateField
            v-model="eventStart"
            label="Vendredi de la manif"
            hide-details
          />
        </div>
        <p v-if="areDatesInvalid" class="text-error">
          La date de début de la semaine orga doit être avant la date de début
          de la manif.
        </p>
      </v-card-text>
      <v-card-actions>
        <v-btn
          :text="startNextLabel"
          color="primary"
          :disabled="areDatesInvalid"
          @click="isStartDialogOpen = true"
        />
      </v-card-actions>
    </v-card>

    <v-card>
      <v-card-title>Éditions</v-card-title>
      <v-card-text>
        <v-data-table
          :headers="headers"
          :items="editionStore.editions"
          hide-default-footer
          :items-per-page="-1"
        >
          <template #item.id="{ item }">
            {{ editionOrdinal(item.id) }} · {{ festivalYearOf(item) }}
          </template>
          <template #item.name="{ item }">
            <v-text-field
              :model-value="item.name ?? ''"
              :placeholder="editionLabel({ ...item, name: null })"
              :maxlength="EDITION_NAME_MAX_LENGTH"
              density="compact"
              hide-details
              @change="(event: Event) => rename(item, event)"
            />
          </template>
          <template #item.logo="{ item }">
            <div class="editions__logo">
              <EditionLogo :edition="item.id" :size="40" />
              <v-file-input
                :accept="IMAGE_EXTENSIONS"
                prepend-icon="mdi-image-edit"
                hide-input
                hide-details
                @update:model-value="(file) => uploadLogo(item.id, file)"
              />
            </div>
          </template>
          <template #item.isReadOnly="{ item }">
            <span v-if="item.id === currentEditionId">Édition en cours</span>
            <v-switch
              v-else
              :model-value="item.isReadOnly"
              color="primary"
              hide-details
              @update:model-value="
                (isReadOnly) => editionStore.setReadOnly(item.id, !!isReadOnly)
              "
            />
          </template>
          <template #item.isHidden="{ item }">
            <v-switch
              v-if="item.id !== currentEditionId"
              :model-value="item.isHidden"
              color="primary"
              hide-details
              @update:model-value="
                (isHidden) => editionStore.setHidden(item.id, !!isHidden)
              "
            />
          </template>
        </v-data-table>
      </v-card-text>
    </v-card>
  </div>

  <v-dialog v-model="isStartDialogOpen" max-width="600">
    <ConfirmationDialogCard
      @close="isStartDialogOpen = false"
      @confirm="startNextEdition"
    >
      <template #title>{{ startNextLabel }}</template>
      <template #content>
        La {{ editionOrdinal(currentEditionId) }} édition passera en lecture
        seule pour tout le monde. Tu pourras désactiver la lecture seule pour la
        corriger, mais ses transactions ne pourront plus jamais être modifiées.
      </template>
    </ConfirmationDialogCard>
  </v-dialog>
</template>

<script lang="ts" setup>
import {
  EDITION_NAME_MAX_LENGTH,
  type Edition,
  festivalYearOf,
} from "@overbookd/edition";
import { API_IMAGE_MAX_SIZE, IMAGE_EXTENSIONS } from "@overbookd/http";
import { compressImage } from "~/utils/file/image.utils";
import { editionLabel, editionOrdinal } from "~/utils/edition/edition-label";
import type { TableHeaders } from "~/utils/vuetify/component-props";

useHead({ title: "Éditions" });

const editionStore = useEditionStore();
await editionStore.fetchVisible();

const currentEditionId = computed<number>(() => editionStore.current?.id ?? 0);
const startNextLabel = computed<string>(
  () => `Démarrer la ${editionOrdinal(currentEditionId.value + 1)} édition`,
);

const headers: TableHeaders = [
  { title: "Édition", value: "id" },
  { title: "Nom personnalisé", value: "name" },
  { title: "Logo", value: "logo" },
  { title: "Lecture seule", value: "isReadOnly" },
  { title: "Masquée", value: "isHidden" },
];

const rename = (edition: Edition, event: Event) => {
  const name = (event.target as HTMLInputElement).value.trim() || null;
  if (name === edition.name) return;
  editionStore.rename(edition.id, name);
};

const uploadLogo = async (id: number, file: File | File[]) => {
  const logo = Array.isArray(file) ? file.at(0) : file;
  if (!logo) return;
  const compressedLogo = await compressImage(logo, API_IMAGE_MAX_SIZE);
  const form = new FormData();
  form.append("file", compressedLogo, compressedLogo.name);
  await editionStore.uploadLogo(id, form);
};

const orgaWeekStart = ref<Date>(new Date());
const eventStart = ref<Date>(new Date());
const areDatesInvalid = computed<boolean>(
  () => orgaWeekStart.value >= eventStart.value,
);

const isStartDialogOpen = ref<boolean>(false);
const startNextEdition = async () => {
  isStartDialogOpen.value = false;
  await editionStore.startNext({
    eventStart: eventStart.value,
    orgaWeekStart: orgaWeekStart.value,
  });
};
</script>

<style lang="scss" scoped>
.editions {
  display: flex;
  flex-direction: column;
  gap: $card-gap;

  &__logo {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  &__dates {
    display: flex;
    gap: 10px;
    margin-top: 10px;
  }
}
</style>
