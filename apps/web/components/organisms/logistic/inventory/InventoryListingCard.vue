<template>
  <v-card>
    <v-card-text>
      <div class="listing-header">
        <GearFilter
          v-model:search="filters.search"
          v-model:category="filters.category"
          v-model:team="filters.team"
          @update:options="updateGearSearchOptions"
        >
          <template #additional-filters>
            <v-autocomplete
              v-model="storage"
              :items="storages"
              item-title="name"
              item-value="slug"
              label="Lieu de stockage"
              hide-details
              clearable
              hide-selected
              :custom-filter="slugifiedFilter"
              no-data-text="Aucun lieu correspondant"
            />
          </template>
        </GearFilter>
        <div class="listing-header__actions">
          <v-btn
            v-if="isInventoryWriter"
            text="Ajouter un matos"
            prepend-icon="mdi-plus"
            color="primary"
            @click="openCreateGearDialog"
          />
          <v-btn
            text="Catégories"
            prepend-icon="mdi-file-tree"
            color="secondary"
            @click="openCategoriesDialog"
          />
          <v-btn
            text="Lieux de stockage"
            prepend-icon="mdi-warehouse"
            color="secondary"
            @click="openStoragesDialog"
          />
          <v-btn
            v-if="isInventoryWriter"
            text="Exporter"
            prepend-icon="mdi-export"
            color="secondary"
            class="desktop-only"
            @click="exportInventoryCSV"
          />
        </div>
      </div>

      <v-data-table
        :headers="headers"
        :items="groupedRecords"
        item-value="gear.id"
        :loading="loading"
        loading-text="Chargement de l'inventaire..."
        no-data-text="Aucun matos trouvé"
        :mobile="isMobile"
        show-expand
        expand-on-click
      >
        <template #item.gear.isPonctualUsage="{ item }">
          <v-icon
            v-if="item.gear.isPonctualUsage"
            icon="mdi-check-circle"
            aria-label="Est du matos d'appoint"
            title="Est du matos d'appoint"
          />
        </template>

        <template #item.gear.isConsumable="{ item }">
          <v-icon
            v-if="item.gear.isConsumable"
            icon="mdi-check-circle"
            aria-label="Est du matos consommable"
            title="Est du matos consommable"
          />
        </template>

        <template #item.category="{ item }">
          <div v-if="item.gear.category" class="category-details">
            <span>{{ item.gear.category.name }}</span>
            <span class="category-details__path">
              {{ item.gear.category.path }}
            </span>
          </div>
        </template>

        <template #item.quantity="{ item }">
          {{ item.quantity }}
          <span v-if="item.quantity !== item.totalQuantity">
            (total {{ item.totalQuantity }})
          </span>
        </template>

        <template #item.actions="{ item }">
          <v-btn
            icon="mdi-pencil"
            aria-label="Éditer le matos"
            title="Éditer le matos"
            size="small"
            variant="flat"
            @click.stop="openUpdateGearDialog(item)"
          />
          <v-btn
            icon="mdi-trash-can"
            aria-label="Supprimer le matos"
            title="Supprimer le matos"
            size="small"
            variant="flat"
            @click.stop="openDeleteGearDialog(item)"
          />
        </template>

        <template #expanded-row="{ item, columns }">
          <tr>
            <td :colspan="columns.length" class="stock-details">
              <GearInventoryRecords
                :gear="item.gear"
                :records="item.records"
                @change="fetchInventory"
              />
            </td>
          </tr>
        </template>
      </v-data-table>
    </v-card-text>

    <v-dialog
      v-model="isUpsertGearDialogOpen"
      width="600"
      @after-leave="clearSelection"
    >
      <CatalogGearFormDialogCard
        :gear="selectedGroupedRecord?.gear"
        @saved="fetchInventory"
        @close="closeUpsertGearDialog"
      />
    </v-dialog>

    <v-dialog
      v-model="isDeleteGearDialogOpen"
      width="600"
      @after-leave="clearSelection"
    >
      <ConfirmationDialogCard
        confirm-color="error"
        @close="closeDeleteGearDialog"
        @confirm="deleteGear"
      >
        <template #title>Suppression du matos</template>
        <template #content>
          Tu es sur le point de supprimer
          <strong>{{ selectedGroupedRecord?.gear.name }}</strong>
          du catalogue.
          <template v-if="selectedGroupedRecord?.records.length">
            Son stock (<strong>{{
              selectedGroupedRecord.totalQuantity
            }}</strong>
            au total) sera supprimé aussi.
          </template>
          Tu devrais vérifier que ce matos n'est pas utilisé quelque part avant
          de faire ça.
        </template>
        <template #confirm-btn-content>
          <v-icon left> mdi-trash-can </v-icon>Supprimer
        </template>
      </ConfirmationDialogCard>
    </v-dialog>

    <v-dialog v-model="isCategoriesDialogOpen" width="600">
      <CategoriesDialogCard
        @updated="fetchInventory"
        @close="closeCategoriesDialog"
      />
    </v-dialog>

    <v-dialog v-model="isStoragesDialogOpen" width="600">
      <StoragesDialogCard
        @updated="refreshAfterStoragesUpdate"
        @close="closeStoragesDialog"
      />
    </v-dialog>
  </v-card>
</template>

<script lang="ts" setup>
import { CSVBuilder } from "@overbookd/csv";
import type {
  GearSearchOptions,
  InventoryGroupedRecord,
  InventoryRecordSearchOptions,
  InventoryStorage,
} from "@overbookd/logistic";
import { WRITE_LOGISTIC_INVENTORY } from "@overbookd/permission";
import { booleanToReadableString } from "~/utils/file/csv.utils";
import { downloadCsv } from "~/utils/file/download.utils";
import type { FilterGear } from "~/utils/logistic/filter-gear";
import { slugifiedFilter } from "~/utils/search/search.utils";
import type { TableHeaders } from "~/utils/vuetify/component-props";

