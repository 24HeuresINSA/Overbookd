import {
  TERMINAL_TYPING_DELAY_MS,
  TERMINAL_TYPING_DURATION_MS,
} from "./credits-sequence";

const KEYBOARD_TYPING_AUDIO = "/audio/keyboard-typing.m4a";
const KEYBOARD_TYPING_VOLUME = 0.5;

const TV_TURN_OFF_AUDIO = "/audio/tv-turn-off.m4a";
const TV_TURN_OFF_VOLUME = 0.3;

const CREDITS_MUSIC_AUDIO = "/audio/matrix-end-credits.m4a";
const CREDITS_MUSIC_VOLUME = 0.4;
const CREDITS_MUSIC_FADE_IN_MS = 4000;
const CREDITS_MUSIC_FADE_OUT_MS = 500;
const CREDITS_MUSIC_FADE_STEP_MS = 50;

function createAudio(source: string, volume: number): HTMLAudioElement {
  const audio = new Audio(source);
  audio.volume = volume;
  return audio;
}

function play(audio: HTMLAudioElement) {
  audio.play().catch(() => {});
}

export function scheduleKeyboardTyping(): () => void {
  const audio = createAudio(KEYBOARD_TYPING_AUDIO, KEYBOARD_TYPING_VOLUME);
  const typingEndMs = TERMINAL_TYPING_DELAY_MS + TERMINAL_TYPING_DURATION_MS;
  const start = setTimeout(() => play(audio), TERMINAL_TYPING_DELAY_MS);
  const end = setTimeout(() => audio.pause(), typingEndMs);

  return () => {
    clearTimeout(start);
    clearTimeout(end);
    audio.pause();
  };
}

export function playTvTurnOff() {
  play(createAudio(TV_TURN_OFF_AUDIO, TV_TURN_OFF_VOLUME));
}

export type CreditsMusic = {
  fadeOut: () => void;
  stop: () => void;
};

class FadingMusic implements CreditsMusic {
  private readonly music = createAudio(CREDITS_MUSIC_AUDIO, 0);
  private fadeInterval?: ReturnType<typeof setInterval>;

  constructor() {
    play(this.music);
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
