import { revalidatePath } from "next/cache";
import type { CollectionAfterChangeHook, CollectionAfterDeleteHook, GlobalAfterChangeHook, PayloadRequest } from "payload";

/**
 * On-demand ISR for the frontend. The (frontend) layout still revalidates every
 * hour as a fallback, but these hooks purge the affected pages as soon as an
 * editor publishes, unpublishes or deletes content, so changes go live
 * immediately instead of up to an hour later.
 *
 * Draft autosaves don't touch the live site, so they never trigger a purge.
 * Pass `context: { disableRevalidate: true }` to a Local API call (e.g. a seed
 * or migration script) to skip it.
 */

type ProjectDoc = { id: string; slug?: string | null; _status?: "draft" | "published" | null };

/**
 * `revalidatePath` only works inside a Next.js request (route handlers and
 * server actions, which is where the admin and REST API run). Outside one, such
 * as the Payload CLI, it throws, which must never fail the write itself.
 */
function safeRevalidate(req: PayloadRequest, paths: Array<[path: string, type?: "layout" | "page"]>) {
    for (const [path, type] of paths) {
        try {
            revalidatePath(path, type);
            req.payload.logger.debug(`Revalidated ${path}${type ? ` (${type})` : ""}`);
        } catch (err) {
            req.payload.logger.warn({ err, msg: `Skipped revalidating ${path}` });
        }
    }
}

/**
 * Build afterChange / afterDelete hooks for a project collection.
 * `detailPrefix` is the route segment (e.g. "/work" → /work/[slug]) and
 * `indexPath` is the page that lists the collection.
 */
export function revalidateProject(detailPrefix: string, indexPath: string) {
    const afterChange: CollectionAfterChangeHook<ProjectDoc> = ({ doc, previousDoc, req, context }) => {
        if (context.disableRevalidate) return doc;

        const paths: Array<[string]> = [];
        if (doc._status === "published") {
            paths.push([`${detailPrefix}/${doc.slug}`], [indexPath], ["/sitemap.xml"]);
        }
        // Unpublished, or published under a slug that has since changed: purge the old URL.
        if (previousDoc?._status === "published" && (doc._status !== "published" || previousDoc.slug !== doc.slug)) {
            paths.push([`${detailPrefix}/${previousDoc.slug}`], [indexPath], ["/sitemap.xml"]);
        }
        if (paths.length) safeRevalidate(req, paths);
        return doc;
    };

    const afterDelete: CollectionAfterDeleteHook<ProjectDoc> = ({ doc, req, context }) => {
        if (!context.disableRevalidate && doc?.slug) {
            safeRevalidate(req, [[`${detailPrefix}/${doc.slug}`], [indexPath], ["/sitemap.xml"]]);
        }
        return doc;
    };

    return { afterChange: [afterChange], afterDelete: [afterDelete] };
}

/** Site settings feed the root layout (metadata, footer socials), so purge every page. */
export const revalidateSiteSettings: GlobalAfterChangeHook = ({ doc, req, context }) => {
    if (!context.disableRevalidate) safeRevalidate(req, [["/", "layout"]]);
    return doc;
};

/** The hero's shape colors also feed the root layout, so purge every page. */
export const revalidateHome: GlobalAfterChangeHook = ({ doc, req, context }) => {
    if (!context.disableRevalidate) safeRevalidate(req, [["/", "layout"]]);
    return doc;
};
