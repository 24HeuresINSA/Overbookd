<template>
  <DialogCard :without-actions="!isInventoryWriter" @close="close">
    <template #title>Lieux de stockage</template>
    <template #content>
      <p v-if="storages.length === 0">Aucun lieu de stockage</p>
      <v-list v-else density="compact">
        <v-list-item
          v-for="storage in storages"
          :key="storage.slug"
          :title="storage.name"
        >
          <template v-if="isInventoryWriter" #append>
            <v-btn
              icon="mdi-pencil"
              aria-label="Modifier le lieu de stockage"
              title="Modifier le lieu de stockage"
              size="small"
              variant="flat"
              @click="openUpdateDialog(storage)"
            />
            <v-btn
              icon="mdi-trash-can"
              aria-label="Supprimer le lieu de stockage"
              title="Supprimer le lieu de stockage"
              size="small"
              variant="flat"
              @click="openRemoveDialog(storage)"
            />
          </template>
        </v-list-item>
      </v-list>

      <v-dialog
        v-model="isFormDialogOpen"
        width="500"
        @after-leave="clearSelection"
      >
        <StorageFormDialogCard
          :storage="selectedStorage"
          @save="saveStorage"
          @close="closeFormDialog"
        />
      </v-dialog>

      <v-dialog
        v-model="isRemoveDialogOpen"
        width="500"
        @after-leave="clearSelection"
      >
        <ConfirmationDialogCard
          confirm-color="error"
          @confirm="removeStorage"
          @close="closeRemoveDialog"
        >
          <template #title>Supprimer un lieu de stockage</template>
          <template #content>
            Tu es sur le point de supprimer le lieu de stockage
            <strong>{{ selectedStorage?.name }}</strong>. Il ne doit plus
            contenir de matos.
          </template>
        </ConfirmationDialogCard>
      </v-dialog>
    </template>
    <template #actions>
      <v-btn
        color="primary"
        size="large"
        text="Ajouter un lieu de stockage"
        prepend-icon="mdi-plus"
        @click="openAddDialog"
      />
    </template>
  </DialogCard>
</template>

<script lang="ts" setup>
import type {
  InventoryStorage,
  InventoryStorageForm,
} from "@overbookd/logistic";
import { WRITE_LOGISTIC_INVENTORY } from "@overbookd/permission";

const emit = defineEmits(["updated", "close"]);
const close = () => emit("close");

const inventoryStore = useInventoryStore();
const myStore = useMyStore();

const storages = computed<InventoryStorage[]>(() => inventoryStore.storages);

const isInventoryWriter = computed<boolean>(() =>
  myStore.can(WRITE_LOGISTIC_INVENTORY),
);

const selectedStorage = ref<InventoryStorage | undefined>();
const clearSelection = () => (selectedStorage.value = undefined);

const isFormDialogOpen = ref<boolean>(false);
const openAddDialog = () => (isFormDialogOpen.value = true);
const openUpdateDialog = (storage: InventoryStorage) => {
  selectedStorage.value = storage;
  isFormDialogOpen.value = true;
};
const closeFormDialog = () => (isFormDialogOpen.value = false);

const saveStorage = async (form: InventoryStorageForm) => {
  const isSaved = selectedStorage.value
    ? await inventoryStore.updateStorage(selectedStorage.value.slug, form)
    : await inventoryStore.addStorage(form);
  if (!isSaved) return;
  closeFormDialog();
  emit("updated");
};

const isRemoveDialogOpen = ref<boolean>(false);
const openRemoveDialog = (storage: InventoryStorage) => {
  selectedStorage.value = storage;
  isRemoveDialogOpen.value = true;
};
const closeRemoveDialog = () => (isRemoveDialogOpen.value = false);

const removeStorage = async () => {
  if (!selectedStorage.value) return;
  const isRemoved = await inventoryStore.removeStorage(selectedStorage.value);
  closeRemoveDialog();
  if (isRemoved) emit("updated");
};
</script>
