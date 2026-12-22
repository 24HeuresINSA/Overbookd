import {
  TERMINAL_TYPING_DELAY_MS,
  TERMINAL_TYPING_DURATION_MS,
} from "./credits-sequence";

const KEYBOARD_TYPING_AUDIO = "/audio/keyboard-typing.m4a";
const KEYBOARD_TYPING_VOLUME = 0.5;

const TV_TURN_OFF_AUDIO = "/audio/tv-turn-off.m4a";
const TV_TURN_OFF_VOLUME = 0.4;

const CREDITS_MUSIC_AUDIO = "/audio/end-credits.m4a";
const CREDITS_MUSIC_VOLUME = 0.2;
const CREDITS_MUSIC_FADE_IN_S = 4;

function createAudio(source: string, volume: number): HTMLAudioElement {
  const audio = new Audio(source);
  audio.volume = volume;
  return audio;
}

function play(audio: HTMLAudioElement) {
  audio.play().catch(() => {});
}

// A paused <audio> can still be resumed with the media keys, an unloaded one cannot.
function unload(audio: HTMLAudioElement) {
  audio.pause();
  audio.removeAttribute("src");
  audio.load();
}

export function scheduleKeyboardTyping(): () => void {
  const audio = createAudio(KEYBOARD_TYPING_AUDIO, KEYBOARD_TYPING_VOLUME);
  const typingEndMs = TERMINAL_TYPING_DELAY_MS + TERMINAL_TYPING_DURATION_MS;
  const start = setTimeout(() => play(audio), TERMINAL_TYPING_DELAY_MS);
  const end = setTimeout(() => unload(audio), typingEndMs);

  return () => {
    clearTimeout(start);
    clearTimeout(end);
    unload(audio);
  };
}

export function playTvTurnOff() {
  play(createAudio(TV_TURN_OFF_AUDIO, TV_TURN_OFF_VOLUME));
}

export type CreditsMusic = {
  stop: () => void;
};

// Web Audio keeps the music out of reach of the media keys, unlike <audio>.
class FadingMusic implements CreditsMusic {
  private readonly ctx = new AudioContext();

  constructor() {
    this.start().catch(() => {});
  }

  stop = () => {
    if (this.ctx.state !== "closed") this.ctx.close();
  };

  private async start() {
    const response = await fetch(CREDITS_MUSIC_AUDIO);
    const data = await response.arrayBuffer();
    const buffer = await this.ctx.decodeAudioData(data);
    if (this.ctx.state === "closed") return;

    const music = this.ctx.createBufferSource();
    music.buffer = buffer;
    music.connect(this.createFadeIn()).connect(this.ctx.destination);
    music.start();
  }

  private createFadeIn(): GainNode {
    const now = this.ctx.currentTime;
    const fadeIn = this.ctx.createGain();
    fadeIn.gain.setValueAtTime(0, now);
    fadeIn.gain.linearRampToValueAtTime(
      CREDITS_MUSIC_VOLUME,
      now + CREDITS_MUSIC_FADE_IN_S,
    );
    return fadeIn;
  }
}

export function playCreditsMusic(): CreditsMusic {
  return new FadingMusic();
}
