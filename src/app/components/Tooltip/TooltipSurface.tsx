"use client";

import { forwardRef } from "react";
import type { TooltipContent, TooltipEdges, TooltipLength, TooltipPadding } from "./types";

interface TooltipSurfaceProps {
    content: TooltipContent;
    edges?: TooltipEdges;
    padding?: TooltipPadding;
}

// A very large radius reads as a pill — the default look.
const PILL_RADIUS = "9999px";
// Defaults matching the original px-3.5 / py-2.
const DEFAULT_PADDING_X = "0.875rem";
const DEFAULT_PADDING_Y = "0.5rem";

const toLength = (value: TooltipLength | undefined) => (value === undefined ? undefined : typeof value === "number" ? `${value}px` : value);

const toRadius = (edges: TooltipEdges | undefined) => (edges === undefined ? PILL_RADIUS : typeof edges === "number" ? `${edges}px` : edges);

function resolvePadding(padding: TooltipPadding | undefined) {
    if (padding === undefined) {
        return { paddingTop: DEFAULT_PADDING_Y, paddingRight: DEFAULT_PADDING_X, paddingBottom: DEFAULT_PADDING_Y, paddingLeft: DEFAULT_PADDING_X };
    }
    if (typeof padding === "number" || typeof padding === "string") {
        const all = toLength(padding);
        return { paddingTop: all, paddingRight: all, paddingBottom: all, paddingLeft: all };
    }
    const x = toLength(padding.x);
    const y = toLength(padding.y);
    return {
        paddingTop: toLength(padding.top) ?? y ?? DEFAULT_PADDING_Y,
        paddingRight: toLength(padding.right) ?? x ?? DEFAULT_PADDING_X,
        paddingBottom: toLength(padding.bottom) ?? y ?? DEFAULT_PADDING_Y,
        paddingLeft: toLength(padding.left) ?? x ?? DEFAULT_PADDING_X,
    };
}

/**
 * The single floating element that every trigger shares, sized and animated by
 * the tooltip engine. The box is drawn apart from its content: the shell and
 * outline resize and turn freely while the content keeps its final layout and is
 * only clipped, so text never reflows or scales.
 */
const TooltipSurface = forwardRef<HTMLDivElement, TooltipSurfaceProps>(function TooltipSurface({ content, edges, padding }, ref) {
    return (
        <div ref={ref} role="tooltip" aria-hidden="true" className="pointer-events-none fixed left-0 top-0 z-9999" style={{ willChange: "transform", visibility: "hidden" }}>
            <div data-tooltip="shell" className="absolute left-0 top-0 border border-white/10 bg-[#0c0c12]/95 shadow-xl shadow-black/40 backdrop-blur-xs" />
            <div data-tooltip="outline" className="absolute left-0 top-0 border-[1.5px] opacity-0" />
            <div
                data-tooltip="content"
                className="absolute left-0 top-0 flex w-max max-w-xs items-center gap-2 border border-transparent text-sm font-medium text-zinc-100"
                style={{ borderRadius: toRadius(edges), ...resolvePadding(padding) }}
            >
                {content}
            </div>
        </div>
    );
});

export default TooltipSurface;
