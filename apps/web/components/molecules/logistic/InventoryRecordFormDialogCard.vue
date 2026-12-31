<template>
  <v-form v-model="isFormValid" @submit.prevent="save">
    <DialogCard @close="close">
      <template #title>{{ title }}</template>
      <template #subtitle>{{ gear.name }}</template>
      <template #content>
        <div class="content">
          <v-text-field
            v-model="quantity"
            type="number"
            label="Quantité"
            :min="MIN_QUANTITY"
            :rules="[isInteger, min(MIN_QUANTITY)]"
            hide-details="auto"
          />
          <v-combobox
            v-model="storage"
            :items="storages"
            label="Lieu de stockage"
            :custom-filter="slugifiedFilter"
            :rules="[isStorageFilled]"
            hide-details="auto"
          />
          <v-text-field
            v-model="comment"
            label="Commentaire"
            clearable
            hide-details
          />
        </div>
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
  CatalogGear,
  InventoryRecordForm,
  LiteInventoryRecord,
} from "@overbookd/logistic";
import { isInteger, min, required } from "~/utils/rules/input.rules";
import { slugifiedFilter } from "~/utils/search/search.utils";

const inventoryStore = useInventoryStore();

const MIN_QUANTITY = 1;
const isStorageFilled = (value: string | null) => required(value?.trim());

const { record } = defineProps({
  gear: {
    type: Object as PropType<CatalogGear>,
    required: true,
  },
  record: {
    type: Object as PropType<LiteInventoryRecord | undefined>,
    default: undefined,
  },
});

const emit = defineEmits(["save", "close"]);

const title = computed<string>(() =>
  record ? "Modifier le stock" : "Ajouter du stock",
);
const storages = computed<string[]>(() => inventoryStore.storages);

const isFormValid = ref<boolean>(false);
const quantity = ref<string>(`${record?.quantity ?? MIN_QUANTITY}`);
const storage = ref<string | null>(record?.storage ?? null);
const comment = ref<string | null>(record?.comment ?? null);

const close = () => emit("close");
const save = () => {
  if (!isFormValid.value || !storage.value) return;
  const form: InventoryRecordForm = {
    quantity: +quantity.value,
    storage: storage.value.trim(),
    comment: comment.value?.trim() || undefined,
  };
  emit("save", form);
};
</script>

<style scoped>
.content {
  display: flex;
  flex-direction: column;
  gap: 20px;
}
</style>
