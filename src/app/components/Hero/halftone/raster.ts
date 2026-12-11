import { LAST_STAGE, type Point } from "./math";
import { mixColor, shapePath, stageAt, type ShapeStage } from "../shapes";

export const FIELD_STROKE = 1.25;
export const MORPH_FRAMES = 60;
const INK_HUES = 18;
const INK_FADES = 8;

/** Average ink inside any rectangle of the headline, from a summed-area table. */
export function sampleWords(words: HTMLHeadingElement[], frame: DOMRect) {
    const [width, height] = [Math.ceil(frame.width), Math.ceil(frame.height)];
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d", { willReadFrequently: true })!;

    let reach: Point = { x: 0, y: 0 };
    for (const word of words) {
        const style = getComputedStyle(word);
        const range = document.createRange();
        range.selectNodeContents(word);
        const box = range.getBoundingClientRect();
        ctx.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
        // A text range starts at the font's ascent line, so this recovers the DOM baseline.
        const baseline = box.top - frame.top + ctx.measureText(word.textContent ?? "").fontBoundingBoxAscent;
        ctx.fillText(word.textContent ?? "", box.left - frame.left, baseline);
        reach = { x: Math.max(reach.x, box.right - frame.left), y: Math.max(reach.y, box.bottom - frame.top) };
    }

    const { data } = ctx.getImageData(0, 0, width, height);
    const stride = width + 1;
    const sums = new Float64Array(stride * (height + 1));
    for (let y = 0; y < height; y++) {
        let row = 0;
        for (let x = 0; x < width; x++) {
            row += data[(y * width + x) * 4 + 3] / 255;
            sums[(y + 1) * stride + x + 1] = sums[y * stride + x + 1] + row;
        }
    }

    const coverage = (cx: number, cy: number, size: number) => {
        const clampX = (n: number) => Math.min(Math.max(Math.round(n), 0), width);
        const clampY = (n: number) => Math.min(Math.max(Math.round(n), 0), height);
        const [x0, x1] = [clampX(cx - size / 2), clampX(cx + size / 2)];
        const [y0, y1] = [clampY(cy - size / 2), clampY(cy + size / 2)];
        const ink = sums[y1 * stride + x1] - sums[y0 * stride + x1] - sums[y1 * stride + x0] + sums[y0 * stride + x0];
        return ink / (size * size);
    };

    return { coverage, reach };
}

/** Every step of circle → square as a pre-stroked sprite, so thousands of cells stay cheap. */
export function buildMorphSprites(size: number, dpr: number, stages: readonly ShapeStage[]) {
    const tile = Math.ceil(size * 1.5 * dpr);
    const canvas = document.createElement("canvas");
    canvas.width = tile * (MORPH_FRAMES + 1);
    canvas.height = tile;
    const ctx = canvas.getContext("2d")!;
    ctx.lineWidth = FIELD_STROKE * dpr;
    for (let i = 0; i <= MORPH_FRAMES; i++) {
        const stage = stageAt((i / MORPH_FRAMES) * LAST_STAGE, stages);
        ctx.strokeStyle = stage.color;
        ctx.stroke(new Path2D(shapePath((i + 0.5) * tile, tile / 2, size * dpr, stage.radius, stage.rotation)));
    }
    return { canvas, tile };
}

/** The colours a letter cell passes through: the stages, then up to white. */
export const buildInk = (stages: readonly ShapeStage[]) => [
    ...Array.from({ length: INK_HUES }, (_, i) => stageAt((i / (INK_HUES - 1)) * LAST_STAGE, stages).color),
    ...Array.from({ length: INK_FADES }, (_, i) => mixColor(stages[LAST_STAGE].color, "#ffffff", (i + 1) / INK_FADES)),
];
