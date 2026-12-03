// Adapted from a fireworks snippet by Alfa (https://codepen.io/alfa_soul/pen/ZEVzPap)

const GRAVITY = 0.05;
const FRICTION = 0.99;
const FADE_STEP = 0.01;
const PARTICLE_COUNT = 400;
const PARTICLE_RADIUS = 2;
const EXPLOSION_SPEED = 12;
const EXPLOSION_INTERVAL_MS = 700;
const TRAIL_COLOR = "rgba(0, 0, 0, 0.09)";
const EMPTY_SKY_FADE_COLOR = "rgba(0, 0, 0, 0.18)";

const FINALE_PARTICLE_COUNT = 250;
const FINALE_EXPLOSION_INTERVAL_MS = 120;
const FINALE_DURATION_MS = 5000;
const FINALE_ZONE_START = 0.05;
const FINALE_ZONE_END = 0.95;

const SIDE_ZONE_START = 0.05;
const SIDE_ZONE_END = 0.3;
const VERTICAL_ZONE_START = 0.1;
const VERTICAL_ZONE_END = 0.9;

type Particle = {
  x: number;
  y: number;
  dx: number;
  dy: number;
  color: string;
  opacity: number;
};

type Timer = ReturnType<typeof setTimeout>;

function randomBetween(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function createExplosion(x: number, y: number, count: number): Particle[] {
  const angleIncrement = (Math.PI * 2) / count;
  const hue = Math.random() * 360;

  return Array.from({ length: count }, (_, i) => {
    const speed = Math.random() * EXPLOSION_SPEED;
    return {
      x,
      y,
      dx: Math.cos(angleIncrement * i) * speed,
      dy: Math.sin(angleIncrement * i) * speed,
      color: `hsl(${hue + randomBetween(-30, 30)}, 80%, 60%)`,
      opacity: 1,
    };
  });
}

function moveParticle(particle: Particle): Particle {
  const dx = particle.dx * FRICTION;
  const dy = (particle.dy + GRAVITY) * FRICTION;
  return {
    ...particle,
    x: particle.x + dx,
    y: particle.y + dy,
    dx,
    dy,
    opacity: particle.opacity - FADE_STEP,
  };
}

function pickSidePosition(width: number, height: number) {
  const isLeftSide = Math.random() < 0.5;
  const sideRatio = randomBetween(SIDE_ZONE_START, SIDE_ZONE_END);
  const xRatio = isLeftSide ? sideRatio : 1 - sideRatio;
  const yRatio = randomBetween(VERTICAL_ZONE_START, VERTICAL_ZONE_END);
  return { x: xRatio * width, y: yRatio * height };
}

function pickAnywherePosition(width: number, height: number) {
  return {
    x: randomBetween(FINALE_ZONE_START, FINALE_ZONE_END) * width,
    y: randomBetween(FINALE_ZONE_START, FINALE_ZONE_END) * height,
  };
}

export type Fireworks = {
  launchFinale: () => void;
  stop: () => void;
};

class CanvasFireworks implements Fireworks {
  private particles: Particle[] = [];
  private animationFrame?: number;
  private explosionInterval?: Timer;
  private finaleInterval?: Timer;
  private finaleTimeout?: Timer;
  private isFinaleOver = false;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly ctx: CanvasRenderingContext2D,
    private readonly onFinaleEnd: () => void,
  ) {
    this.resize();
    window.addEventListener("resize", this.resize);
    this.explode();
    this.animate();
    this.explosionInterval = setInterval(this.explode, EXPLOSION_INTERVAL_MS);
  }

  launchFinale = () => {
    clearInterval(this.explosionInterval);
    this.stopFinale();
    this.finaleInterval = setInterval(
      this.explodeAnywhere,
      FINALE_EXPLOSION_INTERVAL_MS,
    );
    this.finaleTimeout = setTimeout(() => {
      this.stopFinale();
      this.isFinaleOver = true;
    }, FINALE_DURATION_MS);
  };

  stop = () => {
    clearInterval(this.explosionInterval);
    this.stopFinale();
    if (this.animationFrame !== undefined) {
      cancelAnimationFrame(this.animationFrame);
    }
    window.removeEventListener("resize", this.resize);
    this.particles = [];
  };

  private resize = () => {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
  };

  private explode = () => {
    const { x, y } = pickSidePosition(this.canvas.width, this.canvas.height);
    this.particles.push(...createExplosion(x, y, PARTICLE_COUNT));
  };

  private explodeAnywhere = () => {
    const { width, height } = this.canvas;
    const { x, y } = pickAnywherePosition(width, height);
    this.particles.push(...createExplosion(x, y, FINALE_PARTICLE_COUNT));
  };

  private stopFinale() {
    clearInterval(this.finaleInterval);
    clearTimeout(this.finaleTimeout);
  }

  private draw = (particle: Particle) => {
    this.ctx.save();
    this.ctx.globalAlpha = particle.opacity;
    this.ctx.beginPath();
    this.ctx.arc(particle.x, particle.y, PARTICLE_RADIUS, 0, Math.PI * 2);
    this.ctx.fillStyle = particle.color;
    this.ctx.fill();
    this.ctx.restore();
  };

  private animate = () => {
    const hasParticles = this.particles.length > 0;
    this.ctx.fillStyle = hasParticles ? TRAIL_COLOR : EMPTY_SKY_FADE_COLOR;
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    this.particles = this.particles
      .map(moveParticle)
      .filter((particle) => particle.opacity > 0);
    this.particles.forEach(this.draw);

    const isLastParticleGone = this.isFinaleOver && !this.particles.length;
    if (isLastParticleGone) return this.onFinaleEnd();

    this.animationFrame = requestAnimationFrame(this.animate);
  };
}

export function startFireworks(
  canvas: HTMLCanvasElement,
  onFinaleEnd: () => void,
): Fireworks {
  const ctx = canvas.getContext("2d");
  if (!ctx) return { launchFinale: () => {}, stop: () => {} };
  return new CanvasFireworks(canvas, ctx, onFinaleEnd);
}
