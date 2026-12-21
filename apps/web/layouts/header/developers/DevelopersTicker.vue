<template>
  <span
    class="developers-ticker"
    :style="{ '--name-duration': `${TICKER_NAME_DURATION_MS}ms` }"
  >
    <span
      :key="developerIndex"
      class="developers-ticker__name"
      :class="`developers-ticker__name--${animation}`"
      @animationend="showNextDeveloper"
    >
      {{ developers[developerIndex] }}
    </span>
  </span>
</template>

<script lang="ts" setup>
import { shuffle } from "@overbookd/list";
import { DEVELOPERS } from "~/utils/easter-egg/developers/developer-list";
import {
  TICKER_NAME_DURATION_MS,
  type TickerAnimation,
  pickTickerAnimation,
} from "~/utils/easter-egg/developers/developers-ticker";

const developers = shuffle(DEVELOPERS);
const developerIndex = ref<number>(0);
const animation = ref<TickerAnimation>(pickTickerAnimation());

const showNextDeveloper = () => {
  developerIndex.value = (developerIndex.value + 1) % developers.length;
  animation.value = pickTickerAnimation(animation.value);
};
</script>

<style lang="scss" scoped>
$mobile-logo-and-profile-width: 120px;

.developers-ticker {
  position: absolute;
  left: calc(100% + 4px);
  width: 290px;
  padding-left: 16px;
  overflow: hidden;
  white-space: nowrap;
  font-size: 0.9rem;
  color: rgb(var(--v-theme-on-surface));
  pointer-events: none;
  mask-image: linear-gradient(to right, black 75%, transparent 100%);
  @media screen and (max-width: $mobile-max-width) {
    inset-block: 0;
    align-content: center;
    width: calc(100vw - $mobile-logo-and-profile-width);
    background-color: rgb(var(--v-theme-surface));
    mask-image: none;
  }

  &__name {
    display: inline-block;
    animation-duration: var(--name-duration);
    animation-fill-mode: forwards;
    animation-timing-function: ease-in-out;

    &--slide {
      animation-name: ticker-slide;
    }
    &--drop {
      animation-name: ticker-drop;
    }
    &--rise {
      animation-name: ticker-rise;
    }
    &--typewriter {
      animation-name: ticker-typewriter;
      animation-timing-function: linear;
    }
    &--focus {
      animation-name: ticker-focus;
    }
    &--flip {
      animation-name: ticker-flip;
    }
    &--spread {
      animation-name: ticker-spread;
    }
    &--glitch {
      animation-name: ticker-glitch;
      animation-timing-function: linear;
    }
  }

  &::after {
    content: "";
    position: absolute;
    inset: 0 0 0 70%;
    backdrop-filter: blur(3px);
    mask-image: linear-gradient(to right, transparent, black);
  }
}

@keyframes ticker-slide {
  0% {
    opacity: 0;
    transform: translateX(-30px);
  }
  8%,
  85% {
    opacity: 1;
    transform: translateX(0);
  }
  100% {
    opacity: 0;
    transform: translateX(150px);
  }
}

@keyframes ticker-drop {
  0% {
    opacity: 0;
    transform: translateY(-120%);
  }
  6% {
    opacity: 1;
    transform: translateY(15%);
  }
  10%,
  85% {
    opacity: 1;
    transform: translateY(0);
  }
  100% {
    opacity: 0;
    transform: translateY(120%);
  }
}

@keyframes ticker-rise {
  0% {
    opacity: 0;
    transform: translateY(120%);
  }
  8%,
  85% {
    opacity: 1;
    transform: translateY(0);
  }
  100% {
    opacity: 0;
    transform: translateY(-120%);
  }
}

@keyframes ticker-typewriter {
  0% {
    clip-path: inset(0 100% 0 0);
    animation-timing-function: steps(16, end);
  }
  20%,
  80% {
    clip-path: inset(0 0 0 0);
    opacity: 1;
    animation-timing-function: steps(16, end);
  }
  98% {
    clip-path: inset(0 100% 0 0);
    opacity: 1;
  }
  100% {
    clip-path: inset(0 100% 0 0);
    opacity: 0;
  }
}

@keyframes ticker-focus {
  0% {
    opacity: 0;
    filter: blur(8px);
    transform: scale(1.4);
  }
  10%,
  85% {
    opacity: 1;
    filter: blur(0);
    transform: scale(1);
  }
  100% {
    opacity: 0;
    filter: blur(8px);
    transform: scale(0.8);
  }
}

@keyframes ticker-flip {
  0% {
    opacity: 0;
    transform: perspective(200px) rotateX(90deg);
  }
  8%,
  85% {
    opacity: 1;
    transform: perspective(200px) rotateX(0);
  }
  100% {
    opacity: 0;
    transform: perspective(200px) rotateX(-90deg);
  }
}

@keyframes ticker-spread {
  0% {
    opacity: 0;
    letter-spacing: -0.5em;
  }
  10%,
  85% {
    opacity: 1;
    letter-spacing: normal;
  }
  100% {
    opacity: 0;
    letter-spacing: 0.6em;
  }
}

@keyframes ticker-glitch {
  0%,
  1% {
    opacity: 0;
  }
  2%,
  4% {
    opacity: 1;
    transform: translateX(3px) skewX(-15deg);
    text-shadow:
      -2px 0 rgb(255, 0, 80),
      2px 0 rgb(0, 220, 255);
  }
  5%,
  6% {
    opacity: 0.3;
    transform: translateX(-4px);
  }
  7%,
  9% {
    opacity: 1;
    transform: translateX(2px) skewX(10deg);
    text-shadow:
      2px 0 rgb(255, 0, 80),
      -2px 0 rgb(0, 220, 255);
  }
  10%,
  85% {
    opacity: 1;
    transform: none;
    text-shadow: none;
  }
  86%,
  89% {
    opacity: 1;
    transform: translateX(-3px) skewX(15deg);
    text-shadow:
      -2px 0 rgb(255, 0, 80),
      2px 0 rgb(0, 220, 255);
  }
  90%,
  92% {
    opacity: 0.4;
    transform: translateX(4px);
  }
  93%,
  100% {
    opacity: 0;
  }
}
</style>
