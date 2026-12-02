<template>
  <v-card class="meal">
    <v-btn
      class="close-btn"
      icon="mdi-close"
      variant="flat"
      aria-label="Fermer"
      title="Fermer"
      density="compact"
      @click="close"
    />

    <v-card-item class="meal__header">
      <template #prepend>
        <div class="chef-avatar" title="Chef·fe">
          <UserAvatar :picture="meal.chef.profilePicture" :size="52" />
          <v-icon icon="mdi-chef-hat" class="chef-avatar__hat" />
        </div>
      </template>
      <v-card-title class="meal__date">
        {{ meal.meal.date }}
      </v-card-title>
      <v-card-subtitle class="meal__chef">
        <span>Chef·fe : {{ meal.chef.name }}</span>
      </v-card-subtitle>
    </v-card-item>

    <v-card-text class="meal__content">
      <div class="meal__column">
        <div class="meal__menu">
          <h4 class="meal__section-title">
            <v-icon icon="mdi-silverware" size="small" /> Au menu
          </h4>
          <v-textarea
            :model-value="meal.meal.menu"
            readonly
            hide-details
            auto-grow
            rows="3"
          />
        </div>

        <div class="meal__expense">
          <h4 class="meal__section-title">
            <v-icon icon="mdi-cash-multiple" size="small" /> Dépenses
          </h4>
          <p class="ml-3">
            Coût total du repas : {{ Money.cents(meal.expense.amount) }}
          </p>
          <p class="ml-3">
            Coût d'une portion : {{ Money.cents(portionCost) }}
          </p>
        </div>
      </div>

      <div class="meal__guests">
        <h4 class="meal__section-title">
          <v-icon icon="mdi-account-group" size="small" />
          {{ meal.shotguns.length }}
          {{ pluralize("convive", meal.shotguns.length) }} ·
          {{ meal.portionCount }}
          {{ pluralize("portion", meal.portionCount) }}
          <template v-if="myPortionCount > 0">
            (dont {{ myPortionCount }}
            {{ pluralize("portion", myPortionCount) }} pour moi)
          </template>
        </h4>
        <v-list density="compact" class="meal__guest-list">
          <v-list-item
            v-for="guest in meal.shotguns"
            :key="guest.id"
            rounded="lg"
            class="meal__guest"
          >
            <template #prepend>
              <UserAvatar :picture="guest.profilePicture" />
            </template>
            <v-list-item-title>{{ guest.name }}</v-list-item-title>
            <template #append>
              <span v-if="guest.portions > 1" class="meal__portions">
                ×{{ guest.portions }}
              </span>
            </template>
          </v-list-item>
        </v-list>
      </div>
    </v-card-text>
  </v-card>
</template>

<script lang="ts" setup>
import { Money } from "@overbookd/money";
import {
  OnGoingSharedMealBuilder,
  SharedMealPayment,
  type Adherent,
  type PastSharedMeal,
} from "@overbookd/personal-account";
import { nicknameOrName } from "@overbookd/user";

const myStore = useMyStore();

const { meal } = defineProps({
  meal: {
    type: Object as PropType<PastSharedMeal>,
    required: true,
  },
});

const portionCost = computed<number>(() =>
  SharedMealPayment.computeGuestAmount(
    meal.expense.amount,
    meal.portionCount,
    1,
  ),
);

const me = computed<Adherent>(() => {
  const loggedUser = myStore.loggedUser;
  if (!loggedUser) return { id: 0, name: "" };
  const { id, ...me } = loggedUser;
  return { id, name: nicknameOrName(me) };
});

const builder = computed<OnGoingSharedMealBuilder>(() =>
  OnGoingSharedMealBuilder.build(meal),
);
const myPortionCount = computed<number>(() =>
  builder.value.getShotgunCount(me.value.id),
);

const emit = defineEmits(["close"]);
const close = () => emit("close");
</script>

<style lang="scss" scoped>
.meal {
  display: flex;
  flex-direction: column;

  &__header {
    padding-right: 60px;
  }

  &__date {
    font-weight: 600;
    white-space: normal;
    text-transform: capitalize;
  }

  &__chef {
    margin-top: 4px;
    font-size: 1rem;
    font-weight: 500;
    opacity: 0.85;
  }

  &__content {
    display: grid;
    grid-template-columns: 1fr 1fr;
    align-items: center;
    gap: 14px 24px;
    overflow-y: auto;

    @media screen and (max-width: $mobile-max-width) {
      grid-template-columns: 1fr;
    }
  }

  &__column {
    display: flex;
    flex-direction: column;
    gap: 14px;
  }

  &__section-title {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 1rem;
    font-weight: 500;
    color: rgb(var(--v-theme-secondary));
  }

  &__menu,
  &__expense {
    .meal__section-title {
      margin-bottom: 6px;
    }
  }

  &__guest-list {
    margin-top: 6px;
    padding: 0;
    max-height: 400px;
    overflow-y: auto;
    background: transparent;
  }

  &__guest {
    transition: background-color 0.2s;
    &:hover {
      background-color: rgba(var(--v-theme-secondary), 0.15);
    }
  }

  &__portions {
    font-weight: 600;
    margin-right: 4px;
  }
}

.close-btn {
  position: absolute;
  top: 15px;
  right: 15px;
}

.chef-avatar {
  position: relative;
  margin-top: 10px;

  &__hat {
    position: absolute;
    top: -17px;
    left: 50%;
    transform: translateX(-50%);
    font-size: 30px;
    color: $dark-24h;
    filter: drop-shadow(0 0 1px $white);
  }
}
</style>
