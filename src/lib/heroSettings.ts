import { STAGES } from "../app/components/Hero/shapes";

/**
 * The home hero's settings, shared by the Payload global that edits them and the
 * component that plays them, so both agree on defaults and limits.
 */
export interface HeroSettings {
    /** Circle → square, one `#RRGGBB` per shape. */
    shapeColors: string[];
    colorWave: boolean;
    playback: "always" | "session" | "never";
    /** Seconds of empty page before the intro. */
    delay: number;
    /** Playback rate: 2 is twice as fast. */
    speed: number;
    density: "fine" | "standard" | "coarse";
    bounce: "none" | "subtle" | "standard" | "big";
    holdNav: boolean;
}

export const SHAPE_COLOR_FIELDS = ["circle", "second", "third", "fourth", "fifth", "square"] as const;

export const HERO_LIMITS = {
    delay: { min: 0, max: 3 },
    speed: { min: 0.5, max: 2 },
} as const;

export const DEFAULT_HERO_SETTINGS: HeroSettings = {
    shapeColors: STAGES.map((stage) => stage.color),
    colorWave: true,
    playback: "session",
    delay: 0.6,
    speed: 1,
    density: "standard",
    bounce: "standard",
    holdNav: true,
};

type Nullable<T> = { [K in keyof T]?: T[K] | null };

/** The Payload global's shape, kept structural because its generated type is built from a config that imports this file. */
export type HeroSettingsDoc = Nullable<Omit<HeroSettings, "shapeColors">> & {
    shapeColors?: Nullable<Record<(typeof SHAPE_COLOR_FIELDS)[number], string>>;
};

const clamp = (value: number, { min, max }: { min: number; max: number }) => Math.min(Math.max(value, min), max);

/** Fills anything unset with its default; nothing is saved until the global is first edited. */
export function resolveHeroSettings(doc: HeroSettingsDoc | null | undefined): HeroSettings {
    const defaults = DEFAULT_HERO_SETTINGS;
    return {
        shapeColors: SHAPE_COLOR_FIELDS.map((name, i) => doc?.shapeColors?.[name] || defaults.shapeColors[i]),
        colorWave: doc?.colorWave ?? defaults.colorWave,
        playback: doc?.playback ?? defaults.playback,
        delay: clamp(doc?.delay ?? defaults.delay, HERO_LIMITS.delay),
        speed: clamp(doc?.speed ?? defaults.speed, HERO_LIMITS.speed),
        density: doc?.density ?? defaults.density,
        bounce: doc?.bounce ?? defaults.bounce,
        holdNav: doc?.holdNav ?? defaults.holdNav,
    };
}
