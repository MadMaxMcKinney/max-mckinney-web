import type { MetadataRoute } from "next";

import { getSiteSettings } from "@/app/fetchers";

export const revalidate = 3600;

/** /robots.txt: crawl the public site, keep the CMS admin and API out of indexes. */
export default async function robots(): Promise<MetadataRoute.Robots> {
    const settings = await getSiteSettings();
    const base = (settings?.siteUrl || "https://maxmckinney.com").replace(/\/+$/, "");
    return {
        rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api", "/next"] },
        sitemap: `${base}/sitemap.xml`,
    };
}
