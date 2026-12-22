<template>
  <div class="application">
    <NuxtLink class="application__link" :to="HOME_URL">
      <img
        class="logo"
        :src="`/img/logo/${logo}`"
        alt="Logo OverBookd"
        @click="onClick"
        v-on="logoTriggers"
      />
      <span class="version">{{ versionString }}</span>
      <Transition name="fade">
        <DevelopersTicker
          v-if="isTickerVisible && !creditsSequence?.areCreditsRolling"
        />
      </Transition>
    </NuxtLink>
    <CreditsSequence ref="creditsSequence" />
  </div>
</template>

<script lang="ts" setup>
import { HOME_URL } from "@overbookd/web-page";
import { useEventListener, useTimeoutFn } from "@vueuse/core";
import { useTheme } from "vuetify";
import { TICKER_APPEAR_DELAY_MS } from "~/utils/easter-egg/developers/developers-ticker";
import { playJauneAudio } from "~/utils/easter-egg/jaune-audio";
import { pickRandomTheme } from "~/utils/vuetify/theme/theme.utils";
import CreditsSequence from "./developers/CreditsSequence.vue";
import DevelopersTicker from "./developers/DevelopersTicker.vue";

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

  if (layoutStore.isMobile) startDevelopersShow();
};

const creditsSequence = useTemplateRef("creditsSequence");

const isTickerVisible = ref<boolean>(false);
const tickerAppearTimeout = useTimeoutFn(
  () => (isTickerVisible.value = true),
  TICKER_APPEAR_DELAY_MS,
  { immediate: false },
);

const startDevelopersShow = () => {
  tickerAppearTimeout.start();
  creditsSequence.value?.restart();
};

const stopDevelopersShow = () => {
  tickerAppearTimeout.stop();
  isTickerVisible.value = false;
  creditsSequence.value?.cancel();
};

const desktopTriggers = {
  mouseenter: () => tickerAppearTimeout.start(),
  mousemove: () => creditsSequence.value?.restart(),
  mouseleave: stopDevelopersShow,
};
const logoTriggers = computed(() =>
  layoutStore.isDesktop ? desktopTriggers : {},
);

const touchTarget = computed<Window | null>(() =>
  layoutStore.isMobile ? window : null,
);
useEventListener(touchTarget, "pointerdown", stopDevelopersShow, {
  capture: true,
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
</style>
