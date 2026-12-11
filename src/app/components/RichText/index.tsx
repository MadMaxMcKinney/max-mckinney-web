import { RichText as PayloadRichText } from "@payloadcms/richtext-lexical/react";
import type { DefaultNodeTypes, SerializedBlockNode } from "@payloadcms/richtext-lexical";
import type { JSXConvertersFunction } from "@payloadcms/richtext-lexical/react";
import type { GalleryBlock, ImageBlock, Media, VideoBlock } from "@payload-types";
import ContentImage from "@/app/components/ContentImage";

type MediaValue = string | Media | null | undefined;

function resolveMedia(value: MediaValue): { url: string; alt: string; width?: number; height?: number } | null {
    if (!value || typeof value === "string" || !value.url) return null;
    return { url: value.url, alt: value.alt || "", width: value.width ?? undefined, height: value.height ?? undefined };
}

function Caption({ children }: { children?: string | null }) {
    if (!children) return null;
    return <p className="opacity-90 text-sm w-full text-center mt-2">{children}</p>;
}

function ImageBlockView({ image, subtitle }: { image?: MediaValue; subtitle?: string | null }) {
    const m = resolveMedia(image);
    if (!m) return null;
    return (
        <>
            <div className="flex flex-col items-center gap-2 my-8">
                <ContentImage
                    src={m.url}
                    alt={m.alt}
                    caption={subtitle}
                    width={m.width ?? 1400}
                    height={m.height ?? 1400}
                    fieldClassName="w-full"
                    frameClassName="shadow-md"
                    className="w-full not-prose h-auto"
                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 80vw, 1400px"
                />
                <Caption>{subtitle}</Caption>
            </div>
        </>
    );
}

function GalleryBlockView({ images, subtitle }: { images?: { image?: MediaValue }[] | null; subtitle?: string | null }) {
    const resolved = (images ?? []).map((row) => resolveMedia(row?.image)).filter((m): m is NonNullable<ReturnType<typeof resolveMedia>> => Boolean(m));
    if (resolved.length === 0) return null;
    return (
        <>
            {/* Mirrors the About page photos: on mobile a full-bleed horizontal
                scroll-snap rail (peek via -mx-6/px-6, images can scroll fully
                off-screen); from `sm` up a two-column grid. */}
            <div className="flex flex-col items-center gap-2 my-8">
                <div className="-mx-6 flex items-start gap-4 snap-x snap-mandatory scroll-pl-6 overflow-x-auto px-6 scrollbar-width:none [&::-webkit-scrollbar]:hidden sm:mx-0 sm:grid sm:grid-cols-2 sm:snap-none sm:overflow-visible sm:px-0">
                    {resolved.map((m, i) => (
                        <ContentImage
                            key={i}
                            src={m.url}
                            alt={m.alt}
                            caption={subtitle}
                            width={m.width ?? 700}
                            height={m.height ?? 700}
                            fieldClassName="w-[78%] min-w-0 shrink-0 snap-start sm:w-auto"
                            frameClassName="shadow-md"
                            className="w-full not-prose h-auto"
                            sizes="(max-width: 640px) 78vw, (max-width: 1100px) 48vw, 540px"
                        />
                    ))}
                </div>
                <Caption>{subtitle}</Caption>
            </div>
        </>
    );
}

function VideoBlockView({
    video,
    controls,
    autoplay,
    loop,
    muted,
    playsInline,
    preload,
    subtitle,
}: {
    video?: MediaValue;
    controls?: boolean | null;
    autoplay?: boolean | null;
    loop?: boolean | null;
    muted?: boolean | null;
    playsInline?: boolean | null;
    preload?: ("metadata" | "auto" | "none") | null;
    subtitle?: string | null;
}) {
    const m = resolveMedia(video);
    if (!m) return null;
    // Treat unset as the defaults so already-migrated videos keep controls + loop.
    const autoPlay = autoplay === true;
    return (
        <div className="flex flex-col items-center gap-2 my-8">
            <video
                className="w-full not-prose rounded-lg overflow-clip shadow-md"
                controls={controls !== false}
                loop={loop !== false}
                autoPlay={autoPlay}
                muted={muted === true || autoPlay} // browsers require muted to autoplay
                playsInline={playsInline !== false}
                preload={preload ?? "metadata"}
            >
                <source src={m.url} />
            </video>
            <Caption>{subtitle}</Caption>
        </div>
    );
}

// Payload 4 generates strict per-block types, so the converters are typed from
// the generated block interfaces instead of hand-written prop shapes.
type NodeTypes = DefaultNodeTypes | SerializedBlockNode<ImageBlock | GalleryBlock | VideoBlock>;

const jsxConverters: JSXConvertersFunction<NodeTypes> = ({ defaultConverters }) => ({
    ...defaultConverters,
    blocks: {
        imageBlock: ({ node }: { node: SerializedBlockNode<ImageBlock> }) => <ImageBlockView {...node.fields} />,
        galleryBlock: ({ node }: { node: SerializedBlockNode<GalleryBlock> }) => <GalleryBlockView {...node.fields} />,
        videoBlock: ({ node }: { node: SerializedBlockNode<VideoBlock> }) => <VideoBlockView {...node.fields} />,
    },
});

export default function RichText({ data, className }: { data: unknown; className?: string }) {
    if (!data) return null;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return <PayloadRichText data={data as any} converters={jsxConverters} className={className} disableContainer />;
}
