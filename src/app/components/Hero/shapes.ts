/**
 * The brand mark's six stages, circle → square, transcribed from
 * `assets/lottie/max-shape.json` in its 150×45 coordinate space.
 */
export interface ShapeStage {
    /** Centre, in mark coordinates. */
    x: number;
    y: number;
    /** Corner radius as a fraction of size: 0.5 is a circle, 0 a square. */
    radius: number;
    /** Degrees, clockwise. */
    rotation: number;
    color: string;
}

export const MARK_WIDTH = 150;
export const MARK_HEIGHT = 45;
export const MARK_SIZE = 28.086;
export const MARK_STROKE = 1.8;

export const STAGES: readonly ShapeStage[] = [
    { x: 22.875, y: 22.625, radius: 0.5, rotation: 0, color: "#ff763a" },
    { x: 43.125, y: 22.625, radius: 0.384, rotation: 12.694, color: "#feee00" },
    { x: 63.625, y: 22.625, radius: 0.352, rotation: 44.586, color: "#88bb3a" },
    { x: 83.625, y: 22.625, radius: 0.256, rotation: 60.6, color: "#325d97" },
    { x: 105.125, y: 22.625, radius: 0.128, rotation: 76.766, color: "#6528c6" },
    { x: 127.625, y: 22.625, radius: 0, rotation: 90, color: "#a71e4f" },
];

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

export function mixColor(a: string, b: string, t: number): string {
    const [from, to] = [channels(a), channels(b)];
    return `rgb(${from.map((c, i) => Math.round(lerp(c, to[i], t))).join(",")})`;
}

/** Any point along the circle → square journey. `u` runs 0 (circle) to 5 (square). */
export function stageAt(u: number, stages: readonly ShapeStage[] = STAGES): ShapeStage {
    const clamped = Math.min(Math.max(u, 0), stages.length - 1);
    const i = Math.min(Math.floor(clamped), stages.length - 2);
    const t = clamped - i;
    const [a, b] = [stages[i], stages[i + 1]];
    return {
        x: lerp(a.x, b.x, t),
        y: lerp(a.y, b.y, t),
        radius: lerp(a.radius, b.radius, t),
        rotation: lerp(a.rotation, b.rotation, t),
        color: mixColor(a.color, b.color, t),
    };
}

// Cubic approximation of a quarter circle.
const KAPPA = 0.5522847498;

/**
 * SVG path for a rotated rounded square. The command structure is identical for
 * every input, so any two results can be interpolated number by number. Also
 * works on canvas via `new Path2D(shapePath(…))`.
 */
export function shapePath(cx: number, cy: number, size: number, radius: number, rotation: number): string {
    const h = size / 2;
    const r = radius * size;
    const k = r * (1 - KAPPA);
    const rad = (rotation * Math.PI) / 180;
    const [cos, sin] = [Math.cos(rad), Math.sin(rad)];
    const p = (x: number, y: number) => `${(cx + x * cos - y * sin).toFixed(3)} ${(cy + x * sin + y * cos).toFixed(3)}`;

    return [
        `M${p(-h + r, -h)}`,
        `L${p(h - r, -h)}`,
        `C${p(h - k, -h)} ${p(h, -h + k)} ${p(h, -h + r)}`,
        `L${p(h, h - r)}`,
        `C${p(h, h - k)} ${p(h - k, h)} ${p(h - r, h)}`,
        `L${p(-h + r, h)}`,
        `C${p(-h + k, h)} ${p(-h, h - k)} ${p(-h, h - r)}`,
        `L${p(-h, -h + r)}`,
        `C${p(-h, -h + k)} ${p(-h + k, -h)} ${p(-h + r, -h)}`,
        "Z",
    ].join("");
}

export const markPath = (stage: ShapeStage) => shapePath(stage.x, stage.y, MARK_SIZE, stage.radius, stage.rotation);
