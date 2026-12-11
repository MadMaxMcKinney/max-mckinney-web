"use client";

import { useMemo } from "react";
import type { HeroSettings } from "@/lib/heroSettings";
import { hasSeenIntro, markIntroSeen } from "@/lib/introSession";
import HeroFrame from "./HeroFrame";
import HalftoneSequence from "./halftone/HalftoneSequence";
import { STAGES } from "./shapes";

const INTRO = "home-hero";

/** Multiplies the grid pitch. */
const GRID_SCALE: Record<HeroSettings["density"], number> = { fine: 0.75, standard: 1, coarse: 1.5 };
/** Overshoot for GSAP's `back.out`. */
const OVERSHOOT: Record<HeroSettings["bounce"], number> = { none: 0, subtle: 0.8, standard: 1.7, big: 3.2 };

interface HomeHeroProps {
    settings: HeroSettings;
    /** The bio. */
    children?: React.ReactNode;
    /** The rest of the page, which fades in along with the bio. */
    below?: React.ReactNode;
}

export default function HomeHero({ settings, children, below }: HomeHeroProps) {
    const { shapeColors, colorWave, playback, delay, speed, density, bounce, holdNav } = settings;
    const stages = useMemo(() => STAGES.map((stage, i) => ({ ...stage, color: shapeColors[i] })), [shapeColors]);

    // The intro reads its settings once, so a live-preview edit has to restart it,
    // even when this session has already seen it with the previous settings.
    const version = JSON.stringify(settings);

    if (playback === "never") {
        return (
            <HeroFrame hidden={false} stages={stages} below={below}>
                {children}
            </HeroFrame>
        );
    }

    return (
        <HalftoneSequence
            key={version}
            stages={stages}
            waveStages={colorWave ? stages : STAGES}
            gridScale={GRID_SCALE[density]}
            overshoot={OVERSHOOT[bounce]}
            delay={delay}
            speed={speed}
            holdNav={holdNav}
            skip={playback === "session" ? () => hasSeenIntro(INTRO, version) : undefined}
            onPlay={playback === "session" ? () => markIntroSeen(INTRO, version) : undefined}
            below={below}
        >
            {children}
        </HalftoneSequence>
    );
}
