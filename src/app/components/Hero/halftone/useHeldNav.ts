"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import gsap from "gsap";

const revealEase = gsap.parseEase("power3.out");

/**
 * Keeps the site nav hidden until an intro reveals it, replacing the nav's own
 * fade-in. Written as plain styles because the intro's GSAP context reverts when
 * it finishes, which would put the nav back to hidden.
 */
export function useHeldNav(held: boolean, skip: () => boolean) {
    // Only the answer at mount matters: the intro marks itself as seen once it starts.
    const skipRef = useRef(skip);
    const nav = useMemo(() => {
        const find = () => document.getElementById("SiteNav");
        return {
            reveal(progress: number) {
                const header = find();
                if (!header) return;
                const eased = revealEase(progress);
                header.style.visibility = progress > 0 ? "visible" : "hidden";
                header.style.opacity = String(eased);
                header.style.transform = progress < 1 ? `translateY(${-100 * (1 - eased)}%)` : "none";
            },
            takeOver() {
                gsap.killTweensOf(find());
            },
        };
    }, []);

    useLayoutEffect(() => {
        // A skipped intro would never reveal the nav, so leave it to its own fade-in.
        if (!held || skipRef.current()) return;
        nav.takeOver();
        nav.reveal(0);
        return () => nav.reveal(1);
    }, [held, nav]);

    return nav.reveal;
}
