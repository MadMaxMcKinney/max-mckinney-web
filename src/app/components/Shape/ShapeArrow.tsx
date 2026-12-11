"use client";

import { useRef } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { LAST_STAGE } from "@/app/components/Hero/halftone/math";
import { shapePath } from "@/app/components/Hero/shapes";
import { prefersReducedMotion } from "@/app/components/Hero/useHeroTimeline";
import { drawStage } from "./ink";
import { useShapeStages } from "./ShapeStages";

const SIZE = 9;
/** The line starts short rather than at nothing: a lone circle reads as a bullet, not a link. */
const LINE_START = 1;
const FROM = 14;
const TO = 34;

/** Stands in for a link's arrow: hovering or focusing the link sends the circle across to become a square. */
export default function ShapeArrow({ className = "" }: { className?: string }) {
    const stages = useShapeStages();
    const svg = useRef<SVGSVGElement>(null);
    const shape = useRef<SVGPathElement>(null);
    const trail = useRef<SVGPathElement>(null);

    useGSAP(
        (_, contextSafe) => {
            const link = svg.current?.closest("a");
            if (!link || !contextSafe) return;
            const state = { u: 0 };

            const draw = () => {
                const x = FROM + (TO - FROM) * (state.u / LAST_STAGE);
                drawStage(shape.current!, { u: state.u, stages, x, y: 6, size: SIZE, restColor: "#ffffff", glow: Math.min(state.u * 2, 1) });
                trail.current!.setAttribute("d", `M${LINE_START} 6H${x}`);
            };

            const travel = contextSafe((to: number) => {
                gsap.to(state, { u: to, duration: prefersReducedMotion() ? 0 : 0.36, ease: "power2.out", overwrite: true, onUpdate: draw });
            });
            const enter = (event: PointerEvent) => event.pointerType === "mouse" && travel(LAST_STAGE);
            const focus = () => link.matches(":focus-visible") && travel(LAST_STAGE);
            const leave = () => travel(0);

            link.addEventListener("pointerenter", enter);
            link.addEventListener("pointerleave", leave);
            link.addEventListener("focus", focus);
            link.addEventListener("blur", leave);
            return () => {
                link.removeEventListener("pointerenter", enter);
                link.removeEventListener("pointerleave", leave);
                link.removeEventListener("focus", focus);
                link.removeEventListener("blur", leave);
            };
        },
        { dependencies: [stages] }
    );

    return (
        <svg ref={svg} aria-hidden="true" width={40} height={12} viewBox="0 0 40 12" fill="none" className={`shrink-0 ${className}`}>
            <path ref={trail} stroke="white" strokeOpacity={0.5} d={`M${LINE_START} 6H${FROM}`} />
            <path ref={shape} className="fill-black" stroke="#ffffff" strokeWidth={1.5} d={shapePath(FROM, 6, SIZE, stages[0].radius, 0)} />
        </svg>
    );
}
