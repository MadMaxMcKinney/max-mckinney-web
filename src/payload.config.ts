import path from "path";
import { fileURLToPath } from "url";

import { buildConfig } from "payload";
import { mongooseAdapter } from "@payloadcms/db-mongodb";
import { lexicalEditor } from "@payloadcms/richtext-lexical";
import { vercelBlobStorage } from "@payloadcms/storage-vercel-blob";
import { sharpTransformer } from "@payloadcms/transformer-sharp";

import { Users } from "./collections/Users";
import { Media } from "./collections/Media";
import { WorkProjects } from "./collections/WorkProjects";
import { PersonalProjects } from "./collections/PersonalProjects";
import { HomeHero } from "./globals/HomeHero";
import { SiteSettings } from "./globals/SiteSettings";

const filename = fileURLToPath(import.meta.url);
const dirname = path.dirname(filename);

export default buildConfig({
    admin: {
        user: Users.slug,
        importMap: {
            baseDir: path.resolve(dirname),
        },
        meta: {
            titleSuffix: "— Max McKinney",
        },
        components: {
            // Replace Payload's default branding with the static hero shape mark.
            graphics: {
                Icon: "/components/admin/MaxShapeIcon#MaxShapeIcon",
                Logo: "/components/admin/MaxShapeMark#MaxShapeMark",
            },
        },
    },
    collections: [WorkProjects, PersonalProjects, Media, Users],
    globals: [HomeHero, SiteSettings],
    editor: lexicalEditor(),
    // The site reads content through the Local API only, so the GraphQL API is
    // off (its /api/graphql routes were removed too).
    graphQL: {
        disable: true,
    },
    secret: process.env.PAYLOAD_SECRET || "",
    typescript: {
        outputFile: path.resolve(dirname, "payload-types.ts"),
    },
    db: mongooseAdapter({
        url: process.env.DATABASE_URL || "",
    }),
    upload: {
        // Payload 4 moved image processing out of core into a file transformer.
        // It powers crop / focal-point editing in the admin; it uses the sharp
        // build that ships with @payloadcms/transformer-sharp.
        transformers: [sharpTransformer()],
    },
    // Payload 4: storage adapters live under `storage`, not `plugins`.
    storage: [
        vercelBlobStorage({
            enabled: true,
            collections: {
                // Media is public (read: () => true). Serve files straight from the
                // public Blob URL instead of proxying through Payload's
                // /api/media/file route — the proxy URL is relative + same-origin,
                // so on a protected Vercel preview the next/image optimizer's fetch
                // hits deployment-protection auth and the image fails. The direct
                // Blob URL is public/CDN-served and matches our remotePatterns.
                [Media.slug]: { disablePayloadAccessControl: true },
            },
            // Upload straight from the browser to Blob instead of through a Vercel
            // function, whose 4.5 MB request-body cap breaks larger uploads
            // (videos). Payload hands out upload instructions only to logged-in users.
            clientUploads: {
                access: ({ req }) => Boolean(req.user),
            },
            token: process.env.BLOB_READ_WRITE_TOKEN || "",
        }),
    ],
});
