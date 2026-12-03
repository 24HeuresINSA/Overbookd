<template>
  <div class="application">
    <NuxtLink class="application__link" :to="HOME_URL">
      <img
        class="logo"
        :src="`/img/logo/${logo}`"
        alt="Logo OverBookd"
        @click="onClick"
        @mouseenter="onLogoEnter"
        @mousemove="restartStillnessTimer"
        @mouseleave="onLogoLeave"
      />
      <span class="version">{{ versionString }}</span>
      <Transition name="fade">
        <DevelopersTicker v-if="isTickerVisible && !areCreditsRolling" />
      </Transition>
    </NuxtLink>
    <Teleport to="body">
      <div
        ref="blackout"
        class="blackout"
        :class="`blackout--${blackoutState}`"
        :style="{
          '--blackout-duration': `${BLACKOUT_DURATION_MS}ms`,
          '--crt-off-duration': `${CRT_OFF_DURATION_MS}ms`,
          '--switch-off-opacity': switchOffOpacity,
        }"
        @animationend.self="endSwitchOff"
      >
        <EndCredits v-if="areCreditsRolling" @finished="cancelBlackout" />
      </div>
    </Teleport>
  </div>
</template>

<script lang="ts" setup>
import { useTheme } from "vuetify";
import { HOME_URL } from "@overbookd/web-page";
import { pickRandomTheme } from "~/utils/vuetify/theme/theme.utils";
import { playJauneAudio } from "~/utils/easter-egg/jaune-audio";
import {
  BLACKOUT_DURATION_MS,
  CRT_OFF_DURATION_MS,
  type BlackoutState,
  createStillnessTimer,
  playTvTurnOffAudio,
} from "~/utils/easter-egg/developers/screen-blackout.ts";
import { TICKER_APPEAR_DELAY_MS } from "~/utils/easter-egg/developers/developers-ticker";
import DevelopersTicker from "./DevelopersTicker.vue";
import EndCredits from "./EndCredits.vue";

const TWENTY_FOUR = 24;
const FIFTY_ONE = 51;

const theme = useTheme();
const layoutStore = useLayoutStore();

const config = useRuntimeConfig();
const versionString = computed<string>(() => `v${config.public.version}`);

const counter = ref<number>(0);

const isDarkTheme = computed<boolean>(() => layoutStore.isDarkTheme);
const logo = computed<string>(() => {
  if (counter.value >= FIFTY_ONE) return "Pastis.png";
  if (counter.value >= TWENTY_FOUR) return "Ricard.png";

  if (layoutStore.isDesktop) {
    return isDarkTheme.value ? "logo_desktop_white.png" : "logo_desktop.png";
  }
  return isDarkTheme.value ? "logo_mobile_white.png" : "logo_mobile.png";
});

watch(counter, (newCounter) => {
  if (newCounter !== TWENTY_FOUR) return;
  playJauneAudio();
});

const onClick = () => {
  counter.value++;

  const currentTheme = theme.global.name.value;
  theme.change(pickRandomTheme(currentTheme));
};

const blackoutElement = useTemplateRef<HTMLDivElement>("blackout");
const blackoutState = ref<BlackoutState>("idle");
const switchOffOpacity = ref<string>("1");
const areCreditsRolling = ref<boolean>(false);
const stillnessTimer = createStillnessTimer({
  onBlackoutStart: () => (blackoutState.value = "darkening"),
  onCreditsStart: () => (areCreditsRolling.value = true),
});

const switchOffBlackout = () => {
  if (blackoutState.value !== "darkening") return;
  switchOffOpacity.value = blackoutElement.value
    ? getComputedStyle(blackoutElement.value).opacity
    : "1";
  blackoutState.value = "switching-off";
  if (areCreditsRolling.value) playTvTurnOffAudio();
};

const endSwitchOff = () => {
  if (blackoutState.value !== "switching-off") return;
  blackoutState.value = "idle";
  areCreditsRolling.value = false;
};

const restartStillnessTimer = () => {
  switchOffBlackout();
  if (!layoutStore.isDesktop) return;
  stillnessTimer.restart();
};

const cancelBlackout = () => {
  switchOffBlackout();
  stillnessTimer.stop();
};

const isTickerVisible = ref<boolean>(false);
let tickerAppearTimeout: ReturnType<typeof setTimeout> | undefined;

const hideTicker = () => {
  clearTimeout(tickerAppearTimeout);
  isTickerVisible.value = false;
};

const onLogoEnter = () => {
  if (layoutStore.isDesktop) {
    tickerAppearTimeout = setTimeout(
      () => (isTickerVisible.value = true),
      TICKER_APPEAR_DELAY_MS,
    );
  }
  restartStillnessTimer();
};

const onLogoLeave = () => {
  hideTicker();
  cancelBlackout();
};

onBeforeUnmount(() => {
  hideTicker();
  stillnessTimer.stop();
  blackoutState.value = "idle";
  areCreditsRolling.value = false;
});
</script>

<style lang="scss" scoped>
.application {
  &__link {
    position: relative;
    display: flex;
    gap: 6px;
    align-items: center;
    text-decoration: none;
    margin-left: 6px;

    .logo {
      max-width: 200px;
      max-height: 51px;
      @media screen and (max-width: $mobile-max-width) {
        max-height: 46px;
      }
    }

    .version {
      margin-top: 2px;
      font-weight: 600;
      font-size: 0.9rem;
      color: rgb(var(--v-theme-on-surface));
      @media screen and (max-width: $mobile-max-width) {
        display: none;
      }
    }
  }
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.4s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.blackout {
  position: fixed;
  inset: 0;
  z-index: 99999;
  background-color: black;
  opacity: 0;
  pointer-events: none;

  &--darkening {
    opacity: 1;
    transition: opacity var(--blackout-duration) linear;
  }

  &--switching-off {
    opacity: var(--switch-off-opacity);
    animation: crt-off var(--crt-off-duration) ease-in forwards;
  }
}

@keyframes crt-off {
  0% {
    transform: scale(1, 1);
    background-color: black;
    box-shadow: none;
  }
  45% {
    transform: scale(1, 0.004);
    background-color: white;
    box-shadow: 0 0 24px 6px white;
  }
  75% {
    transform: scale(0.15, 0.004);
    background-color: white;
    box-shadow: 0 0 24px 6px white;
  }
  100% {
    transform: scale(0, 0);
    background-color: white;
    box-shadow: 0 0 0 0 white;
  }
}
</style>
