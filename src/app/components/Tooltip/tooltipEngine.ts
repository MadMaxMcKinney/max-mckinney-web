import gsap from "gsap";
import type { ShapeStage } from "@/app/components/Hero/shapes";
import { prefersReducedMotion } from "@/app/components/Hero/useHeroTimeline";
import { draw, enter, exit, swap, type TooltipState } from "./squareOff";

// Tooltip trails the cursor by this offset so it never sits under the pointer.
const OFFSET_X = 16;
const OFFSET_Y = 18;
// Velocity → tilt: how hard horizontal speed leans the tooltip, and the cap.
const TILT_FACTOR = 0.6;
const TILT_MAX = 12;
// Rotation eases back to neutral this long after the cursor stops moving.
const SETTLE_MS = 90;
// Keep the tooltip at least this far from any viewport edge.
const EDGE_MARGIN = 8;
// Long enough to cross the gap between two neighbouring triggers without closing.
const HIDE_GRACE_MS = 50;
// Above this the tooltip is open enough that a new trigger is a swap, not an entrance.
const SWAP_THRESHOLD = 0.4;

export type TooltipEngine = ReturnType<typeof createTooltipEngine>;

/**
 * Drives the one tooltip element. Pointer events only move targets in `state`; a
 * ticker that runs while the tooltip is on screen draws it, so following the
 * cursor never re-renders React.
 */
