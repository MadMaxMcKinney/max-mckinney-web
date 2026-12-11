"use client";

import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useShapeStages } from "@/app/components/Shape";
import { TooltipContext } from "./TooltipContext";
import TooltipSurface from "./TooltipSurface";
import { createTooltipEngine, type TooltipEngine } from "./tooltipEngine";
import type { TooltipContent, TooltipController, TooltipEdges, TooltipPadding } from "./types";

interface Request {
    content: TooltipContent;
    edges?: TooltipEdges;
    padding?: TooltipPadding;
}

/**
 * Owns the one global tooltip. Triggers call `show`/`hide` via context; React
 * renders what it says, and the engine handles where it is and how it moves.
 */
export default function TooltipProvider({ children }: { children: React.ReactNode }) {
    const stages = useShapeStages();
    const surfaceRef = useRef<HTMLDivElement>(null);
    const engineRef = useRef<TooltipEngine | null>(null);
    const [request, setRequest] = useState<Request | null>(null);

    useLayoutEffect(() => {
        if (!surfaceRef.current) return;
        const engine = createTooltipEngine(surfaceRef.current, stages, () => setRequest(null));
        engineRef.current = engine;
        return engine.destroy;
    }, [stages]);

    useLayoutEffect(() => {
        if (request) engineRef.current?.present();
    }, [request]);

    const show = useCallback<TooltipController["show"]>((content, clientX, clientY, edges, padding, anchor) => {
        engineRef.current?.aim(clientX, clientY, anchor);
        setRequest({ content, edges, padding });
    }, []);
    const hide = useCallback(() => engineRef.current?.hide(), []);

    // Client-side navigation unmounts the trigger without firing pointerleave,
    // so the tooltip would otherwise stay floating. Hide on route change.
    const pathname = usePathname();
    useEffect(() => {
        hide();
    }, [pathname, hide]);

    const controller = useMemo<TooltipController>(() => ({ show, hide }), [show, hide]);

    return (
        <TooltipContext.Provider value={controller}>
            {children}
            <TooltipSurface ref={surfaceRef} content={request?.content} edges={request?.edges} padding={request?.padding} />
        </TooltipContext.Provider>
    );
}
