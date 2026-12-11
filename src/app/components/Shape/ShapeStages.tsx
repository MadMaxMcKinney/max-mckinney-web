"use client";

import { createContext, useContext, useMemo } from "react";
import { STAGES, type ShapeStage } from "@/app/components/Hero/shapes";

const ShapeStagesContext = createContext<readonly ShapeStage[]>(STAGES);

/** The mark's six stages, circle → square, in the colors set in the CMS. */
export const useShapeStages = () => useContext(ShapeStagesContext);

interface ShapeStagesProviderProps {
    /** One `#RRGGBB` per stage. */
    colors: readonly string[];
    children: React.ReactNode;
}

export default function ShapeStagesProvider({ colors, children }: ShapeStagesProviderProps) {
    // A route refresh sends a new but equal array, which shouldn't restart animations.
    const key = colors.join();
    const stages = useMemo(() => key.split(",").map((color, i) => ({ ...STAGES[i], color })), [key]);

    return <ShapeStagesContext value={stages}>{children}</ShapeStagesContext>;
}
