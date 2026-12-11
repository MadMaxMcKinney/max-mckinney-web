import { STAGES } from "../shapes";

export interface Point {
    x: number;
    y: number;
}

export const LAST_STAGE = STAGES.length - 1;

export const clamp01 = (n: number) => Math.min(Math.max(n, 0), 1);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Linear 0 → 1 progress of `time` through a window. */
export const during = (time: number, start: number, duration: number) => clamp01((time - start) / duration);
