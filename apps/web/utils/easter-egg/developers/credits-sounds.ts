import {
  TERMINAL_TYPING_DELAY_MS,
  TERMINAL_TYPING_DURATION_MS,
} from "./credits-sequence";
import { SoundPlayer } from "./sound-player";

const KEYBOARD_TYPING_AUDIO = "/audio/keyboard-typing.m4a";
const KEYBOARD_TYPING_VOLUME = 0.5;

const TV_TURN_OFF_AUDIO = "/audio/tv-turn-off.m4a";
const TV_TURN_OFF_VOLUME = 0.4;

const CREDITS_MUSIC_AUDIO = "/audio/end-credits.m4a";
const CREDITS_MUSIC_VOLUME = 0.2;
const CREDITS_MUSIC_FADE_IN_S = 4;

export function scheduleKeyboardTyping(): () => void {
  const typing = new SoundPlayer(KEYBOARD_TYPING_AUDIO);
  const typingEndMs = TERMINAL_TYPING_DELAY_MS + TERMINAL_TYPING_DURATION_MS;
  const start = setTimeout(
    () => typing.play({ volume: KEYBOARD_TYPING_VOLUME }),
    TERMINAL_TYPING_DELAY_MS,
  );
  const end = setTimeout(typing.stop, typingEndMs);

  return () => {
    clearTimeout(start);
    clearTimeout(end);
    typing.stop();
  };
}

export function playTvTurnOff() {
  const tvTurnOff = new SoundPlayer(TV_TURN_OFF_AUDIO);
  tvTurnOff.play({ volume: TV_TURN_OFF_VOLUME }).finally(tvTurnOff.stop);
}

export function playCreditsMusic(): SoundPlayer {
  const music = new SoundPlayer(CREDITS_MUSIC_AUDIO);
  music.play({
    volume: CREDITS_MUSIC_VOLUME,
    fadeInS: CREDITS_MUSIC_FADE_IN_S,
  });
  return music;
}
