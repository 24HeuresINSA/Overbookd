<template>
  <div
    class="hacking-terminal"
    :style="{
      '--command-length': TERMINAL_COMMAND.length,
      '--typing-delay': `${TERMINAL_TYPING_DELAY_MS}ms`,
      '--typing-duration': `${TERMINAL_TYPING_DURATION_MS}ms`,
      '--enter-at': `${TERMINAL_ENTER_AT_MS}ms`,
    }"
  >
    <div class="hacking-terminal__line">
      <span>&gt;</span>
      <span class="hacking-terminal__command">{{ TERMINAL_COMMAND }}</span>
      <span class="hacking-terminal__cursor hacking-terminal__cursor--typing" />
    </div>
    <div class="hacking-terminal__line hacking-terminal__line--response">
      <span>{{ TERMINAL_RESPONSE }}</span>
    </div>
  </div>
</template>

<script lang="ts" setup>
import {
  TERMINAL_COMMAND,
  TERMINAL_ENTER_AT_MS,
  TERMINAL_RESPONSE,
  TERMINAL_TYPING_DELAY_MS,
  TERMINAL_TYPING_DURATION_MS,
} from "~/utils/easter-egg/developers/credits-sequence";
import { scheduleKeyboardTyping } from "~/utils/easter-egg/developers/credits-sounds";

const stopKeyboardTyping = scheduleKeyboardTyping();
onBeforeUnmount(stopKeyboardTyping);
</script>

<style lang="scss" scoped>
.hacking-terminal {
  position: absolute;
  top: 0;
  left: 0;
  padding: 8px 12px;
  background-color: black;
  color: #00ff41;
  font-family: monospace;
  font-size: 1.1rem;
  white-space: pre;

  &__line {
    display: flex;
    align-items: center;
    gap: 1ch;
    height: 1.4em;

    &--response {
      visibility: hidden;
      animation: show 0s var(--enter-at) forwards;
    }
  }

  &__command {
    display: inline-block;
    overflow: hidden;
    width: 0;
    animation: type-command var(--typing-duration)
      steps(var(--command-length), end) var(--typing-delay) forwards;
  }

  &__cursor {
    display: inline-block;
    width: 1ch;
    height: 1.2em;
    margin-left: -1ch;
    background-color: currentColor;

    &--typing {
      animation:
        blink-cursor 1s steps(1, end) infinite,
        hide 0s var(--enter-at) forwards;
    }
  }
}

@keyframes type-command {
  to {
    width: calc(var(--command-length) * 1ch);
  }
}

@keyframes blink-cursor {
  50% {
    opacity: 0;
  }
}

@keyframes show {
  to {
    visibility: visible;
  }
}

@keyframes hide {
  to {
    visibility: hidden;
  }
}
</style>
