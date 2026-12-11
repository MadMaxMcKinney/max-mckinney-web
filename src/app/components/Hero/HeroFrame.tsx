import React from "react";
import { Tooltip } from "@/app/components/Tooltip";
import { MARK_HEIGHT, MARK_STROKE, MARK_WIDTH, STAGES, markPath, type ShapeStage } from "./shapes";

export const HERO_WORDS = ["developer.", "designer.", "leader."] as const;

// Same stacking as the Lottie mark: yellow on top, the circle at the bottom.
const PAINT_ORDER = [0, 5, 4, 3, 2, 1];

interface HeroFrameProps {
    ref?: React.Ref<HTMLDivElement>;
    /** Decorative layer covering the first viewport; hidden once the intro settles. */
    overlay?: React.ReactNode;
    /** Content under the headline (the bio). */
    children?: React.ReactNode;
    /** Anything after the bio, at full page width. */
    below?: React.ReactNode;
    stages?: readonly ShapeStage[];
    /** Starts hidden so server-rendered content can't flash before the intro. */
    hidden?: boolean;
}

/**
 * The hero's resting state. The intro animates *towards* this markup through the
 * `data-hero` hooks rather than redefining it.
 */
export default function HeroFrame({ ref, overlay, children, below, stages = STAGES, hidden = true }: HeroFrameProps) {
    return (
        <div ref={ref} data-hero="root" className="relative" style={hidden ? { visibility: "hidden" } : undefined}>
            <div className="px-6">
                <div className="flex items-end relative pt-32 pb-8 md:pt-36 md:pb-16">
                    <div className="contained-content z-10 flex flex-col gap-3 items-start">
                        <div className="mb-2" data-hero="mark">
                            <Tooltip edges={8} content={<>Well, aren't you curious? My work has always spanned disciplines, these shapes abstractly represent that.</>}>
                                <svg width={MARK_WIDTH} height={MARK_HEIGHT} viewBox={`0 0 ${MARK_WIDTH} ${MARK_HEIGHT}`} fill="none" strokeWidth={MARK_STROKE} overflow="visible" aria-hidden="true">
                                    {PAINT_ORDER.map((i) => (
                                        <path key={i} data-hero="shape" data-stage={i} d={markPath(stages[i])} stroke={stages[i].color} />
                                    ))}
                                </svg>
                            </Tooltip>
                        </div>
                        {HERO_WORDS.map((word, i) => (
                            <h1 key={word} data-hero="word" className={`font-medium text-6xl text-white sm:text-7xl md:text-9xl ${i === 1 ? "pt-1 md:pt-2" : ""}`}>
                                {word}
                            </h1>
                        ))}
                    </div>
                </div>
                <div data-hero="bio" className="contained-content mt-12">
                    {children}
                </div>
                {below ? <div data-hero="below">{below}</div> : null}
            </div>
            {overlay ? (
                <div data-hero="overlay" aria-hidden="true" className="absolute inset-x-0 top-0 h-svh overflow-hidden pointer-events-none z-20">
                    {overlay}
                </div>
            ) : null}
        </div>
    );
}
