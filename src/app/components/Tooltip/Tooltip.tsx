"use client";

import React, { useCallback, useEffect, useRef } from "react";
import { useTooltipController } from "./TooltipContext";
import type { TooltipContent, TooltipEdges, TooltipPadding } from "./types";

interface TooltipProps {
    /** What the floating tooltip shows — text, an icon, or both. */
    content: TooltipContent;
    children: React.ReactNode;
    /** Corner rounding (px number or CSS string). Lower for longer content. */
    edges?: TooltipEdges;
    /** Inner padding — a single value for all sides, or per-edge (top/right/bottom/left, x/y). */
    padding?: TooltipPadding;
    /** Element to render as the hover target. Defaults to an inline span. */
    as?: React.ElementType;
    className?: string;
}

/**
 * Primary API. Wrap anything to give it a cursor-following tooltip:
 *
 *   <Tooltip content={<><Icon /> Built with GSAP</>}>
 *       <button>Hover me</button>
 *   </Tooltip>
 *
 * It also opens on keyboard focus of the link or button around or inside it, and
 * on tap unless the trigger is part of a link. Rendering our own wrapper element
 * sidesteps the ref/cloneElement fragility of injecting handlers into `children`.
 */
export default function Tooltip({ content, children, edges, padding, as: Component = "span", className }: TooltipProps) {
    const { show, hide } = useTooltipController();
    const ref = useRef<HTMLElement>(null);
    const latest = useRef({ content, edges, padding });
    useEffect(() => {
        latest.current = { content, edges, padding };
    });

    const showAnchored = useCallback(() => {
        const el = ref.current;
        if (!el) return;
        const box = el.getBoundingClientRect();
        const next = latest.current;
        show(next.content, box.left, box.bottom, next.edges, next.padding, el);
    }, [show]);

    useEffect(() => {
        const host = ref.current?.closest("a, button") ?? ref.current;
        if (!host) return;
        const onFocus = (event: Event) => {
            if ((event.target as Element).matches(":focus-visible")) showAnchored();
        };
        host.addEventListener("focusin", onFocus);
        host.addEventListener("focusout", hide);
        return () => {
            host.removeEventListener("focusin", onFocus);
            host.removeEventListener("focusout", hide);
        };
    }, [showAnchored, hide]);

    const onPointerEnter = (event: React.PointerEvent) => {
        if (event.pointerType !== "touch") show(content, event.clientX, event.clientY, edges, padding);
    };
    const onPointerLeave = (event: React.PointerEvent) => {
        if (event.pointerType !== "touch") hide();
    };
    const onPointerUp = (event: React.PointerEvent) => {
        if (event.pointerType === "touch" && !ref.current?.closest("a")) showAnchored();
    };

    return (
        <Component ref={ref} className={className} onPointerEnter={onPointerEnter} onPointerLeave={onPointerLeave} onPointerUp={onPointerUp}>
            {children}
        </Component>
    );
}
