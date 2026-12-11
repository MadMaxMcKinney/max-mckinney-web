import { LAST_STAGE, clamp01, lerp } from "@/app/components/Hero/halftone/math";
import { stageAt, type ShapeStage } from "@/app/components/Hero/shapes";

/** The tooltip's size while it is still just a circle at the cursor. */
const SEED = 18;

/** Everything that animates. Timelines tween it and `draw` reads it, so any moment can be interrupted. */
export interface TooltipState {
    /** 0 nothing → 1 the seed circle at full size. */
    pop: number;
    /** 0 seed circle → 1 the full box. */
    grow: number;
    /** Opacity of the content. */
    ink: number;
    /** Position on the circle → square journey, 0 to 5. */
    u: number;
    /** How much the stage's color and corners win over the resting look. */
    heat: number;
    /** Full box size and corner radius, in px. */
    w: number;
    h: number;
    edge: number;
    /** Whether the box sits on the far side of the cursor on that axis. */
    flipX: boolean;
    flipY: boolean;
    /** Top-left of the full box, in viewport px. */
    x: number;
    y: number;
}

export interface TooltipParts {
    shell: HTMLElement;
    content: HTMLElement;
    outline: HTMLElement;
}

export function enter(tl: gsap.core.Timeline, s: TooltipState) {
    tl.to(s, { pop: 1, duration: 0.12, ease: "back.out(2)" }, 0)
        .to(s, { u: LAST_STAGE, duration: 0.28, ease: "sine.inOut" }, 0)
        .to(s, { grow: 1, duration: 0.22, ease: "power3.inOut" }, 0.06)
        .to(s, { ink: 1, duration: 0.07 }, 0.13)
        .to(s, { heat: 0, duration: 0.18, ease: "sine.inOut" }, 0.28);
}

export function swap(tl: gsap.core.Timeline, s: TooltipState) {
    // Only a settled outline starts over, so a fast sweep reads as one journey.
    if (s.heat < 0.05) s.u = 0;
    s.ink = 0;
    tl.to(s, { pop: 1, grow: 1, duration: 0.2, ease: "power3.out" }, 0)
        .to(s, { heat: 1, duration: 0.06 }, 0)
        .to(s, { u: LAST_STAGE, duration: 0.28, ease: "sine.inOut" }, 0)
        .to(s, { ink: 1, duration: 0.1 }, 0.02)
        .to(s, { heat: 0, duration: 0.18, ease: "sine.inOut" }, 0.24);
}

export function exit(tl: gsap.core.Timeline, s: TooltipState) {
    tl.to(s, { heat: 1, duration: 0.05 }, 0)
        .to(s, { ink: 0, duration: 0.08 }, 0)
        .to(s, { grow: 0, duration: 0.2, ease: "power2.inOut" }, 0)
        .to(s, { u: 0, duration: 0.22, ease: "sine.inOut" }, 0)
        .to(s, { pop: 0, duration: 0.1, ease: "power2.in" }, 0.2);
}

/** The box opens out of the corner nearest the cursor, positioned relative to its full size. */
export function draw({ shell, content, outline }: TooltipParts, s: TooltipState, stages: readonly ShapeStage[]) {
    const pop = Math.max(s.pop, 0);
    const w = lerp(SEED, s.w, s.grow) * pop;
    const h = lerp(SEED, s.h, s.grow) * pop;
    const inset = (SEED * (1 - pop)) / 2;
    const x = s.flipX ? s.w - w - inset : inset;
    const y = s.flipY ? s.h - h - inset : inset;

    const stage = stageAt(s.u, stages);
    const shortSide = Math.min(w, h);
    const radius = lerp(Math.min(s.edge, shortSide / 2), stage.radius * shortSide, s.heat);
    // The mark ends a quarter turn on, so counting back from there leaves the box
    // upright. It only turns while it is still about as wide as it is tall.
    const rotation = (stage.rotation - 90) * clamp01(1 - s.grow) ** 4 * clamp01(2 - w / Math.max(h, 1));

    for (const el of [shell, outline]) {
        el.style.transform = `translate(${x}px, ${y}px) rotate(${rotation}deg)`;
        el.style.width = `${w}px`;
        el.style.height = `${h}px`;
        el.style.borderRadius = `${radius}px`;
    }
    outline.style.borderColor = stage.color;
    outline.style.opacity = String(s.heat);

    // Held back until the box is upright and wide enough to frame a word.
    content.style.opacity = String(s.ink * clamp01((s.grow - 0.2) * 4));
    content.style.clipPath = s.grow >= 1 ? "none" : `inset(${y}px ${s.w - x - w}px ${s.h - y - h}px ${x}px round ${radius}px)`;
}
