import { randomItem } from "@overbookd/list";
import { randomBetween } from "~/utils/number.utils";
import { MATRIX_DURATION_MS } from "./credits-sequence";
import { rainDrainStartMs } from "./matrix-rain";

const MASTER_VOLUME = 0.3;
const FADE_IN_S = 1;

const DRONE_FREQUENCIES_HZ = [55, 55.4, 82.4];
const DRONE_VOLUME = 0.1;
const DRONE_CUTOFF_START_HZ = 150;
const DRONE_CUTOFF_END_HZ = 1200;

const HISS_VOLUME = 0.05;
const HISS_FREQUENCY_HZ = 5000;
const HISS_BUFFER_S = 2;

const BLIP_NOTES_HZ = [880, 1047, 1319, 1568, 1760, 2093, 2637];
const BLIP_VOLUME = 0.06;
const BLIP_ATTACK_S = 0.005;
const BLIP_DURATION_S = 0.06;
const BLIPS_PER_S_START = 4;
const BLIPS_PER_S_END = 20;

class SynthesizedMatrixRain {
  private readonly ctx = new AudioContext();
  private readonly master = this.ctx.createGain();
  private readonly durationS = MATRIX_DURATION_MS / 1000;
  private readonly fadeOutStartS = rainDrainStartMs(MATRIX_DURATION_MS) / 1000;

  constructor() {
    const now = this.ctx.currentTime;
    this.master.gain.setValueAtTime(0, now);
    this.master.gain.linearRampToValueAtTime(MASTER_VOLUME, now + FADE_IN_S);
    this.master.gain.linearRampToValueAtTime(
      MASTER_VOLUME,
      now + this.fadeOutStartS,
    );
    this.master.gain.linearRampToValueAtTime(0, now + this.durationS);
    this.master.connect(this.ctx.destination);

    this.startDrone(now);
    this.startHiss();
    this.scheduleBlips(now);
  }

  stop = () => {
    this.ctx.close();
  };

  private startDrone(now: number) {
    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(DRONE_CUTOFF_START_HZ, now);
    filter.frequency.exponentialRampToValueAtTime(
      DRONE_CUTOFF_END_HZ,
      now + this.durationS,
    );
    const gain = this.ctx.createGain();
    gain.gain.value = DRONE_VOLUME;
    filter.connect(gain).connect(this.master);

    DRONE_FREQUENCIES_HZ.forEach((frequency) => {
      const oscillator = this.ctx.createOscillator();
      oscillator.type = "sawtooth";
      oscillator.frequency.value = frequency;
      oscillator.connect(filter);
      oscillator.start();
    });
  }

  private startHiss() {
    const { sampleRate } = this.ctx;
    const buffer = this.ctx.createBuffer(
      1,
      sampleRate * HISS_BUFFER_S,
      sampleRate,
    );
    const samples = Float32Array.from({ length: buffer.length }, () =>
      randomBetween(-1, 1),
    );
    buffer.copyToChannel(samples, 0);

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = HISS_FREQUENCY_HZ;
    const gain = this.ctx.createGain();
    gain.gain.value = HISS_VOLUME;
    noise.connect(filter).connect(gain).connect(this.master);
    noise.start();
  }

  private scheduleBlips(now: number, elapsedS = 0) {
    if (elapsedS >= this.durationS) return;
    this.playBlip(now + elapsedS);
    const progress = elapsedS / this.durationS;
    const blipsPerS =
      BLIPS_PER_S_START + (BLIPS_PER_S_END - BLIPS_PER_S_START) * progress;
    this.scheduleBlips(now, elapsedS + randomBetween(0.5, 1.5) / blipsPerS);
  }

  private playBlip(at: number) {
    const note = randomItem(BLIP_NOTES_HZ);
    if (note === undefined) return;

    const oscillator = this.ctx.createOscillator();
    oscillator.type = "square";
    oscillator.frequency.value = note;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(BLIP_VOLUME, at + BLIP_ATTACK_S);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + BLIP_DURATION_S);
    oscillator.connect(gain).connect(this.master);
    oscillator.start(at);
    oscillator.stop(at + BLIP_DURATION_S);
  }
}

export function playMatrixRain(): () => void {
  return new SynthesizedMatrixRain().stop;
}
