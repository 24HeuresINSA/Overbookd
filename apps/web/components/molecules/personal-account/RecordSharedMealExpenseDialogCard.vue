<template>
  <v-form v-model="isFormValid" @submit.prevent="recordExpense">
    <DialogCard @close="close">
      <template #title> Dépense du repas </template>
      <template #subtitle>
        <h3>{{ meal.meal.date }}</h3>
      </template>
      <template #content>
        <div class="content">
          <v-textarea
            v-model="menu"
            label="Au menu 🍴"
            :rules="[required]"
            auto-grow
            hide-details="auto"
            rows="3"
          />
          <MoneyField
            v-model="amount"
            label="Coût total du repas"
            :min="1"
            :max="MAX_SHARED_MEAL_EXPENSE_AMOUNT"
            hide-details="auto"
          />
          <div v-if="meal.portionCount > 0" class="portion-cost">
            Coût d'une portion : {{ Money.cents(portionCost) }}
            <span class="portion-cost__count">
              ({{ meal.portionCount }}
              {{ pluralize("portion", meal.portionCount) }})
            </span>
          </div>
        </div>
      </template>
      <template #actions>
        <v-btn
          type="submit"
          text="Clore le repas"
          size="large"
          append-icon="mdi-cash-multiple"
          :disabled="!isFormValid"
        />
      </template>
    </DialogCard>
  </v-form>
</template>

<script lang="ts" setup>
import { Money } from "@overbookd/money";
import {
  MAX_SHARED_MEAL_EXPENSE_AMOUNT,
  SharedMealPayment,
  type RecordExpense,
  type OnGoingSharedMeal,
} from "@overbookd/personal-account";

const mealSharingStore = useMealSharingStore();

const { meal } = defineProps({
  meal: {
    type: Object as PropType<OnGoingSharedMeal>,
    required: true,
  },
});

const isFormValid = ref<boolean>(false);
const menu = ref<string>(meal.meal.menu);
const amount = ref<number>(0);

const required = (value: string) =>
  !!value.trim() || "Le menu ne peut pas être vide";

const portionCost = computed<number>(() =>
  SharedMealPayment.computeGuestAmount(amount.value, meal.portionCount, 1),
);

const emit = defineEmits(["close"]);
const close = () => emit("close");

const recordExpense = () => {
  const mealId = meal.id;
  const expense: RecordExpense = { amount: amount.value, menu: menu.value };
  mealSharingStore.recordExpense(mealId, expense);
  close();
};
</script>

<style lang="scss" scoped>
.content {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.portion-cost {
  margin-top: -10px;
  margin-bottom: 5px;
  margin-left: 12px;

  &__count {
    opacity: 0.7;
  }
}
</style>
