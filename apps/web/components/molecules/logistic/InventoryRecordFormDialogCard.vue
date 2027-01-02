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
            item-title="name"
            item-value="slug"
            label="Lieu de stockage"
            :custom-filter="slugifiedFilter"
            :rules="[isStorageFilled]"
            hide-details="auto"
          >
            <template v-if="isNewStorage" #append-inner>
              <v-tooltip location="top" :text="newStorageText" open-on-click>
                <template #activator="{ props }">
                  <v-icon
                    v-bind="props"
                    icon="mdi-map-marker-plus"
                    color="primary"
                    :aria-label="newStorageText"
                  />
                </template>
              </v-tooltip>
            </template>
          </v-combobox>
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
  InventoryStorage,
  LiteInventoryRecord,
} from "@overbookd/logistic";
import { SlugifyService } from "@overbookd/slugify";
import { isInteger, min, required } from "~/utils/rules/input.rules";
import { slugifiedFilter } from "~/utils/search/search.utils";

type StorageChoice = InventoryStorage | string | null;

const inventoryStore = useInventoryStore();

const MIN_QUANTITY = 1;

const toStorageSlug = (choice: StorageChoice): InventoryStorage["slug"] => {
  if (!choice) return "";
  return typeof choice === "string"
    ? SlugifyService.apply(choice)
    : choice.slug;
};
const isStorageFilled = (choice: StorageChoice) =>
  required(toStorageSlug(choice));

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
const storages = computed<InventoryStorage[]>(() => inventoryStore.storages);

const isFormValid = ref<boolean>(false);
const quantity = ref<string>(`${record?.quantity ?? MIN_QUANTITY}`);
const storage = ref<StorageChoice>(record?.storage ?? null);
const comment = ref<string | null>(record?.comment ?? null);

const storageSlug = computed<InventoryStorage["slug"]>(() =>
  toStorageSlug(storage.value),
);
const newStorageName = computed<string | undefined>(() => {
  if (typeof storage.value !== "string" || !storageSlug.value) return;
  const isExisting = storages.value.some(
    ({ slug }) => slug === storageSlug.value,
  );
  return isExisting ? undefined : storage.value.trim();
});
const isNewStorage = computed<boolean>(
  () => newStorageName.value !== undefined,
);
const newStorageText = computed<string>(
  () =>
    `Le lieu "${newStorageName.value}" n'existe pas, il va être créé lors de la sauvegarde`,
);

const close = () => emit("close");
const save = async () => {
  if (!isFormValid.value) return;
  const slug = storageSlug.value;
  if (newStorageName.value) {
    const isAdded = await inventoryStore.addStorage({
      name: newStorageName.value,
    });
    if (!isAdded) return;
  }

  const form: InventoryRecordForm = {
    quantity: +quantity.value,
    storage: slug,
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
