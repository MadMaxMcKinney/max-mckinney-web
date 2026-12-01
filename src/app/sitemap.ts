import type { MetadataRoute } from "next";

import { getAllPersonalProjects, getAllWorkProjects, getSiteSettings } from "@/app/fetchers";

// Regenerate alongside the frontend pages (see (frontend)/layout.tsx).
export const revalidate = 3600;

/** /sitemap.xml, built from published CMS content. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const [settings, work, personal] = await Promise.all([getSiteSettings(), getAllWorkProjects(), getAllPersonalProjects()]);
    const base = (settings?.siteUrl || "https://maxmckinney.com").replace(/\/+$/, "");

    return [
        { url: `${base}/`, changeFrequency: "monthly", priority: 1 },
        { url: `${base}/about`, changeFrequency: "yearly", priority: 0.8 },
        { url: `${base}/personal`, changeFrequency: "monthly", priority: 0.8 },
        ...work.map((p) => ({ url: `${base}/work/${p.slug}`, lastModified: p.updatedAt, priority: 0.7 })),
        // Projects that open their external link directly aren't linked from the site.
        ...personal.filter((p) => !p.openLinkDirectly).map((p) => ({ url: `${base}/personal/${p.slug}`, lastModified: p.updatedAt, priority: 0.6 })),
    ];
}
