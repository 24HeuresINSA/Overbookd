import { randomItem } from "@overbookd/list";

export const TICKER_APPEAR_DELAY_MS = 2500;
export const TICKER_NAME_DURATION_MS = 2000;

export const TICKER_ANIMATIONS = [
  "slide",
  "drop",
  "rise",
  "typewriter",
  "focus",
  "flip",
  "spread",
  "glitch",
] as const;
export type TickerAnimation = (typeof TICKER_ANIMATIONS)[number];

export function pickTickerAnimation(
  previous?: TickerAnimation,
): TickerAnimation {
  const others = TICKER_ANIMATIONS.filter(
    (animation) => animation !== previous,
  );
  return randomItem(others) ?? TICKER_ANIMATIONS[0];
}