const inventoryStore = useInventoryStore();
const catalogGearStore = useCatalogGearStore();
const myStore = useMyStore();
const layoutStore = useLayoutStore();

const isInventoryWriter = computed<boolean>(() =>
  myStore.can(WRITE_LOGISTIC_INVENTORY),
);
const isMobile = computed<boolean>(() => layoutStore.isMobile);

const headers = computed<TableHeaders>(() => {
  const commonHeaders: NonNullable<TableHeaders> = [
    { title: "Matos", value: "gear.name", sortable: true, width: "25%" },
    { title: "Référence", value: "gear.code", sortable: true },
    {
      title: "Matos d'appoint",
      value: "gear.isPonctualUsage",
      align: "center",
      sortable: true,
    },
    {
      title: "Matos consommable",
      value: "gear.isConsumable",
      align: "center",
      sortable: true,
    },
    { title: "Catégorie", value: "category", width: "20%" },
    { title: "Quantité", value: "quantity", sortable: true },
  ];
  const actionsHeader = { title: "Actions", value: "actions", nowrap: true };
  return isInventoryWriter.value
    ? [...commonHeaders, actionsHeader]
    : commonHeaders;
});

const groupedRecords = computed<InventoryGroupedRecord[]>(
  () => inventoryStore.groupedRecords,
);
const storages = computed<InventoryStorage[]>(() => inventoryStore.storages);

const filters = reactive<FilterGear>({
  search: "",
  category: undefined,
  team: undefined,
});
const gearSearchOptions = ref<GearSearchOptions>({});
const updateGearSearchOptions = (searchOptions: GearSearchOptions) =>
  (gearSearchOptions.value = searchOptions);

const storage = ref<string | undefined>(undefined);

const searchOptions = computed<InventoryRecordSearchOptions>(() => {
  const potentialStorage = storage.value ? { storage: storage.value } : {};
  return { ...gearSearchOptions.value, ...potentialStorage };
});

const loading = ref<boolean>(false);
const fetchInventory = async () => {
  loading.value = true;
  await inventoryStore.fetchGroupedRecords(searchOptions.value);
  loading.value = false;
};
watch(searchOptions, fetchInventory, { immediate: true });
inventoryStore.fetchStorages();

const refreshAfterStoragesUpdate = () => {
  const isSearchedStorageMissing =
    storage.value && !storages.value.some(({ slug }) => slug === storage.value);
  if (!isSearchedStorageMissing) return fetchInventory();
  storage.value = undefined;
};

const selectedGroupedRecord = ref<InventoryGroupedRecord | undefined>();
const clearSelection = () => (selectedGroupedRecord.value = undefined);

const isUpsertGearDialogOpen = ref<boolean>(false);
const openCreateGearDialog = () => (isUpsertGearDialogOpen.value = true);
const openUpdateGearDialog = (groupedRecord: InventoryGroupedRecord) => {
  selectedGroupedRecord.value = groupedRecord;
  isUpsertGearDialogOpen.value = true;
};
const closeUpsertGearDialog = () => (isUpsertGearDialogOpen.value = false);

const isDeleteGearDialogOpen = ref<boolean>(false);
const openDeleteGearDialog = (groupedRecord: InventoryGroupedRecord) => {
  selectedGroupedRecord.value = groupedRecord;
  isDeleteGearDialogOpen.value = true;
};
const closeDeleteGearDialog = () => (isDeleteGearDialogOpen.value = false);
const deleteGear = async () => {
  if (!selectedGroupedRecord.value) return;
  await catalogGearStore.deleteGear(selectedGroupedRecord.value.gear);
  closeDeleteGearDialog();
  await fetchInventory();
};

const isCategoriesDialogOpen = ref<boolean>(false);
const openCategoriesDialog = () => (isCategoriesDialogOpen.value = true);
const closeCategoriesDialog = () => (isCategoriesDialogOpen.value = false);

const isStoragesDialogOpen = ref<boolean>(false);
const openStoragesDialog = () => (isStoragesDialogOpen.value = true);
const closeStoragesDialog = () => (isStoragesDialogOpen.value = false);

const exportInventoryCSV = () => {
  const csv = CSVBuilder.from(
    groupedRecords.value.map(({ gear, quantity }) => ({
      ...gear,
      category: gear.category ?? { name: "", path: "" },
      isConsumable: booleanToReadableString(gear.isConsumable),
      isPonctualUsage: booleanToReadableString(gear.isPonctualUsage),
      quantity,
    })),
  )
    .select([
      "code",
      "category.name",
      "category.path",
      "name",
      "isConsumable",
      "isPonctualUsage",
      "quantity",
    ])
    .translate([
      ["code", "Référence"],
      ["category.name", "Catégorie"],
      ["category.path", "Catégorie complète"],
      ["name", "Materiel"],
      ["isConsumable", "Consommable"],
      ["isPonctualUsage", "Appoint"],
      ["quantity", "Quantité"],
    ])
    .build();

  downloadCsv("inventaire", csv);
};
</script>

<style lang="scss" scoped>
.listing-header {
  display: flex;
  flex-direction: column;
  gap: 15px;
  margin-bottom: 15px;
  &__actions {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: 15px;
  }
}

.stock-details {
  background-color: rgba(var(--v-theme-on-surface), 0.05);
}

.category-details {
  display: flex;
  flex-direction: column;
  gap: 1px;
  &__path {
    font-size: 0.8rem;
    color: gray;
  }
}
</style>
