"use client";

import { RefreshRouteOnSave as PayloadRefreshRouteOnSave } from "@payloadcms/live-preview-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { getServerSideURL } from "@/lib/getServerSideURL";

/**
 * Listens for Payload Live Preview save events (when this page is rendered inside
 * the admin preview iframe) and refreshes the route so the pane reflects the
 * saved content.
 *
 * Only mounted inside the admin preview iframe. Payload's RefreshRouteOnSave calls
 * `router.refresh()` once on mount regardless of context; on a `notFound()` route
 * that refresh remounts the component and re-fires the refresh, producing an
 * infinite page-refresh loop for normal visitors hitting a missing project URL.
 * Gating on `window.self !== window.top` keeps it out of the tree for everyone
 * except the live-preview iframe, where the refresh behaviour is wanted.
 */
export default function RefreshRouteOnSave() {
    const router = useRouter();
    const [inPreviewFrame, setInPreviewFrame] = useState(false);

    useEffect(() => {
        setInPreviewFrame(window.self !== window.top);
    }, []);

    if (!inPreviewFrame) return null;
    return <PayloadRefreshRouteOnSave refresh={() => router.refresh()} serverURL={getServerSideURL()} />;
}