export function createTooltipEngine(root: HTMLElement, stages: readonly ShapeStage[], onClosed: () => void) {
    const part = (name: string) => root.querySelector<HTMLElement>(`[data-tooltip="${name}"]`)!;
    const parts = { shell: part("shell"), outline: part("outline"), content: part("content") };
    const { content } = parts;

    const state: TooltipState = { pop: 0, grow: 0, ink: 0, u: 0, heat: 0, w: 0, h: 0, edge: 0, flipX: false, flipY: false, x: 0, y: 0 };
    const lean = { rotation: 0 };
    const fade = { alpha: 1 };
    // `top` is where to flip above: the cursor itself, or the anchor's top edge.
    const cursor = { x: 0, y: 0, top: 0 };
    const target = { w: 0, h: 0 };

    let wanted = false;
    let running = false;
    let anchor: Element | undefined;
    let timeline: gsap.core.Timeline | undefined;
    let hideTimer = 0;
    let settleTimer = 0;

    const moveX = gsap.quickTo(state, "x", { duration: 0.28, ease: "power3" });
    const moveY = gsap.quickTo(state, "y", { duration: 0.28, ease: "power3" });
    const leanTo = gsap.quickTo(lean, "rotation", { duration: 0.4, ease: "power2" });

    const follow = (x: number, y: number) => {
        cursor.x = x;
        cursor.y = y;
        cursor.top = anchor ? anchor.getBoundingClientRect().top : y;
    };

    const move = (jump: boolean) => {
        state.flipX = cursor.x + OFFSET_X + target.w > window.innerWidth - EDGE_MARGIN;
        state.flipY = cursor.y + OFFSET_Y + target.h > window.innerHeight - EDGE_MARGIN;
        const x = state.flipX ? Math.max(EDGE_MARGIN, cursor.x - OFFSET_X - target.w) : cursor.x + OFFSET_X;
        const y = state.flipY ? Math.max(EDGE_MARGIN, cursor.top - OFFSET_Y - target.h) : cursor.y + OFFSET_Y;
        if (jump) {
            moveX(x, x);
            moveY(y, y);
            state.x = x;
            state.y = y;
        } else {
            moveX(x);
            moveY(y);
        }
    };

    const onPointerMove = (event: PointerEvent) => {
        // Once the pointer has left the trigger, hold still rather than fly after it.
        if (anchor || hideTimer || !wanted) return;
        const dx = event.clientX - cursor.x;
        follow(event.clientX, event.clientY);
        const reduced = prefersReducedMotion();
        move(reduced);
        if (reduced) return;

        leanTo(gsap.utils.clamp(-TILT_MAX, TILT_MAX, dx * TILT_FACTOR));
        window.clearTimeout(settleTimer);
        settleTimer = window.setTimeout(() => leanTo(0), SETTLE_MS);
    };

    const onScroll = () => {
        if (!anchor) return;
        const box = anchor.getBoundingClientRect();
        follow(box.left, box.bottom);
        move(true);
    };

    const onPointerDown = (event: PointerEvent) => {
        if (anchor && !anchor.contains(event.target as Node)) hide();
    };

    const render = () => {
        draw(parts, state, stages);
        root.style.transform = `translate3d(${state.x}px, ${state.y}px, 0) rotate(${lean.rotation}deg)`;
        root.style.opacity = String(fade.alpha);
        if (!wanted && !timeline?.isActive()) stop();
    };

    const start = () => {
        if (running) return;
        running = true;
        Object.assign(state, { pop: 0, grow: 0, ink: 0, u: 0, heat: 1 });
        fade.alpha = 1;
        leanTo(0, 0);
        move(true);
        gsap.ticker.add(render);
        window.addEventListener("pointermove", onPointerMove);
        window.addEventListener("pointerdown", onPointerDown);
        window.addEventListener("scroll", onScroll, { passive: true });
    };

    const stop = () => {
        if (!running) return;
        running = false;
        gsap.ticker.remove(render);
        window.removeEventListener("pointermove", onPointerMove);
        window.removeEventListener("pointerdown", onPointerDown);
        window.removeEventListener("scroll", onScroll);
        root.style.visibility = "hidden";
        onClosed();
    };

    const measure = () => {
        target.w = content.offsetWidth;
        target.h = content.offsetHeight;
        const radius = getComputedStyle(content).borderTopLeftRadius;
        const px = parseFloat(radius) * (radius.endsWith("%") ? target.h / 100 : 1);
        return Math.min(px, target.h / 2);
    };

    const resize = (instant: boolean) => {
        const edge = measure();
        const size = { ...target, edge };
        gsap.killTweensOf(state, "w,h,edge");
        if (instant) Object.assign(state, size);
        else gsap.to(state, { ...size, duration: 0.24, ease: "power3.out" });
    };

    /** Call once React has rendered the new content, so it can be measured. */
    const present = () => {
        if (!wanted) return;
        const reduced = prefersReducedMotion();
        const swapping = running && state.grow > SWAP_THRESHOLD;
        resize(reduced || !running);
        start();
        move(reduced);

        timeline?.kill();
        timeline = gsap.timeline();
        (swapping ? swap : enter)(timeline, state);
        if (reduced) {
            timeline.progress(1).kill();
            timeline = gsap.timeline().fromTo(fade, { alpha: swapping ? 1 : 0 }, { alpha: 1, duration: 0.15, ease: "none" });
        }
        render();
        root.style.visibility = "visible";
    };

    const close = () => {
        hideTimer = 0;
        wanted = false;
        timeline?.kill();
        timeline = gsap.timeline();
        if (prefersReducedMotion()) timeline.to(fade, { alpha: 0, duration: 0.12, ease: "none" });
        else exit(timeline, state);
        leanTo(0);
    };

    const hide = () => {
        if (!wanted || hideTimer) return;
        hideTimer = window.setTimeout(close, HIDE_GRACE_MS);
    };

    const aim = (x: number, y: number, nextAnchor?: Element) => {
        window.clearTimeout(hideTimer);
        hideTimer = 0;
        wanted = true;
        anchor = nextAnchor;
        follow(x, y);
    };

    // Images inside a tooltip can change its size after it has opened.
    const observer = new ResizeObserver(() => {
        if (!running || !wanted || (content.offsetWidth === target.w && content.offsetHeight === target.h)) return;
        resize(false);
        move(false);
    });
    observer.observe(content);

    const destroy = () => {
        observer.disconnect();
        window.clearTimeout(hideTimer);
        window.clearTimeout(settleTimer);
        timeline?.kill();
        wanted = false;
        stop();
        gsap.killTweensOf([state, lean, fade]);
    };

    return { aim, present, hide, destroy };
}
