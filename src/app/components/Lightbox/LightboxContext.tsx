"use client";

import { createContext, useContext } from "react";
import type { LightboxItem } from "./types";

export const LightboxContext = createContext<((item: LightboxItem) => void) | null>(null);

export function useLightbox() {
    const open = useContext(LightboxContext);
    if (!open) throw new Error("useLightbox must be used within a LightboxProvider");
    return open;
}
