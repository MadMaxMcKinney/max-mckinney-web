import type { ImageProps } from "next/image";

export interface LightboxItem {
    /** The clickable frame on the page. The image lifts out of it and lands back in it. */
    origin: HTMLElement;
    src: ImageProps["src"];
    /** The file the browser already has, shown until the full-size version loads. */
    previewSrc: string;
    alt: string;
    caption?: string | null;
    /** Width / height of the uncropped image. */
    ratio: number;
    /** Largest width to show the image at, in CSS pixels. */
    maxWidth?: number;
}
