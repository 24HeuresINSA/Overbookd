import { randomItem } from "@overbookd/list";
import { randomBetween } from "~/utils/number.utils";

const FONT_SIZE_PX = 16;
const CHARACTERS = [
  ..."ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789@#$%&*+=<>/\\|{}[]",
];
const TRAIL_COLOR = "rgba(0, 0, 0, 0.08)";
const RAIN_COLOR = "#00ff41";
const HEAD_COLOR = "#d8ffd8";

const INVASION_MAX_START_RATIO = 0.5;
const INVASION_MIN_DURATION_RATIO = 0.3;
const RAIN_SPEED_CELLS_PER_S = 25;
const RAIN_RESTART_PROBABILITY = 0.02;
const RAIN_DRAIN_MS = 4000;

type Column = {
  invasionStartMs: number;
  invasionEndMs: number;
  dropY: number;
};

export type MatrixRain = {
  stop: () => void;
};

function createColumn(invasionDurationMs: number): Column {
  const invasionStartMs = randomBetween(
    0,
    invasionDurationMs * INVASION_MAX_START_RATIO,
  );
  const invasionEndMs = randomBetween(
    invasionStartMs + invasionDurationMs * INVASION_MIN_DURATION_RATIO,
    invasionDurationMs,
  );
  return { invasionStartMs, invasionEndMs, dropY: 0 };
}

export function rainDrainStartMs(durationMs: number): number {
  return Math.max(durationMs - RAIN_DRAIN_MS, durationMs / 2);
}

class CanvasMatrixRain implements MatrixRain {
  private columns: Column[] = [];
  private animationFrame?: number;
  private readonly startedAt = performance.now();
  private lastFrameAt = this.startedAt;
  private readonly drainStartMs: number;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly ctx: CanvasRenderingContext2D,
    durationMs: number,
  ) {
    this.drainStartMs = rainDrainStartMs(durationMs);
    this.resize();
    window.addEventListener("resize", this.resize);
    this.animate();
  }

  stop = () => {
    if (this.animationFrame !== undefined) {
      cancelAnimationFrame(this.animationFrame);
    }
    window.removeEventListener("resize", this.resize);
  };

  private resize = () => {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
    const columnCount = Math.ceil(this.canvas.width / FONT_SIZE_PX);
    this.columns = Array.from({ length: columnCount }, () =>
      createColumn(this.drainStartMs),
    );
  };

  private animate = () => {
    const now = performance.now();
    const elapsedMs = now - this.startedAt;
    const frameDurationS = (now - this.lastFrameAt) / 1000;
    this.lastFrameAt = now;

    this.ctx.font = `${FONT_SIZE_PX}px monospace`;
    this.columns.forEach((column, index) => {
      const x = index * FONT_SIZE_PX;
      this.drawColumn(column, x, elapsedMs, frameDurationS);
    });

    this.animationFrame = requestAnimationFrame(this.animate);
  };

  private drawColumn(
    column: Column,
    x: number,
    elapsedMs: number,
    frameDurationS: number,
  ) {
    const invasionDurationMs = column.invasionEndMs - column.invasionStartMs;
    const progress = Math.min(
      (elapsedMs - column.invasionStartMs) / invasionDurationMs,
      1,
    );
    if (progress <= 0) return;

    const coveredHeight = progress * this.canvas.height;
    this.ctx.fillStyle = TRAIL_COLOR;
    this.ctx.fillRect(x, 0, FONT_SIZE_PX, coveredHeight);

    if (progress < 1) {
      this.drawHead(x, coveredHeight);
      return;
    }

    column.dropY += RAIN_SPEED_CELLS_PER_S * FONT_SIZE_PX * frameDurationS;
    const hasLeftScreen = column.dropY > this.canvas.height;
    const isDraining = elapsedMs >= this.drainStartMs;
    if (hasLeftScreen && isDraining) return;
    if (hasLeftScreen && Math.random() < RAIN_RESTART_PROBABILITY) {
      column.dropY = 0;
    }
    this.drawHead(x, column.dropY);
  }

  private drawHead(x: number, y: number) {
    const headY = Math.ceil(y / FONT_SIZE_PX) * FONT_SIZE_PX;
    this.drawCharacter(x, headY - FONT_SIZE_PX, RAIN_COLOR);
    this.drawCharacter(x, headY, HEAD_COLOR);
  }

  private drawCharacter(x: number, y: number, color: string) {
    const character = randomItem(CHARACTERS);
    if (!character) return;
    this.ctx.fillStyle = color;
    this.ctx.fillText(character, x, y);
  }
}

export function startMatrixRain(
  canvas: HTMLCanvasElement,
  durationMs: number,
): MatrixRain {
  const ctx = canvas.getContext("2d");
  if (!ctx) return { stop: () => {} };
  return new CanvasMatrixRain(canvas, ctx, durationMs);
}
