<template>
  <DialogCard @close="close">
    <template #title
      >Modifier la {{ editionOrdinal(edition.id) }} édition</template
    >
    <template #subtitle>{{ festivalYearOf(edition) }}</template>
    <template #content>
      <div class="edition-form">
        <div class="edition-logo-field">
          <EditionLogo
            :edition="edition.id"
            :size="150"
            class="edition-logo-field__logo"
          />
          <EditionStatusChips
            :edition="edition"
            class="edition-logo-field__chips"
          />
          <v-file-input
            :accept="IMAGE_EXTENSIONS"
            label="Changer le logo"
            prepend-icon=""
            prepend-inner-icon="mdi-image-edit"
            density="compact"
            hide-details
            class="edition-logo-field__input"
            @update:model-value="uploadLogo"
          />
        </div>

        <div class="edition-fields">
          <v-text-field
            v-model="name"
            label="Nom personnalisé"
            :placeholder="editionLabel({ ...edition, name: null })"
            persistent-placeholder
            :maxlength="EDITION_NAME_MAX_LENGTH"
            counter
            clearable
          />
          <template v-if="isCurrent">
            <div class="edition-row">
              <DateField
                v-model="orgaWeekStart"
                label="Lundi de la semaine orga"
              />
              <DateField v-model="eventStart" label="Vendredi de la manif" />
            </div>
            <p v-if="areDatesInvalid" class="text-error">
              La semaine orga doit commencer avant la manif.
            </p>
          </template>
          <div v-else class="edition-row">
            <v-sheet border rounded="lg" class="edition-option">
              <v-switch
                v-model="isReadOnly"
                label="Lecture seule"
                color="primary"
                hide-details
              />
              <p class="edition-option__hint">
                Déverrouillée, l'édition peut être corrigée par les admins et
                ses hards. Ses transactions restent figées.
              </p>
            </v-sheet>
            <v-sheet border rounded="lg" class="edition-option">
              <v-switch
                v-model="isHidden"
                label="Masquée"
                color="primary"
                hide-details
              />
              <p class="edition-option__hint">
                Seul·es les admins et les gestionnaires d'éditions la voient.
              </p>
            </v-sheet>
          </div>
        </div>
      </div>
    </template>
    <template #actions>
      <v-btn
        text="Enregistrer les modifications"
        color="primary"
        size="large"
        :loading="loading"
        :disabled="areDatesInvalid"
        @click="save"
      />
    </template>
  </DialogCard>
</template>

<script lang="ts" setup>
import {
  EDITION_NAME_MAX_LENGTH,
  type EditionSettings,
  festivalYearOf,
} from "@overbookd/edition";
import {
  API_IMAGE_MAX_SIZE,
  IMAGE_EXTENSIONS,
  type EditionWithLogo,
} from "@overbookd/http";
import { compressImage } from "~/utils/file/image.utils";
import { editionLabel, editionOrdinal } from "~/utils/edition/edition-label";

const props = defineProps({
  edition: {
    type: Object as PropType<EditionWithLogo>,
    required: true,
  },
});

const emit = defineEmits(["close"]);
const close = () => emit("close");

const editionStore = useEditionStore();
const isCurrent = computed<boolean>(
  () => props.edition.id === editionStore.current?.id,
);

const name = ref<string | null>(props.edition.name);
const isReadOnly = ref<boolean>(props.edition.isReadOnly);
const isHidden = ref<boolean>(props.edition.isHidden);
const eventStart = ref<Date>(props.edition.eventStart ?? new Date());
const orgaWeekStart = ref<Date>(props.edition.orgaWeekStart ?? new Date());
const areDatesInvalid = computed<boolean>(
  () => isCurrent.value && orgaWeekStart.value >= eventStart.value,
);

const changedSettings = (): EditionSettings => {
  const trimmedName = name.value?.trim() || null;
  return {
    ...(trimmedName !== props.edition.name ? { name: trimmedName } : {}),
    ...(isReadOnly.value !== props.edition.isReadOnly
      ? { isReadOnly: isReadOnly.value }
      : {}),
    ...(isHidden.value !== props.edition.isHidden
      ? { isHidden: isHidden.value }
      : {}),
  };
};

const haveDatesChanged = (): boolean =>
  eventStart.value.getTime() !== props.edition.eventStart?.getTime() ||
  orgaWeekStart.value.getTime() !== props.edition.orgaWeekStart?.getTime();

const loading = ref<boolean>(false);
const save = async () => {
  loading.value = true;
  const settings = changedSettings();
  if (Object.keys(settings).length > 0) {
    await editionStore.configure(props.edition.id, settings);
  }
  if (isCurrent.value && haveDatesChanged()) {
    await editionStore.reschedule({
      eventStart: eventStart.value,
      orgaWeekStart: orgaWeekStart.value,
    });
  }
  loading.value = false;
  close();
};

const uploadLogo = async (file: File | File[]) => {
  const logo = Array.isArray(file) ? file.at(0) : file;
  if (!logo) return;
  const compressedLogo = await compressImage(logo, API_IMAGE_MAX_SIZE);
  const form = new FormData();
  form.append("file", compressedLogo, compressedLogo.name);
  await editionStore.uploadLogo(props.edition.id, form);
};
</script>

<style lang="scss" scoped>
.edition-form {
  display: flex;
  gap: 24px;
  align-items: flex-start;
  @media screen and (max-width: $mobile-max-width) {
    flex-direction: column;
    align-items: center;
    gap: 16px;
  }
}

.edition-logo-field {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  width: 180px;
  flex-shrink: 0;
  // v-avatar rounds itself with a class: override it for logos and numbers alike
  &__logo {
    border-radius: 20px !important;
  }
  &__chips {
    justify-content: center;
  }
  &__input {
    width: 100%;
  }
}

.edition-fields {
  flex: 1;
  min-width: 0;
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.edition-option {
  padding: 4px 16px 12px;
  &__hint {
    font-size: 0.85rem;
    opacity: 0.7;
  }
}

.edition-row {
  display: flex;
  gap: 20px;
  > * {
    flex: 1;
  }
  @media screen and (max-width: $mobile-max-width) {
    flex-direction: column;
    gap: 5px;
  }
}
</style>
