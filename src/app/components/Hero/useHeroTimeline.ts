"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import gsap from "gsap";

export interface HeroElements {
    root: HTMLDivElement;
    overlay: HTMLElement | null;
    mark: HTMLElement;
    markSvg: SVGSVGElement;
    /** Ordered circle → square, matching `STAGES` (DOM order differs, for stacking). */
    shapes: SVGPathElement[];
    words: HTMLHeadingElement[];
    bio: HTMLElement;
    /** Page content after the bio, if the hero wraps any. */
    below: HTMLElement | null;
}

export type BuildHero = (tl: gsap.core.Timeline, el: HeroElements) => void | (() => void);

export const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const FONT_TIMEOUT_MS = 1500;

function collect(root: HTMLDivElement): HeroElements {
    const all = <T extends Element>(name: string) => Array.from(root.querySelectorAll<T>(`[data-hero="${name}"]`));
    const mark = all<HTMLElement>("mark")[0];
    return {
        root,
        overlay: all<HTMLElement>("overlay")[0] ?? null,
        mark,
        markSvg: mark.querySelector("svg")!,
        shapes: all<SVGPathElement>("shape").sort((a, b) => Number(a.dataset.stage) - Number(b.dataset.stage)),
        words: all<HTMLHeadingElement>("word"),
        bio: all<HTMLElement>("bio")[0],
        below: all<HTMLElement>("below")[0] ?? null,
    };
}

/**
 * Plays a hero intro once, then reverts everything it touched. `build` fills a
 * paused timeline, and everything visible must be a pure function of its time.
 * When `skip` returns true the hero goes straight to its resting state.
 */
export function useHeroTimeline(build: BuildHero, skip: () => boolean) {
    const rootRef = useRef<HTMLDivElement>(null);
    const buildRef = useRef(build);
    const skipRef = useRef(skip);
    useLayoutEffect(() => {
        buildRef.current = build;
        skipRef.current = skip;
    });

    useEffect(() => {
        const root = rootRef.current;
        if (!root) return;

        const el = collect(root);
        let ctx: gsap.Context | undefined;
        let cancelled = false;

        const settle = () => {
            window.removeEventListener("resize", onResize);
            ctx?.revert();
            ctx = undefined;
            root.style.visibility = "visible";
            if (el.overlay) el.overlay.style.display = "none";
        };

        // Intros measure the layout once, so a width change mid-flight skips to the end.
        const width = window.innerWidth;
        const onResize = () => {
            if (window.innerWidth !== width) settle();
        };

        const start = () => {
            if (cancelled) return;
            if (skipRef.current()) {
                settle();
                return;
            }
            if (el.overlay) el.overlay.style.display = "";
            root.style.visibility = "visible";

            let timeline!: gsap.core.Timeline;
            ctx = gsap.context(() => {
                timeline = gsap.timeline({ paused: true });
                return buildRef.current(timeline, el) ?? undefined;
            }, root);
            // Force a full first render so nothing shows in its resting state.
            timeline.progress(1, true).progress(0, true).time(0.0001).time(0);

            window.addEventListener("resize", onResize);
            timeline.eventCallback("onComplete", settle);
            timeline.play();
        };

        Promise.race([document.fonts.ready, new Promise((resolve) => setTimeout(resolve, FONT_TIMEOUT_MS))]).then(start);

        return () => {
            cancelled = true;
            window.removeEventListener("resize", onResize);
            ctx?.revert();
        };
    }, []);

    return rootRef;
}
