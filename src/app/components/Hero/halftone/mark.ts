import gsap from "gsap";
import { MARK_SIZE, shapePath, stageAt, type ShapeStage } from "../shapes";
import { clamp01, during, lerp } from "./math";

/** The words are nearly crisp by now, so the mark can take focus. */
const UNFOLD = { start: 2.25, base: 0.55, perStage: 0.11, recoil: 0.2 };

const popEase = gsap.parseEase("back.out(2.5)");
const formEase = gsap.parseEase("power2.out");

export function drawShape(path: SVGPathElement, stage: ShapeStage, scale = 1) {
    path.style.visibility = scale > 0 ? "inherit" : "hidden";
    path.setAttribute("d", shapePath(stage.x, stage.y, MARK_SIZE * Math.max(scale, 0), stage.radius, stage.rotation));
    path.setAttribute("stroke", stage.color);
}

/** The circle's dip-then-swell as it sends out a wave. */
function pulse(time: number, start: number) {
    const p = clamp01((time - start + 0.08) / 0.4);
    return Math.sin(p * Math.PI * 2) * (1 - p) * -0.28;
}

interface MarkOptions {
    shapes: SVGPathElement[];
    stages: readonly ShapeStage[];
    /** When each wave leaves the circle. */
    waves: readonly number[];
    /** How far the shapes slide past their places before settling. */
    overshoot: number;
}

/**
 * Draws the mark at any time: the circle pops in and beats with every wave, then
 * the other five shapes, stacked inside it, telescope out and square off as they go.
 */
export function createMark({ shapes, stages, waves, overshoot }: MarkOptions) {
    const springEase = gsap.parseEase(`back.out(${overshoot})`);

    return (time: number) => {
        shapes.slice(1).forEach((path, i) => {
            const stage = i + 1;
            const p = during(time, UNFOLD.start, UNFOLD.base + UNFOLD.perStage * stage);
            const form = stageAt(stage * formEase(p), stages);
            drawShape(path, { ...form, x: lerp(stages[0].x, stages[stage].x, springEase(p)) }, p === 0 ? 0 : 1);
        });

        const pop = time < 0 ? 0 : 0.15 + 0.85 * popEase(during(time, -0.05, 0.3));
        const beat = time < 0 ? 0 : waves.reduce((sum, start) => sum + pulse(time, start), 0);
        const recoil = during(time, UNFOLD.start, 0.5);
        drawShape(shapes[0], stages[0], pop + beat - UNFOLD.recoil * Math.sin(recoil * Math.PI * 2) * (1 - recoil));
    };
}
