type PlayOptions = {
  volume: number;
  fadeInS?: number;
};

export class SoundPlayer {
  private readonly ctx = new AudioContext();
  private readonly sound: Promise<AudioBuffer | undefined>;

  constructor(source: string) {
    this.sound = this.load(source).catch(() => undefined);
  }

  get isStopped(): boolean {
    return this.ctx.state === "closed";
  }

  async waitUntilLoaded(): Promise<void> {
    await this.sound;
  }

  async play({ volume, fadeInS = 0 }: PlayOptions): Promise<void> {
    const sound = await this.sound;
    if (!sound || this.isStopped) return;
    if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});

    const source = this.ctx.createBufferSource();
    source.buffer = sound;
    source
      .connect(this.createGain(volume, fadeInS))
      .connect(this.ctx.destination);
    source.start();

    return new Promise((resolve) => {
      source.onended = () => resolve();
    });
  }

  stop = () => {
    if (!this.isStopped) this.ctx.close();
  };

  private async load(source: string): Promise<AudioBuffer> {
    const response = await fetch(source);
    const data = await response.arrayBuffer();
    return this.ctx.decodeAudioData(data);
  }

  private createGain(volume: number, fadeInS: number): GainNode {
    const now = this.ctx.currentTime;
    const initialVolume = fadeInS > 0 ? 0 : volume;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(initialVolume, now);
    gain.gain.linearRampToValueAtTime(volume, now + fadeInS);
    return gain;
  }
}
