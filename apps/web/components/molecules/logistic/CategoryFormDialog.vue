<template>
  <v-form v-model="isFormValid" @submit.prevent="confirmCategory">
    <DialogCard @close="close">
      <template #title> {{ typeFormLabel }} une catégorie </template>
      <template #content>
        <div class="content">
          <v-text-field
            v-model="name"
            append-icon="mdi-label"
            label="Nom de la categorie"
            clearable
            outlined
            clear-icon="mdi-close-circle-outline"
            counter
            :rules="[hasNameMinLength]"
            hide-details="auto"
          />
          <SearchTeam
            v-model:team="owner"
            label="Choisis l'équipe responsable"
            hide-details
          />
          <SearchCategory
            v-model="parent"
            label="Choisis un parent"
            hide-details
          />
        </div>
      </template>
      <template #actions>
        <v-btn
          type="submit"
          color="primary"
          size="large"
          text="Sauvegarder la categorie"
          prepend-icon="mdi-checkbox-marked-circle-outline"
          :disabled="!isFormValid"
        />
      </template>
    </DialogCard>
  </v-form>
</template>

<script lang="ts" setup>
import type {
  CatalogCategory,
  CatalogCategoryTree,
  CategoryForm,
} from "@overbookd/logistic";
import type { Team } from "@overbookd/team";
import { minLength } from "~/utils/rules/input.rules";

const teamStore = useTeamStore();
const catalogStore = useCatalogStore();

const emit = defineEmits(["add", "update", "close"]);

const props = defineProps({
  category: {
    type: Object as PropType<CatalogCategoryTree | undefined>,
    default: () => undefined,
  },
});

const isFormValid = ref<boolean>(false);
const name = ref<string | null>("");
const owner = ref<Team | undefined>();
const parent = ref<CatalogCategory | undefined>();

const NAME_MIN_LENGTH = 3;
const hasNameMinLength = (value: string | null) =>
  minLength(NAME_MIN_LENGTH)(value?.trim() ?? null);

const typeFormLabel = computed<string>(() =>
  props.category ? "Modifier" : "Ajouter",
);

const clearCategory = () => {
  name.value = "";
  owner.value = undefined;
  parent.value = undefined;
};

const setCategory = async () => {
  if (!props.category) return clearCategory();

  name.value = props.category.name;
  owner.value = props.category.owner
    ? await teamStore.getTeamByCode(props.category.owner.code)
    : undefined;
  parent.value = props.category.parent
    ? await catalogStore.getCategory(props.category.parent)
    : undefined;
};
watch(() => props.category, setCategory, { immediate: true });

const close = () => emit("close");
const confirmCategory = () => {
  if (!isFormValid.value || !name.value) return;

  const category: CategoryForm = {
    name: name.value.trim(),
    owner: owner.value?.code,
    parent: parent.value?.id,
  };

  if (props.category) emit("update", { id: props.category.id, category });
  else emit("add", category);
  close();
  clearCategory();
};
</script>

<style scoped>
.content {
  display: flex;
  flex-direction: column;
  gap: 20px;
}
</style>
