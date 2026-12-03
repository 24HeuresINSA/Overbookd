export const BLACKOUT_START_DELAY_MS = 30000;
export const BLACKOUT_DURATION_MS = 15000;
export const CREDITS_START_DELAY_MS =
  BLACKOUT_START_DELAY_MS + BLACKOUT_DURATION_MS;
export const CREDITS_SPEED_PX_PER_S = 100;
export const CRT_OFF_DURATION_MS = 600;

export type BlackoutState = "idle" | "darkening" | "switching-off";

type StillnessCallbacks = {
  onBlackoutStart: () => void;
  onCreditsStart: () => void;
};

export function createStillnessTimer({
  onBlackoutStart,
  onCreditsStart,
}: StillnessCallbacks) {
  let timeouts: ReturnType<typeof setTimeout>[] = [];

  const stop = () => {
    timeouts.forEach(clearTimeout);
    timeouts = [];
  };

  const restart = () => {
    stop();
    timeouts = [
      setTimeout(onBlackoutStart, BLACKOUT_START_DELAY_MS),
      setTimeout(onCreditsStart, CREDITS_START_DELAY_MS),
    ];
  };

  return { restart, stop };
}
