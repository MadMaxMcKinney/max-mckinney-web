import type { CollectionConfig } from "payload";

import { slugField } from "../fields/slug";
import { hexColorField } from "../fields/hexColor";
import { bodyField } from "../fields/body";
import { ogImageField } from "../fields/ogImage";
import { projectPreview } from "../lib/livePreview";
import { authenticated, publishedOrAuthenticated } from "../lib/access";
import { revalidateProject } from "../hooks/revalidate";

export const WorkProjects: CollectionConfig = {
    slug: "work-projects",
    labels: { singular: "Work Project", plural: "Work Projects" },
    admin: {
        useAsTitle: "title",
        defaultColumns: ["title", "_status", "projectClient", "sortDate"],
        group: "Content",
        description: "Professional / client case studies shown on the home page and /work.",
        ...projectPreview("work", "work-projects"),
    },
    access: {
        read: publishedOrAuthenticated,
        // Payload 4 makes version history inherit `read` unless this is set;
        // keep past versions and drafts admin-only, as in Payload 3.
        readVersions: authenticated,
    },
    hooks: revalidateProject("/work", "/"),
    versions: {
        drafts: {
            autosave: { interval: 375 },
        },
        maxPerDoc: 5,
    },
    fields: [
        {
            type: "tabs",
            tabs: [
                {
                    label: "Content",
                    fields: [
                        { name: "title", type: "text", required: true },
                        { name: "projectShortBrief", type: "textarea", required: true, admin: { description: "One- or two-sentence summary (card + header)." } },
                        { name: "projectBrief", type: "textarea", required: true, admin: { description: "Longer brief used for SEO/description." } },
                        bodyField(),
                    ],
                },
                {
                    label: "Details",
                    fields: [
                        {
                            name: "sortDate",
                            type: "date",
                            required: true,
                            admin: { date: { pickerAppearance: "dayOnly", displayFormat: "yyyy-MM-dd" }, description: "Controls ordering (newest first)." },
                        },
                        { name: "projectClient", type: "text", required: true },
                        { name: "projectRole", type: "text", required: true },
                        { name: "projectDate", type: "text", required: true, admin: { description: 'e.g. "2021 – Present"' } },
                        { name: "projectAgency", type: "text", admin: { description: "Optional." } },
                        {
                            name: "categories",
                            type: "text",
                            hasMany: true,
                            required: true,
                            admin: { description: "Freeform tags, e.g. Frontend, Systems, Product." },
                        },
                    ],
                },
                {
                    label: "Media",
                    fields: [{ name: "thumb", type: "upload", relationTo: "media", required: true, label: "Thumbnail" }],
                },
                {
                    label: "Theme",
                    fields: [hexColorField("accentColor", { required: true })],
                },
                {
                    label: "SEO",
                    fields: [slugField("title"), ogImageField("Optional. Overrides the site default Open Graph image for this project's social share.")],
                },
            ],
        },
    ],
    authorship: false,
};
