const STILLNESS_DELAY_MS = 30000;

export const TERMINAL_COMMAND = "run comsa";
export const TERMINAL_RESPONSE = "Accès autorisé";
export const TERMINAL_TYPING_DELAY_MS = 2200;
const TERMINAL_KEY_INTERVAL_MS = 200;
export const TERMINAL_TYPING_DURATION_MS =
  TERMINAL_COMMAND.length * TERMINAL_KEY_INTERVAL_MS;
const TERMINAL_ENTER_PRESS_DELAY_MS = 800;
const TERMINAL_AFTER_ENTER_DELAY_MS = 3000;
export const TERMINAL_ENTER_AT_MS =
  TERMINAL_TYPING_DELAY_MS +
  TERMINAL_TYPING_DURATION_MS +
  TERMINAL_ENTER_PRESS_DELAY_MS;
const TERMINAL_DURATION_MS =
  TERMINAL_ENTER_AT_MS + TERMINAL_AFTER_ENTER_DELAY_MS;

export const MATRIX_DURATION_MS = 10000;

export const CREDITS_SPEED_PX_PER_S = 100;
export const CRT_OFF_DURATION_MS = 600;

const MATRIX_START_DELAY_MS = STILLNESS_DELAY_MS + TERMINAL_DURATION_MS;
const CREDITS_START_DELAY_MS = MATRIX_START_DELAY_MS + MATRIX_DURATION_MS;

type SequenceSteps = {
  onTerminalStart: () => void;
  onMatrixStart: () => void;
  onCreditsStart: () => void;
};

export function createStillnessTimer({
  onTerminalStart,
  onMatrixStart,
  onCreditsStart,
}: SequenceSteps) {
  let timeouts: ReturnType<typeof setTimeout>[] = [];

  const stop = () => {
    timeouts.forEach(clearTimeout);
    timeouts = [];
  };

  const restart = () => {
    stop();
    timeouts = [
      setTimeout(onTerminalStart, STILLNESS_DELAY_MS),
      setTimeout(onMatrixStart, MATRIX_START_DELAY_MS),
      setTimeout(onCreditsStart, CREDITS_START_DELAY_MS),
    ];
  };

  return { restart, stop };
}
