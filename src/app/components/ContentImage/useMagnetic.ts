"use client";

import { useCallback, useEffect, useRef, type RefObject } from "react";
import gsap from "gsap";

// How far the image leans when the cursor reaches its edge: a share of its size,
// so small photos don't slide over their captions, up to a cap in px.
const PULL = 0.03;
const PULL_MAX = 10;
// Past the edge the image keeps stretching after the cursor by this fraction…
const STRETCH = 0.1;
// …until the cursor is this far outside, where it lets go and snaps back.
const RELEASE_DISTANCE = 60;

const FOLLOW = { duration: 0.5, ease: "power3.out", overwrite: true };
const SNAP_BACK = { x: 0, y: 0, duration: 0.9, ease: "elastic.out(1, 0.45)", overwrite: true };

// Below `sm` galleries are scroll rails, which would clip a moving image.
const ENABLED_QUERY = "(hover: hover) and (pointer: fine) and (min-width: 640px) and (prefers-reduced-motion: no-preference)";

// Images sit closer together than RELEASE_DISTANCE, so grabbing one has to let
// go of its neighbour.
let releaseCurrent: (() => void) | null = null;

/** Signed distance from the center, split into the part inside the edge (-1..1) and the overshoot in px. */
function splitAxis(pointer: number, start: number, size: number) {
    const half = size / 2;
    const fromCenter = pointer - (start + half);
    const inside = gsap.utils.clamp(-half, half, fromCenter);
    return { lean: half ? inside / half : 0, overshoot: fromCenter - inside };
}

/**
 * Pulls `targetRef` toward the cursor once it enters `fieldRef`. The field must be
 * a separate, unmoving parent: measuring the target itself would feed its own
 * offset back into the pull.
 */
export function useMagnetic(fieldRef: RefObject<HTMLElement | null>, targetRef: RefObject<HTMLElement | null>) {
    const releaseRef = useRef<(() => void) | null>(null);

    const release = useCallback(() => releaseRef.current?.(), []);

    const engage = useCallback(
        (event: React.PointerEvent) => {
            const field = fieldRef.current;
            const target = targetRef.current;
            if (!field || !target || releaseRef.current || event.pointerType === "touch") return;
            if (!window.matchMedia(ENABLED_QUERY).matches) return;

            releaseCurrent?.();

            const pointer = { x: event.clientX, y: event.clientY };

            const letGo = () => {
                window.removeEventListener("pointermove", onMove);
                window.removeEventListener("scroll", update);
                document.documentElement.removeEventListener("pointerleave", letGo);
                releaseRef.current = null;
                releaseCurrent = null;
                gsap.to(target, SNAP_BACK);
            };

            const update = () => {
                const rect = field.getBoundingClientRect();
                const x = splitAxis(pointer.x, rect.left, rect.width);
                const y = splitAxis(pointer.y, rect.top, rect.height);
                if (Math.hypot(x.overshoot, y.overshoot) > RELEASE_DISTANCE) {
                    letGo();
                    return;
                }
                const pull = Math.min(PULL_MAX, Math.min(rect.width, rect.height) * PULL);
                gsap.to(target, {
                    x: x.lean * pull + x.overshoot * STRETCH,
                    y: y.lean * pull + y.overshoot * STRETCH,
                    ...FOLLOW,
                });
            };

            const onMove = (move: PointerEvent) => {
                pointer.x = move.clientX;
                pointer.y = move.clientY;
                update();
            };

            window.addEventListener("pointermove", onMove, { passive: true });
            // Scrolling moves the image away from a still cursor without a pointermove.
            window.addEventListener("scroll", update, { passive: true });
            document.documentElement.addEventListener("pointerleave", letGo);
            releaseRef.current = letGo;
            releaseCurrent = letGo;
            update();
        },
        [fieldRef, targetRef]
    );

    useEffect(() => {
        const target = targetRef.current;
        return () => {
            releaseRef.current?.();
            gsap.killTweensOf(target);
        };
    }, [targetRef]);

    return { engage, release };
}
