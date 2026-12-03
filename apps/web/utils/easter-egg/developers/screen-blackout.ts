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

const TV_TURN_OFF_AUDIO = "/audio/tv-turn-off.m4a";
const TV_TURN_OFF_VOLUME = 0.3;

export function playTvTurnOffAudio() {
  const audio = new Audio(TV_TURN_OFF_AUDIO);
  audio.volume = TV_TURN_OFF_VOLUME;
  audio.play().catch(() => {});
}

const CREDITS_MUSIC_AUDIO = "/audio/credits-music.m4a";
const CREDITS_MUSIC_VOLUME = 0.4;
const CREDITS_MUSIC_FADE_IN_MS = 4000;
const CREDITS_MUSIC_FADE_OUT_MS = 500;
const CREDITS_MUSIC_FADE_STEP_MS = 50;

export type CreditsMusic = {
  fadeOut: () => void;
  stop: () => void;
};

class FadingMusic implements CreditsMusic {
  private readonly music = new Audio(CREDITS_MUSIC_AUDIO);
  private fadeInterval?: ReturnType<typeof setInterval>;

  constructor() {
    this.music.volume = 0;
    this.music.play().catch(() => {});
    this.fadeTo(CREDITS_MUSIC_VOLUME, CREDITS_MUSIC_FADE_IN_MS);
  }

  fadeOut = () => {
    this.fadeTo(0, CREDITS_MUSIC_FADE_OUT_MS);
  };

  stop = () => {
    clearInterval(this.fadeInterval);
    this.music.pause();
  };

  private fadeTo(target: number, durationMs: number) {
    clearInterval(this.fadeInterval);
    const from = this.music.volume;
    const startedAt = performance.now();
    this.fadeInterval = setInterval(() => {
      const elapsed = performance.now() - startedAt;
      const progress = Math.min(elapsed / durationMs, 1);
      this.music.volume = from + (target - from) * progress;
      if (progress === 1) clearInterval(this.fadeInterval);
    }, CREDITS_MUSIC_FADE_STEP_MS);
  }
}

export function playCreditsMusic(): CreditsMusic {
  return new FadingMusic();
}
