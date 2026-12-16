<template>
  <v-avatar
    v-if="logo"
    :image="logo"
    :size="size"
    rounded="0"
    class="edition-logo"
  />
  <v-avatar v-else :size="size" color="primary" class="edition-logo">
    <span
      class="edition-logo__number"
      :style="{ fontSize: `${size * 0.4}px` }"
      >{{ edition }}</span
    >
  </v-avatar>
</template>

<script lang="ts" setup>
const props = defineProps({
  edition: {
    type: Number,
    required: true,
  },
  size: {
    type: Number,
    default: 28,
  },
});

const editionStore = useEditionStore();
const logo = computed<string | undefined>(
  () => editionStore.logos[props.edition],
);
</script>

<style scoped>
.edition-logo__number {
  font-weight: 700;
}
</style>
