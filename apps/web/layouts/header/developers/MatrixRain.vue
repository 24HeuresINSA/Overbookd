<template>
  <canvas ref="canvas" class="matrix-rain" />
</template>

<script lang="ts" setup>
import { MATRIX_DURATION_MS } from "~/utils/easter-egg/developers/credits-sequence";
import { playMatrixRain } from "~/utils/easter-egg/developers/matrix-rain-sound";
import {
  type MatrixRain,
  startMatrixRain,
} from "~/utils/easter-egg/developers/matrix-rain";

const canvas = useTemplateRef<HTMLCanvasElement>("canvas");
const matrixRain = shallowRef<MatrixRain>();

const stopMatrixRainSound = playMatrixRain();

onMounted(() => {
  if (!canvas.value) return;
  matrixRain.value = startMatrixRain(canvas.value, MATRIX_DURATION_MS);
});

onBeforeUnmount(() => {
  matrixRain.value?.stop();
  stopMatrixRainSound();
});
</script>

<style lang="scss" scoped>
.matrix-rain {
  position: absolute;
  inset: 0;
}
</style>
