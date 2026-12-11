"use client";

import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import Image from "next/image";
import gsap from "gsap";
import { MdClose } from "react-icons/md";
import { LightboxContext } from "./LightboxContext";
import type { LightboxItem } from "./types";

const OPEN = { duration: 0.65, ease: "expo.out" };
const CLOSE = { duration: 0.45, ease: "power3.inOut" };
const REDUCED = { duration: 0.15, ease: "none" };
const OPEN_RADIUS = 8;
// The caption and close button only appear over this last stretch of the flight.
const CHROME_START = 0.7;

const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function centerOf(rect: DOMRect) {
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
}

/**
 * Transform + clip that place the full-size image `progress` of the way from its
 * spot on the page (0) to its resting place in the lightbox (1). Scaling evenly
 * and clipping the overflow lets cropped thumbnails uncrop without distorting.
 */
function flightStyles(origin: HTMLElement, frame: HTMLElement, progress: number) {
    const to = frame.getBoundingClientRect();
    const crop = origin.getBoundingClientRect();
    const image = (origin.querySelector("img") ?? origin).getBoundingClientRect();

    const startScale = Math.max(image.width / to.width, image.height / to.height);
    const start = centerOf(image);
    const end = centerOf(to);
    const remaining = 1 - progress;

    const x = (start.x - end.x) * remaining;
    const y = (start.y - end.y) * remaining;
    const scale = gsap.utils.interpolate(startScale, 1, progress);

    const insetX = Math.max(0, (to.width - crop.width / startScale) / 2) * remaining;
    const insetY = Math.max(0, (to.height - crop.height / startScale) / 2) * remaining;
    const startRadius = parseFloat(getComputedStyle(origin).borderTopLeftRadius) || 0;
    const radius = gsap.utils.interpolate(startRadius, OPEN_RADIUS, progress) / scale;

    return {
        transform: `translate3d(${x}px, ${y}px, 0) scale(${scale})`,
        clipPath: `inset(${insetY}px ${insetX}px round ${radius}px)`,
    };
}

/**
 * Owns the one global lightbox. The whole animation is a single `progress` value
 * that is re-projected against live element positions every frame, so it can be
 * interrupted halfway and still lands correctly if the page reflowed while open.
 */
export default function LightboxProvider({ children }: { children: React.ReactNode }) {
    const [item, setItem] = useState<LightboxItem | null>(null);

    const dialogRef = useRef<HTMLDialogElement>(null);
    const backdropRef = useRef<HTMLDivElement>(null);
    const frameRef = useRef<HTMLDivElement>(null);
    const stageRef = useRef<HTMLDivElement>(null);
    const captionRef = useRef<HTMLParagraphElement>(null);
    const closeButtonRef = useRef<HTMLButtonElement>(null);

    const progressRef = useRef({ value: 0 });
    const closingRef = useRef(false);

    const render = useCallback((origin: HTMLElement, reduced: boolean) => {
        const frame = frameRef.current;
        const stage = stageRef.current;
        if (!frame || !stage || !backdropRef.current) return;

        const progress = progressRef.current.value;
        if (reduced || !origin.isConnected) {
            stage.style.opacity = String(progress);
        } else {
            Object.assign(stage.style, flightStyles(origin, frame, progress));
        }

        backdropRef.current.style.opacity = String(progress);
        const chromeOpacity = String(gsap.utils.clamp(0, 1, (progress - CHROME_START) / (1 - CHROME_START)));
        if (captionRef.current) captionRef.current.style.opacity = chromeOpacity;
        if (closeButtonRef.current) closeButtonRef.current.style.opacity = chromeOpacity;
    }, []);

    useLayoutEffect(() => {
        const dialog = dialogRef.current;
        if (!item || !dialog) return;

        const { origin } = item;
        const reduced = prefersReducedMotion();
        const progress = progressRef.current;
        const root = document.documentElement;
        const { overflow, scrollbarGutter } = root.style;

        // Reserve the scrollbar's space so locking scroll doesn't shift the page.
        if (window.innerWidth > root.clientWidth) root.style.scrollbarGutter = "stable";
        root.style.overflow = "hidden";

        dialog.showModal();
        closingRef.current = false;
        progress.value = 0;
        render(origin, reduced);
        if (!reduced) origin.style.visibility = "hidden";
        gsap.to(progress, { value: 1, ...(reduced ? REDUCED : OPEN), onUpdate: () => render(origin, reduced) });

        return () => {
            gsap.killTweensOf(progress);
            root.style.overflow = overflow;
            root.style.scrollbarGutter = scrollbarGutter;
            // Must be visible again before close(), which hands focus back to it.
            origin.style.visibility = "";
            dialog.close();
        };
    }, [item, render]);

    const close = useCallback(() => {
        if (!item || closingRef.current) return;
        closingRef.current = true;
        const reduced = prefersReducedMotion();
        gsap.to(progressRef.current, {
            value: 0,
            ...(reduced ? REDUCED : CLOSE),
            overwrite: true,
            onUpdate: () => render(item.origin, reduced),
            onComplete: () => setItem(null),
        });
    }, [item, render]);

    // Browser back/forward can navigate away underneath the open dialog.
    const pathname = usePathname();
    useEffect(() => setItem(null), [pathname]);

    return (
        <LightboxContext.Provider value={setItem}>
            {children}
            <dialog
                ref={dialogRef}
                aria-label={item?.alt || "Image"}
                onClick={close}
                onCancel={(event) => {
                    event.preventDefault();
                    close();
                }}
                // Browsers may force-close on a repeated Escape, skipping onCancel. The
                // event is async, so ignore it if another image has opened since.
                onClose={(event) => {
                    if (!event.currentTarget.open) setItem(null);
                }}
                className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none cursor-zoom-out overflow-hidden bg-transparent text-white outline-none backdrop:bg-transparent open:flex open:flex-col open:items-center open:justify-center"
            >
                {item && (
                    <>
                        <div ref={backdropRef} className="absolute inset-0 bg-black/95" />
                        <div
                            ref={frameRef}
                            className="relative shrink-0"
                            style={{
                                aspectRatio: item.ratio,
                                width: `min(92vw, ${82 * item.ratio}dvh${item.maxWidth ? `, ${item.maxWidth}px` : ""})`,
                            }}
                        >
                            <div ref={stageRef} className="absolute inset-0 will-change-transform">
                                {/* Already cached, so the first frame is never blank. */}
                                {item.previewSrc && <img src={item.previewSrc} alt="" decoding="sync" className="absolute inset-0 h-full w-full" />}
                                <Image src={item.src} alt={item.alt} fill loading="eager" sizes="92vw" />
                            </div>
                        </div>
                        {item.caption && (
                            <p ref={captionRef} className="relative mt-4 max-w-2xl px-6 text-center text-sm text-zinc-300">
                                {item.caption}
                            </p>
                        )}
                        <button
                            ref={closeButtonRef}
                            type="button"
                            aria-label="Close image"
                            className="absolute right-4 top-4 grid h-10 w-10 cursor-pointer place-items-center rounded-full border border-white/10 bg-[#0c0c12]/80 text-xl text-zinc-300 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                        >
                            <MdClose aria-hidden />
                        </button>
                    </>
                )}
            </dialog>
        </LightboxContext.Provider>
    );
}
