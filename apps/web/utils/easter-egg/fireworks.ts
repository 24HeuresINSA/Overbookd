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
const FINALE_END_DELAY_MS = 1000;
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

export function startFireworks(
  canvas: HTMLCanvasElement,
  onFinaleEnd: () => void,
): Fireworks {
  const ctx = canvas.getContext("2d");
  if (!ctx) return { launchFinale: () => {}, stop: () => {} };

  let particles: Particle[] = [];
  let animationFrame: number | undefined;
  let finaleInterval: ReturnType<typeof setInterval> | undefined;
  let finaleTimeout: ReturnType<typeof setTimeout> | undefined;
  let isFinaleOver = false;
  let endTimeout: ReturnType<typeof setTimeout> | undefined;

  const resize = () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  };

  const explode = () => {
    const { x, y } = pickSidePosition(canvas.width, canvas.height);
    particles.push(...createExplosion(x, y, PARTICLE_COUNT));
  };

  const explodeAnywhere = () => {
    const { x, y } = pickAnywherePosition(canvas.width, canvas.height);
    particles.push(...createExplosion(x, y, FINALE_PARTICLE_COUNT));
  };

  const stopFinale = () => {
    clearInterval(finaleInterval);
    clearTimeout(finaleTimeout);
  };

  const launchFinale = () => {
    clearInterval(explosionInterval);
    stopFinale();
    finaleInterval = setInterval(explodeAnywhere, FINALE_EXPLOSION_INTERVAL_MS);
    finaleTimeout = setTimeout(() => {
      stopFinale();
      isFinaleOver = true;
    }, FINALE_DURATION_MS);
  };

  const draw = (particle: Particle) => {
    ctx.save();
    ctx.globalAlpha = particle.opacity;
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, PARTICLE_RADIUS, 0, Math.PI * 2);
    ctx.fillStyle = particle.color;
    ctx.fill();
    ctx.restore();
  };

  const animate = () => {
    ctx.fillStyle = particles.length > 0 ? TRAIL_COLOR : EMPTY_SKY_FADE_COLOR;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    particles = particles
      .filter((particle) => particle.opacity > 0)
      .map(moveParticle);
    particles.forEach(draw);

    const isLastParticleGone = isFinaleOver && particles.length === 0;
    if (isLastParticleGone && endTimeout === undefined) {
      endTimeout = setTimeout(onFinaleEnd, FINALE_END_DELAY_MS);
    }
    animationFrame = requestAnimationFrame(animate);
  };

  resize();
  window.addEventListener("resize", resize);
  explode();
  animate();
  const explosionInterval = setInterval(explode, EXPLOSION_INTERVAL_MS);

  const stop = () => {
    clearInterval(explosionInterval);
    stopFinale();
    clearTimeout(endTimeout);
    if (animationFrame !== undefined) cancelAnimationFrame(animationFrame);
    window.removeEventListener("resize", resize);
    particles = [];
  };

  return { launchFinale, stop };
}
