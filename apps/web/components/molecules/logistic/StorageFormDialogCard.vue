<template>
  <v-form v-model="isFormValid" @submit.prevent="save">
    <DialogCard @close="close">
      <template #title>{{ title }}</template>
      <template #content>
        <v-text-field
          v-model="name"
          label="Nom du lieu de stockage"
          :rules="[isNameFilled]"
          hide-details="auto"
        />
      </template>
      <template #actions>
        <v-btn
          type="submit"
          prepend-icon="mdi-checkbox-marked-circle-outline"
          text="Sauvegarder"
          color="primary"
          size="large"
          :disabled="!isFormValid"
        />
      </template>
    </DialogCard>
  </v-form>
</template>

<script lang="ts" setup>
import type {
  InventoryStorage,
  InventoryStorageForm,
} from "@overbookd/logistic";
import { required } from "~/utils/rules/input.rules";

const isNameFilled = (value: string) => required(value.trim());

const { storage } = defineProps({
  storage: {
    type: Object as PropType<InventoryStorage | undefined>,
    default: undefined,
  },
});

const emit = defineEmits(["save", "close"]);

const title = computed<string>(() =>
  storage ? "Modifier un lieu de stockage" : "Ajouter un lieu de stockage",
);

const isFormValid = ref<boolean>(false);
const name = ref<string>(storage?.name ?? "");

const close = () => emit("close");
const save = () => {
  if (!isFormValid.value) return;
  const form: InventoryStorageForm = { name: name.value.trim() };
  emit("save", form);
};
</script>
