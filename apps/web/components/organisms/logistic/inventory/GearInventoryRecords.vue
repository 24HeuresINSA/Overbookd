<template>
  <div class="gear-records">
    <div class="gear-records__header">
      <h3>Stock de {{ gear.name }}</h3>
      <v-btn
        v-if="isInventoryWriter"
        text="Ajouter du stock"
        prepend-icon="mdi-plus"
        color="primary"
        size="small"
        @click="openAddDialog"
      />
    </div>

    <p v-if="records.length === 0" class="gear-records__empty">
      Aucun stock pour ce matos
    </p>
    <v-sheet v-else border rounded="lg" class="gear-records__table">
      <v-data-table
        :headers="headers"
        :items="records"
        item-value="storage"
        density="compact"
        :mobile="isMobile"
        items-per-page="-1"
        hide-default-footer
      >
        <template #item.quantity="{ item }">
          <strong>{{ item.quantity }}</strong>
        </template>

        <template #item.comment="{ item }">
          {{ item.comment || "—" }}
        </template>

        <template #item.updatedAt="{ item }">
          <span class="update-date">{{ formatDate(item.updatedAt) }}</span>
        </template>

        <template #item.actions="{ item }">
          <v-btn
            icon="mdi-pencil"
            aria-label="Modifier le stock"
            title="Modifier le stock"
            size="small"
            variant="flat"
            @click="openUpdateDialog(item)"
          />
          <v-btn
            icon="mdi-trash-can"
            aria-label="Supprimer le stock"
            title="Supprimer le stock"
            size="small"
            variant="flat"
            @click="openRemoveDialog(item)"
          />
        </template>
      </v-data-table>
    </v-sheet>

    <v-dialog
      v-model="isFormDialogOpen"
      width="600px"
      @after-leave="clearSelection"
    >
      <InventoryRecordFormDialogCard
        :gear="gear"
        :record="selectedRecord"
        @save="saveRecord"
        @close="closeFormDialog"
      />
    </v-dialog>

    <v-dialog
      v-model="isRemoveDialogOpen"
      width="600px"
      @after-leave="clearSelection"
    >
      <ConfirmationDialogCard
        confirm-color="error"
        @close="closeRemoveDialog"
        @confirm="removeRecord"
      >
        <template #title>Suppression du stock</template>
        <template #content>
          Tu es sur le point de supprimer le stock de
          <strong>{{ gear.name }}</strong> dans
          <strong>{{ selectedRecord?.storage }}</strong>.
        </template>
        <template #confirm-btn-content>
          <v-icon left> mdi-trash-can </v-icon>Supprimer
        </template>
      </ConfirmationDialogCard>
    </v-dialog>
  </div>
</template>

<script lang="ts" setup>
import type {
  CatalogGear,
  InventoryRecordForm,
  LiteInventoryRecord,
} from "@overbookd/logistic";
import { WRITE_LOGISTIC_INVENTORY } from "@overbookd/permission";
import { formatDate } from "@overbookd/time";
import type { TableHeaders } from "~/utils/vuetify/component-props";

const inventoryStore = useInventoryStore();
const myStore = useMyStore();
const layoutStore = useLayoutStore();

const props = defineProps({
  gear: {
    type: Object as PropType<CatalogGear>,
    required: true,
  },
  records: {
    type: Array as PropType<LiteInventoryRecord[]>,
    required: true,
  },
});

const emit = defineEmits(["change"]);

const isInventoryWriter = computed<boolean>(() =>
  myStore.can(WRITE_LOGISTIC_INVENTORY),
);
const isMobile = computed<boolean>(() => layoutStore.isMobile);

const headers = computed<TableHeaders>(() => {
  const commonHeaders: NonNullable<TableHeaders> = [
    {
      title: "Lieu de stockage",
      value: "storage",
      sortable: true,
      width: "30%",
    },
    {
      title: "Quantité",
      value: "quantity",
      align: "end",
      sortable: true,
      width: "1%",
    },
    { title: "Commentaire", value: "comment" },
    {
      title: "Dernière mise à jour",
      value: "updatedAt",
      sortable: true,
      width: "1%",
      nowrap: true,
    },
  ];
  const actionsHeader = {
    title: "Actions",
    value: "actions",
    width: "1%",
    nowrap: true,
  };
  return isInventoryWriter.value
    ? [...commonHeaders, actionsHeader]
    : commonHeaders;
});

const selectedRecord = ref<LiteInventoryRecord | undefined>();
const clearSelection = () => (selectedRecord.value = undefined);

const isFormDialogOpen = ref<boolean>(false);
const openAddDialog = () => (isFormDialogOpen.value = true);
const openUpdateDialog = (record: LiteInventoryRecord) => {
  selectedRecord.value = record;
  isFormDialogOpen.value = true;
};
const closeFormDialog = () => (isFormDialogOpen.value = false);

const saveRecord = async (form: InventoryRecordForm) => {
  const gearId = props.gear.id;
  const isSaved = selectedRecord.value
    ? await inventoryStore.updateRecord(
        { gearId, storage: selectedRecord.value.storage },
        form,
      )
    : await inventoryStore.addRecord(gearId, form);
  if (!isSaved) return;
  closeFormDialog();
  emit("change");
};

const isRemoveDialogOpen = ref<boolean>(false);
const openRemoveDialog = (record: LiteInventoryRecord) => {
  selectedRecord.value = record;
  isRemoveDialogOpen.value = true;
};
const closeRemoveDialog = () => (isRemoveDialogOpen.value = false);

const removeRecord = async () => {
  if (!selectedRecord.value) return;
  const { storage } = selectedRecord.value;
  const isRemoved = await inventoryStore.removeRecord({
    gearId: props.gear.id,
    storage,
  });
  closeRemoveDialog();
  if (isRemoved) emit("change");
};
</script>

<style lang="scss" scoped>
.gear-records {
  display: flex;
  flex-direction: column;
  gap: 10px;
  max-width: 900px;
  padding: 15px;

  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 15px;
  }

  &__empty {
    opacity: 0.7;
  }

  &__table {
    overflow: hidden;
  }
}

.update-date {
  font-size: 0.8rem;
  color: gray;
}
</style>
