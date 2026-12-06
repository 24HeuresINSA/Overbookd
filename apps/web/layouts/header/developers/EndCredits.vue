<template>
  <div ref="credits" class="end-credits">
    <canvas ref="fireworks" class="end-credits__fireworks" />
    <div
      ref="content"
      class="end-credits__content"
      :class="{ 'end-credits__content--rolling': rollDuration }"
      :style="{ '--credits-duration': `${rollDuration}s` }"
      @animationend.self="fireworksShow?.launchFinale()"
    >
      <h2 class="end-credits__title">Membres de la ComSa</h2>
      <section
        v-for="edition in EDITIONS"
        :key="edition.title"
        class="end-credits__edition"
      >
        <h3 class="end-credits__edition-title">{{ edition.title }}</h3>
        <p
          v-for="name in edition.veterans"
          :key="name"
          class="end-credits__name"
        >
          {{ name }}
        </p>
        <p
          v-for="name in edition.newcomers"
          :key="name"
          class="end-credits__name"
        >
          {{ name }}
          <span class="end-credits__new-badge">New</span>
        </p>
      </section>
      <p class="end-credits__forgotten">
        Et celles et ceux qui ont été oublié·e·s...
      </p>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { CREDITS_SPEED_PX_PER_S } from "~/utils/easter-egg/developers/credits-sequence";
import { playCreditsMusic } from "~/utils/easter-egg/developers/credits-sounds";
import { EDITIONS } from "~/utils/easter-egg/developers/developer-list";
import {
  type Fireworks,
  startFireworks,
} from "~/utils/easter-egg/developers/fireworks";

const emit = defineEmits<{ finished: [] }>();

const fireworks = useTemplateRef<HTMLCanvasElement>("fireworks");
const fireworksShow = shallowRef<Fireworks>();

const credits = useTemplateRef<HTMLDivElement>("credits");
const content = useTemplateRef<HTMLDivElement>("content");
const rollDuration = ref<number>();

const creditsMusic = playCreditsMusic();

const finish = () => {
  creditsMusic.fadeOut();
  emit("finished");
};

onMounted(() => {
  if (credits.value && content.value) {
    const rollDistance =
      content.value.offsetHeight + credits.value.offsetHeight;
    rollDuration.value = rollDistance / CREDITS_SPEED_PX_PER_S;
  }
  if (!fireworks.value) return;
  fireworksShow.value = startFireworks(fireworks.value, finish);
});

onBeforeUnmount(() => {
  fireworksShow.value?.stop();
  creditsMusic.stop();
});
</script>

<style lang="scss" scoped>
.end-credits {
  position: absolute;
  inset: 0;
  overflow: hidden;
  color: white;
  text-align: center;

  &__fireworks {
    position: absolute;
    inset: 0;
  }

  &__content {
    position: absolute;
    width: 100%;
    top: 100%;

    &--rolling {
      animation: roll-credits var(--credits-duration) linear forwards;
    }
  }

  &__title {
    font-size: 1.2rem;
    font-weight: 400;
    text-transform: uppercase;
    letter-spacing: 0.2em;
    opacity: 0.7;
    margin-bottom: 64px;
  }

  &__edition {
    margin-bottom: 64px;
  }

  &__edition-title {
    font-size: 0.9rem;
    font-weight: 400;
    text-transform: uppercase;
    letter-spacing: 0.15em;
    opacity: 0.6;
    margin-bottom: 20px;
  }

  &__name {
    font-size: 1.6rem;
    font-weight: 600;
    margin: 0 0 24px;
  }

  &__forgotten {
    font-size: 1rem;
    font-style: italic;
    opacity: 0.6;
  }

  &__new-badge {
    display: inline-block;
    vertical-align: middle;
    margin-left: 8px;
    padding: 2px 8px;
    border-radius: 999px;
    background-color: white;
    color: black;
    font-size: 0.7rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.1em;
  }
}

@keyframes roll-credits {
  from {
    transform: translateY(0);
  }
  to {
    transform: translateY(calc(-100% - 100vh));
  }
}
</style>
