<template>
  <Teleport to="body">
    <div
      class="credits-sequence"
      :class="[
        `credits-sequence--${state}`,
        { 'credits-sequence--credits': areCreditsRolling },
      ]"
      :style="{ '--crt-off-duration': `${CRT_OFF_DURATION_MS}ms` }"
      @animationend.self="endSwitchOff"
    >
      <EndCredits v-if="areCreditsRolling" @finished="cancel" />
      <template v-else-if="state !== IDLE">
        <HackingTerminal />
        <MatrixRain v-if="isMatrixRaining" />
      </template>
    </div>
  </Teleport>
</template>

<script lang="ts" setup>
import {
  CRT_OFF_DURATION_MS,
  createStillnessTimer,
} from "~/utils/easter-egg/developers/credits-sequence";
import {
  playCreditsMusic,
  playTvTurnOff,
} from "~/utils/easter-egg/developers/credits-sounds";
import type { SoundPlayer } from "~/utils/easter-egg/developers/sound-player";
import EndCredits from "./EndCredits.vue";
import HackingTerminal from "./HackingTerminal.vue";
import MatrixRain from "./MatrixRain.vue";

const IDLE = "idle";
const RUNNING = "running";
const SWITCHING_OFF = "switching-off";

type SequenceState = typeof IDLE | typeof RUNNING | typeof SWITCHING_OFF;

const state = ref<SequenceState>(IDLE);
const isMatrixRaining = ref<boolean>(false);
const areCreditsRolling = ref<boolean>(false);
const creditsMusic = shallowRef<SoundPlayer>();

const stillnessTimer = createStillnessTimer({
  onTerminalStart: () => (state.value = RUNNING),
  onMatrixStart: () => (isMatrixRaining.value = true),
  onCreditsStart: () => {
    areCreditsRolling.value = true;
    creditsMusic.value = playCreditsMusic();
  },
});

const switchOff = () => {
  if (state.value !== RUNNING) return;
  state.value = SWITCHING_OFF;
  creditsMusic.value?.stop();
  playTvTurnOff();
};

const endSwitchOff = () => {
  if (state.value !== SWITCHING_OFF) return;
  state.value = IDLE;
  isMatrixRaining.value = false;
  areCreditsRolling.value = false;
};

const restart = () => {
  switchOff();
  stillnessTimer.restart();
};

const cancel = () => {
  switchOff();
  stillnessTimer.stop();
};

onBeforeUnmount(() => {
  stillnessTimer.stop();
  creditsMusic.value?.stop();
});

defineExpose({ restart, cancel, areCreditsRolling });
</script>

<style lang="scss" scoped>
.credits-sequence {
  position: fixed;
  inset: 0;
  z-index: 99999;
  opacity: 0;
  pointer-events: none;

  &--running {
    opacity: 1;
  }

  &--running,
  &--switching-off {
    @media screen and (max-width: $mobile-max-width) {
      pointer-events: auto;
    }
  }

  &--credits {
    background-color: black;
  }

  &--switching-off {
    opacity: 1;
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
