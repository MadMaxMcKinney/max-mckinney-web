"use client";

import { useMemo } from "react";
import type { HeroSettings } from "@/lib/heroSettings";
import HeroFrame from "./HeroFrame";
import HalftoneSequence from "./halftone/HalftoneSequence";
import { STAGES } from "./shapes";

const SEEN_KEY = "home-hero-seen";

/** Multiplies the grid pitch. */
const GRID_SCALE: Record<HeroSettings["density"], number> = { fine: 0.75, standard: 1, coarse: 1.5 };
/** Overshoot for GSAP's `back.out`. */
const OVERSHOOT: Record<HeroSettings["bounce"], number> = { none: 0, subtle: 0.8, standard: 1.7, big: 3.2 };

// Storage throws when the visitor blocks site data; the intro then just plays.
const session = {
    seen: () => {
        try {
            return sessionStorage.getItem(SEEN_KEY) !== null;
        } catch {
            return false;
        }
    },
    markSeen: () => {
        try {
            sessionStorage.setItem(SEEN_KEY, "1");
        } catch {}
    },
};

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

    if (playback === "never") {
        return (
            <HeroFrame hidden={false} stages={stages} below={below}>
                {children}
            </HeroFrame>
        );
    }

    return (
        <HalftoneSequence
            // The intro reads its settings once, so a live-preview edit has to restart it.
            key={JSON.stringify(settings)}
            stages={stages}
            waveStages={colorWave ? stages : STAGES}
            gridScale={GRID_SCALE[density]}
            overshoot={OVERSHOOT[bounce]}
            delay={delay}
            speed={speed}
            holdNav={holdNav}
            skip={playback === "session" ? session.seen : undefined}
            onPlay={playback === "session" ? session.markSeen : undefined}
            below={below}
        >
            {children}
        </HalftoneSequence>
    );
}
