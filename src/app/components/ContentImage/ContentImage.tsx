"use client";

import { useRef } from "react";
import Image, { type ImageProps } from "next/image";
import { useLightbox } from "@/app/components/Lightbox";
import { useMagnetic } from "./useMagnetic";

interface ContentImageProps extends Omit<ImageProps, "width" | "height"> {
    width?: number;
    height?: number;
    caption?: string | null;
    /** Classes for the static outer box that holds the image's place in the layout. */
    fieldClassName?: string;
    /** Classes for the frame that moves with the cursor and crops the image. */
    frameClassName?: string;
}

function intrinsicSize({ src, width, height }: Pick<ContentImageProps, "src" | "width" | "height">) {
    if (typeof src === "string") return { width, height };
    return "default" in src ? src.default : src;
}

/** A content image that leans toward the cursor and opens in the lightbox. */
export default function ContentImage({ caption, fieldClassName = "", frameClassName = "", ...image }: ContentImageProps) {
    const fieldRef = useRef<HTMLDivElement>(null);
    const frameRef = useRef<HTMLButtonElement>(null);
    const openLightbox = useLightbox();
    const { engage, release } = useMagnetic(fieldRef, frameRef);

    function handleClick() {
        const frame = frameRef.current;
        const img = frame?.querySelector("img");
        if (!frame || !img) return;

        const { width, height } = intrinsicSize(image);
        // The stored size covers clicks that land before the image has loaded.
        const ratio = img.naturalWidth / img.naturalHeight || (width && height ? width / height : 0);
        if (!ratio) return;

        release();
        openLightbox({
            origin: frame,
            src: image.src,
            previewSrc: img.currentSrc,
            alt: image.alt,
            caption,
            ratio,
            maxWidth: width && Math.max(width, img.offsetWidth),
        });
    }

    return (
        <div ref={fieldRef} className={fieldClassName} onPointerEnter={engage}>
            <button
                ref={frameRef}
                type="button"
                aria-haspopup="dialog"
                aria-label={image.alt ? `View larger: ${image.alt}` : "View larger image"}
                onClick={handleClick}
                className={`relative block w-full cursor-zoom-in overflow-clip rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white ${frameClassName}`}
            >
                <Image {...image} />
            </button>
        </div>
    );
}
