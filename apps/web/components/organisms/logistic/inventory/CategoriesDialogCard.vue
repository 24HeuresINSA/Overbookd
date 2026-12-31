<template>
  <DialogCard :without-actions="!isInventoryWriter" @close="close">
    <template #title>Catégories</template>
    <template #content>
      <v-treeview
        :items="categories"
        item-children="subCategories"
        density="compact"
      >
        <template #title="{ item }">
          {{ item.name }}
          <v-btn
            v-show="isInventoryWriter"
            icon="mdi-pencil"
            aria-label="Éditer la catégorie"
            title="Éditer la catégorie"
            size="small"
            variant="flat"
            @click="openEditCategoryFormDialog(item)"
          />
          <v-btn
            v-show="isInventoryWriter"
            icon="mdi-trash-can"
            aria-label="Supprimer la catégorie"
            title="Supprimer la catégorie"
            size="small"
            variant="flat"
            @click="openCategoryRemovalConfirmationDialog(item)"
          />
        </template>
      </v-treeview>

      <v-dialog v-model="isCategoryFormDialogOpen" width="500">
        <CategoryFormDialog
          :category="selectedCategory"
          @add="addCategory"
          @update="updateCategory"
          @close="closeCategoryFormDialog"
        />
      </v-dialog>

      <v-dialog v-model="isCategoryRemovalConfirmationDialogOpen" width="500">
        <ConfirmationDialogCard
          confirm-color="error"
          @confirm="removeCategory"
          @close="closeCategoryRemovalConfirmationDialog"
        >
          <template #title> Supprimer une catégorie </template>
          <template #content>
            Tu es sur le point de supprimer la catégorie
            <strong>{{ selectedCategory?.name }}</strong>
          </template>
        </ConfirmationDialogCard>
      </v-dialog>
    </template>
    <template #actions>
      <v-btn
        color="primary"
        size="large"
        text="Ajouter une catégorie"
        prepend-icon="mdi-plus"
        @click="openNewCategoryFormDialog"
      />
    </template>
  </DialogCard>
</template>

<script lang="ts" setup>
import type { CatalogCategoryTree, CategoryForm } from "@overbookd/logistic";
import { WRITE_LOGISTIC_INVENTORY } from "@overbookd/permission";

const emit = defineEmits(["updated", "close"]);
const close = () => emit("close");

const catalogStore = useCatalogStore();
const myStore = useMyStore();

catalogStore.fetchCategoryTree();
const categories = computed<CatalogCategoryTree[]>(
  () => catalogStore.categoryTree,
);

const isInventoryWriter = computed<boolean>(() =>
  myStore.can(WRITE_LOGISTIC_INVENTORY),
);

const selectedCategory = ref<CatalogCategoryTree | undefined>();

const isCategoryFormDialogOpen = ref<boolean>(false);
const openNewCategoryFormDialog = () => {
  selectedCategory.value = undefined;
  isCategoryFormDialogOpen.value = true;
};
const openEditCategoryFormDialog = (category: CatalogCategoryTree) => {
  selectedCategory.value = category;
  isCategoryFormDialogOpen.value = true;
};
const addCategory = async (category: CategoryForm) => {
  await catalogStore.addCategory(category);
  emit("updated");
};
type UpdateCategory = { id: number; category: CategoryForm };
const updateCategory = async ({ id, category }: UpdateCategory) => {
  await catalogStore.updateCategory(id, category);
  emit("updated");
};
const closeCategoryFormDialog = () => {
  isCategoryFormDialogOpen.value = false;
};

const isCategoryRemovalConfirmationDialogOpen = ref<boolean>(false);
const openCategoryRemovalConfirmationDialog = (
  category: CatalogCategoryTree,
) => {
  selectedCategory.value = category;
  isCategoryRemovalConfirmationDialogOpen.value = true;
};
const removeCategory = async () => {
  if (!selectedCategory.value) return;
  await catalogStore.removeCategory(selectedCategory.value);
  closeCategoryRemovalConfirmationDialog();
  emit("updated");
};
const closeCategoryRemovalConfirmationDialog = () => {
  isCategoryRemovalConfirmationDialogOpen.value = false;
};
</script>
