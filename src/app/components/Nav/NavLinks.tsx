"use client";

import { useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { LAST_STAGE } from "@/app/components/Hero/halftone/math";
import { prefersReducedMotion } from "@/app/components/Hero/useHeroTimeline";
import { useShapeStages } from "@/app/components/Shape";
import { beat, createGlow, drawStage } from "@/app/components/Shape/ink";
import { normalizePath } from "@/lib/normalizePath";

/** `root` is the section's own path; its links can point elsewhere, as work lives on the home page. */
const SECTIONS = [
    { label: "work", href: "/", root: "/work" },
    { label: "personal", href: "/personal", root: "/personal" },
    { label: "about", href: "/about", root: "/about" },
] as const;

const SIZE = 11;
const BOX = 20;
/** How far along the journey each section is from the one before it. */
const STEP = LAST_STAGE / (SECTIONS.length - 1);
/** Lets the pointer cross between links without the bead turning back. */
const RETURN_DELAY = 0.15;

/**
 * The nav links and the bead that marks the active one. The bead's place on the
 * line is its place on the circle → square journey: one number, `u`, sets position,
 * form and color, so it can be interrupted anywhere and stay true.
 */
export default function NavLinks() {
    const path = normalizePath(usePathname());
    const active = SECTIONS.findIndex(({ href, root }) => path === href || path.startsWith(`${root}/`));
    const stages = useShapeStages();

    const list = useRef<HTMLUListElement>(null);
    const svg = useRef<SVGSVGElement>(null);
    const shape = useRef<SVGPathElement>(null);
    const home = useRef(0);
    const bead = useRef<{ peek: (index: number) => void; leave: () => void; arrive: () => void }>(null);

    useGSAP(
        () => {
            home.current = Math.max(active, 0);
            bead.current?.arrive();
        },
        { dependencies: [active] }
    );

    useGSAP(
        () => {
            const state = { u: home.current * STEP, scale: 1 };
            let anchors: number[] = [];

            const draw = () => {
                if (!anchors.length) return;
                const at = Math.min(Math.floor(state.u / STEP), anchors.length - 2);
                const x = gsap.utils.interpolate(anchors[at], anchors[at + 1], state.u / STEP - at);
                svg.current!.style.transform = `translateX(${x - BOX / 2}px)`;
                drawStage(shape.current!, { u: state.u, stages, x: BOX / 2, y: BOX / 2, size: SIZE * state.scale, restColor: "#ffffff", glow: glow.value });
            };
            const glow = createGlow(draw);

            const travel = (index: number) => {
                const u = index * STEP;
                if (prefersReducedMotion()) {
                    state.u = u;
                    draw();
                    return;
                }
                if (u !== state.u) glow.warm();
                gsap.to(state, { u, duration: 0.2 + (0.1 * Math.abs(u - state.u)) / STEP, ease: "power2.out", overwrite: "auto", onUpdate: draw });
            };
            const goHome = gsap.delayedCall(RETURN_DELAY, () => travel(home.current)).pause();

            const observer = new ResizeObserver(() => {
                anchors = Array.from(list.current!.children, (item) => (item as HTMLElement).offsetLeft + (item as HTMLElement).offsetWidth / 2);
                draw();
            });
            observer.observe(list.current!);
            // The links keep their size when the window changes width, but not their place.
            observer.observe(document.body);

            bead.current = {
                peek(index) {
                    goHome.pause();
                    if (!prefersReducedMotion()) travel(index);
                },
                leave: () => goHome.restart(true),
                arrive() {
                    goHome.pause();
                    travel(home.current);
                    if (!prefersReducedMotion()) beat(state, draw);
                },
            };
            return () => {
                bead.current = null;
                observer.disconnect();
                goHome.kill();
                glow.kill();
                gsap.killTweensOf(state);
            };
        },
        { dependencies: [stages] }
    );

    return (
        <nav aria-label="Main">
            <ul
                ref={list}
                className="grid h-full grid-flow-col gap-2 justify-end list-none md:gap-4"
                onPointerLeave={() => bead.current?.leave()}
                onBlur={() => bead.current?.leave()}
            >
                {SECTIONS.map(({ label, href }, i) => (
                    <li key={href}>
                        <Link
                            href={href}
                            aria-current={path === href ? "page" : i === active ? "true" : undefined}
                            onPointerEnter={(event) => event.pointerType === "mouse" && bead.current?.peek(i)}
                            onFocus={(event) => event.currentTarget.matches(":focus-visible") && bead.current?.peek(i)}
                            className={`${i === active ? "text-white" : "text-zinc-400"} group flex h-full items-center text-sm font-light uppercase outline-none transition-colors hover:text-white focus-visible:text-white`}
                        >
                            <span className="rounded-xs outline-offset-4 outline-white/70 group-focus-visible:outline-1">{label}</span>
                        </Link>
                    </li>
                ))}
            </ul>
            <svg ref={svg} aria-hidden="true" width={BOX} height={BOX} className="pointer-events-none absolute left-0 -bottom-[10.5px]">
                <path ref={shape} className="fill-black" strokeWidth={1.5} />
            </svg>
        </nav>
    );
}
