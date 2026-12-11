import gsap from "gsap";
import { shapePath, stageAt, type ShapeStage } from "@/app/components/Hero/shapes";

/**
 * Color is only there while something is changing: `warm()` brings it in, and it
 * drains by itself once the calls stop.
 */
export function createGlow(onChange: () => void) {
    const state = { value: 0 };
    let warming = false;
    const cool = gsap
        .delayedCall(0.4, () => {
            warming = false;
            gsap.to(state, { value: 0, duration: 0.7, ease: "power1.inOut", overwrite: true, onUpdate: onChange });
        })
        .pause();

    return {
        get value() {
            return state.value;
        },
        warm() {
            cool.restart(true);
            if (warming) return;
            warming = true;
            gsap.to(state, { value: 1, duration: 0.12, overwrite: true, onUpdate: onChange });
        },
        kill() {
            cool.kill();
            gsap.killTweensOf(state);
        },
    };
}

/** A small dip and swell, the same beat the hero's circle gives when it sends a wave. */
export function beat(state: { scale: number }, onUpdate: () => void) {
    gsap.killTweensOf(state, "scale");
    // Two plain tweens, not a timeline, so killTweensOf(state) on unmount stops all of it.
    gsap.to(state, { scale: 0.7, duration: 0.09, ease: "power2.out", onUpdate });
    gsap.to(state, { scale: 1, duration: 0.35, delay: 0.09, ease: "back.out(3)", onUpdate });
}

interface Drawing {
    u: number;
    stages: readonly ShapeStage[];
    x: number;
    y: number;
    size: number;
    /** Stroke when the color has drained. */
    restColor: string;
    glow: number;
}

export function drawStage(path: SVGPathElement, { u, stages, x, y, size, restColor, glow }: Drawing) {
    const { radius, rotation, color } = stageAt(u, stages);
    path.setAttribute("d", shapePath(x, y, size, radius, rotation));
    path.setAttribute("stroke", gsap.utils.interpolate(restColor, color, glow));
}
