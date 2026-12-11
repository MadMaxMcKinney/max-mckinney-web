"use client";

import { createContext, useContext, useMemo } from "react";
import { usePathname } from "next/navigation";
import { hasSeenIntro, markIntroSeen } from "@/lib/introSession";
import { normalizePath } from "@/lib/normalizePath";

/** Returns whether the current page visit should animate in. Call from an effect. */
type ShouldPlay = () => boolean;

const PageIntroContext = createContext<ShouldPlay>(() => true);

export const usePageIntro = () => useContext(PageIntroContext);

/** Lets each page's entrance animations play once, until the site is refreshed. */
export default function PageIntroProvider({ children }: { children: React.ReactNode }) {
    const path = normalizePath(usePathname());

    const shouldPlay = useMemo<ShouldPlay>(() => {
        // Settled once per visit: the first element to ask marks the page as seen,
        // and everything else on it still has to animate along.
        let play: boolean | undefined;
        return () => {
            if (play === undefined) {
                play = !hasSeenIntro(path);
                markIntroSeen(path);
            }
            return play;
        };
    }, [path]);

    return <PageIntroContext value={shouldPlay}>{children}</PageIntroContext>;
}
