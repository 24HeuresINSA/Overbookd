<template>
  <DialogCard @close="close">
    <template #title>{{ editionOrdinal(edition.id) }} édition</template>
    <template #content>
      <div class="edition-form__logo">
        <EditionLogo :edition="edition.id" :size="96" />
        <div class="edition-form__logo-side">
          <EditionStatusChips :edition="edition" />
          <v-file-input
            :accept="IMAGE_EXTENSIONS"
            label="Changer le logo"
            prepend-icon="mdi-image-edit"
            density="compact"
            hide-details
            @update:model-value="uploadLogo"
          />
        </div>
      </div>
      <v-text-field
        v-model="name"
        label="Nom personnalisé"
        :placeholder="editionLabel({ ...edition, name: null })"
        :maxlength="EDITION_NAME_MAX_LENGTH"
        counter
        clearable
      />
      <div v-if="isCurrent" class="edition-form__dates">
        <DateField v-model="orgaWeekStart" label="Lundi de la semaine orga" />
        <DateField v-model="eventStart" label="Vendredi de la manif" />
      </div>
      <p v-if="areDatesInvalid" class="text-error">
        La semaine orga doit commencer avant la manif.
      </p>
      <template v-if="!isCurrent">
        <v-switch
          v-model="isReadOnly"
          label="Lecture seule"
          color="primary"
          hint="Déverrouillée, l'édition peut être corrigée par les admins et ses hards. Ses transactions restent figées."
          persistent-hint
        />
        <v-switch
          v-model="isHidden"
          label="Masquée"
          color="primary"
          hint="Seul·es les admins et les gestionnaires d'éditions la voient."
          persistent-hint
        />
      </template>
    </template>
    <template #actions>
      <v-btn
        text="Enregistrer"
        prepend-icon="mdi-content-save"
        color="primary"
        size="large"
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

const save = async () => {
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
  &__logo {
    display: flex;
    align-items: center;
    gap: 16px;
    margin-bottom: 16px;
  }

  &__logo-side {
    display: flex;
    flex-direction: column;
    gap: 12px;
    flex: 1;
  }

  &__dates {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
  }
}
</style>
