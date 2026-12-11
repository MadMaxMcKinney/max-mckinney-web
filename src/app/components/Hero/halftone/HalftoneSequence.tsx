"use client";

import gsap from "gsap";
import HeroFrame from "../HeroFrame";
import { prefersReducedMotion, useHeroTimeline } from "../useHeroTimeline";
import { STAGES, type ShapeStage } from "../shapes";
import { LAST_STAGE, clamp01, during, lerp, type Point } from "./math";
import { useHeldNav } from "./useHeldNav";
import { MORPH_FRAMES, buildInk, buildMorphSprites, sampleWords } from "./raster";
import { createMark, drawShape } from "./mark";

// Everything radiates from the mark's circle. The first wave lays the field down,
// and each later wave halves the cell size of whatever it finds inside a letter.
const FIELD_WAVE = { start: 0.15, duration: 1.1 };
const READ_WAVES = [0.85, 1.25, 1.65, 2.05];
const READ_DURATION = 0.7;
const MAX_TAIL_DURATION = 0.45;
// How long colour lingers at each resolution; it tightens as the words sharpen.
const SPLITS = [0.3, 0.22, 0.15];
const RESOLUTIONS = SPLITS.length;

const CELL_APPEAR = 0.4;
const CELL_MORPH = 0.9;
const CELL_RETURN = 0.45;
const CELL_VANISH = 0.3;

const BIO = { start: 2.6, duration: 0.9 };
const TOTAL = 3.7;
// Once the mark has landed and the bio has finished fading in.
const NAV = { start: 3.5, duration: 0.5 };

const FIELD_SHAPE_RATIO = 0.6;
const RESTING_SCALE = 0.3;
const MIN_COVERAGE = 0.06;

const appearEase = gsap.parseEase("back.out(2)");
const morphEase = gsap.parseEase("sine.inOut");
const splitEase = gsap.parseEase("power3.out");

interface FieldCell extends Point {
    born: number;
    read: number;
    gone: number;
    inked: boolean;
}

interface InkCell extends Point {
    parent: Point;
    size: number;
    born: number;
    gone: number;
}

interface HalftoneSequenceProps {
    /** The mark's shapes and colours. */
    stages: readonly ShapeStage[];
    /** Colours for the field and letters. */
    waveStages: readonly ShapeStage[];
    gridScale: number;
    overshoot: number;
    speed: number;
    /** Seconds of empty page before the intro. */
    delay: number;
    /** Keeps the site nav hidden until everything else has landed. */
    holdNav: boolean;
    /** Checked once on mount; true goes straight to the resting state. */
    skip?: () => boolean;
    onPlay?: () => void;
    below?: React.ReactNode;
    children?: React.ReactNode;
}

/**
 * A field of tiny shapes ripples out from the mark's circle and resolves into the
 * words: dots, then pixels, then type. The rest of the mark unfolds from the circle.
 */
export default function HalftoneSequence({
    stages,
    waveStages,
    gridScale,
    overshoot,
    speed,
    delay,
    holdNav,
    skip,
    onPlay,
    below: belowContent,
    children,
}: HalftoneSequenceProps) {
    const shouldSkip = () => prefersReducedMotion() || Boolean(skip?.());
    const revealNav = useHeldNav(holdNav, shouldSkip);

    const ref = useHeroTimeline((tl, { overlay, markSvg, shapes, words, bio, below }) => {
        const canvas = overlay?.querySelector("canvas");
        const ctx = canvas?.getContext("2d");
        if (!overlay || !canvas || !ctx) return;

        const frame = overlay.getBoundingClientRect();
        const markBox = markSvg.getBoundingClientRect();
        const markOffset = { x: markBox.left - frame.left, y: markBox.top - frame.top };
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.round(frame.width * dpr);
        canvas.height = Math.round(frame.height * dpr);

        const origin: Point = { x: markOffset.x + STAGES[0].x, y: markOffset.y + STAGES[0].y };
        const distance = (p: Point) => Math.hypot(p.x - origin.x, p.y - origin.y);

        const fontSize = parseFloat(getComputedStyle(words[0]).fontSize);
        const pitch = Math.max(16, Math.round(fontSize / 5.3 / 4) * 4) * gridScale;
        const shapeSize = pitch * FIELD_SHAPE_RATIO;
        const { coverage, reach } = sampleWords(words, frame);
        const sprites = buildMorphSprites(shapeSize, dpr, waveStages);
        const inkTones = buildInk(waveStages);

        const fieldReach = Math.max(...[0, frame.width].flatMap((x) => [0, frame.height].map((y) => distance({ x, y }))));
        const wordReach = distance(reach);
        const fieldArrival = (d: number) => FIELD_WAVE.start + FIELD_WAVE.duration * (d / fieldReach);
        // Past the words the wave speeds up, so tall and wide screens clear before the bio arrives.
        const tailReach = Math.max(fieldReach - wordReach, 1);
        const tailDuration = Math.min((READ_DURATION * tailReach) / wordReach, MAX_TAIL_DURATION);
        const readArrival = (wave: number, d: number) =>
            READ_WAVES[wave] + (d <= wordReach ? READ_DURATION * (d / wordReach) : READ_DURATION + tailDuration * ((d - wordReach) / tailReach));
        const readRadius = (wave: number, time: number) => (wordReach * (time - READ_WAVES[wave])) / READ_DURATION;

        const field: FieldCell[] = [];
        const ink: InkCell[][] = Array.from({ length: RESOLUTIONS }, () => []);

        /** Queues the finer cells inside `parent`; false if there's nothing in it to draw. */
        const split = (parent: Point, size: number, level: number): boolean => {
            if (level === RESOLUTIONS) return false;
            let inked = false;
            const half = size / 2;
            for (const dx of [-0.5, 0.5]) {
                for (const dy of [-0.5, 0.5]) {
                    const child = { x: parent.x + dx * half, y: parent.y + dy * half };
                    const amount = coverage(child.x, child.y, half);
                    if (amount < MIN_COVERAGE) continue;
                    inked = true;
                    ink[level].push({
                        ...child,
                        parent,
                        size: half * Math.sqrt(amount),
                        born: readArrival(level, distance(parent)),
                        gone: readArrival(level + 1, distance(child)),
                    });
                    split(child, half, level + 1);
                }
            }
            return inked;
        };

        const columns = [-Math.ceil(origin.x / pitch), Math.ceil((frame.width - origin.x) / pitch)];
        const rows = [-Math.ceil(origin.y / pitch), Math.ceil((frame.height - origin.y) / pitch)];
        for (let row = rows[0]; row <= rows[1]; row++) {
            for (let column = columns[0]; column <= columns[1]; column++) {
                const cell = { x: origin.x + column * pitch, y: origin.y + row * pitch };
                const d = distance(cell);
                const inked = split(cell, pitch, 0);
                // The origin circle is larger than a cell, so its neighbours make room.
                if (d < pitch * 1.3) continue;
                field.push({ ...cell, born: fieldArrival(d), read: readArrival(0, d), gone: readArrival(1, d), inked });
            }
        }

        /** 0 circle → 5 square as the first wave passes, and back again on the second. */
        const fieldStage = (cell: FieldCell, time: number) =>
            LAST_STAGE * (morphEase(clamp01((time - cell.born) / CELL_MORPH)) - morphEase(clamp01((time - cell.read) / CELL_RETURN)));

        const stampField = ({ x, y }: Point, stage: number, scale: number) => {
            const { tile } = sprites;
            const index = Math.round(clamp01(stage / LAST_STAGE) * MORPH_FRAMES);
            const size = tile * scale;
            ctx.drawImage(sprites.canvas, index * tile, 0, tile, tile, x * dpr - size / 2, y * dpr - size / 2, size, size);
        };

        const drawField = (time: number) => {
            for (const cell of field) {
                if (time <= cell.born || (time > cell.read && cell.inked) || time > cell.gone + CELL_VANISH) continue;
                const scale =
                    appearEase(clamp01((time - cell.born) / CELL_APPEAR)) *
                    lerp(1, RESTING_SCALE, morphEase(clamp01((time - cell.read) / CELL_RETURN))) *
                    (1 - clamp01((time - cell.gone) / CELL_VANISH));
                stampField(cell, fieldStage(cell, time), scale);
            }
        };

        const drawInk = (time: number) => {
            const batches = new Map<number, Path2D>();
            ink.forEach((cells, level) => {
                for (const cell of cells) {
                    if (time <= cell.born || time > cell.gone) continue;
                    const progress = clamp01((time - cell.born) / SPLITS[level]);
                    const tone = Math.round(progress * (inkTones.length - 1));
                    let path = batches.get(tone);
                    if (!path) batches.set(tone, (path = new Path2D()));

                    const spread = splitEase(progress);
                    const x = lerp(cell.parent.x, cell.x, spread) * dpr;
                    const y = lerp(cell.parent.y, cell.y, spread) * dpr;
                    const size = cell.size * dpr * lerp(0.5, 1, spread);
                    if (level === 0) {
                        // Equal-area dot, so halftone and pixels carry the same weight.
                        const r = size / Math.sqrt(Math.PI);
                        path.moveTo(x + r, y);
                        path.arc(x, y, r, 0, Math.PI * 2);
                    } else {
                        path.rect(x - size / 2, y - size / 2, size, size);
                    }
                }
            });
            for (const [tone, path] of batches) {
                ctx.fillStyle = inkTones[tone];
                ctx.fill(path);
            }
        };

        const wordOffsets = words.map((word) => {
            const box = word.getBoundingClientRect();
            return { x: origin.x - (box.left - frame.left), y: origin.y - (box.top - frame.top) };
        });

        const revealWords = (time: number) => {
            const radius = readRadius(RESOLUTIONS, time);
            words.forEach((word, i) => {
                const { x, y } = wordOffsets[i];
                word.style.clipPath = radius > wordReach * 1.1 ? "none" : `circle(${Math.max(radius, 0).toFixed(1)}px at ${x}px ${y}px)`;
            });
        };

        const drawMark = createMark({ shapes, stages, waves: [FIELD_WAVE.start, ...READ_WAVES], overshoot });

        // The delay is real time, whatever speed the intro plays at.
        const lead = delay * speed;
        const end = holdNav ? NAV.start + NAV.duration : TOTAL;
        const clock = { time: -lead };
        const render = () => {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            drawField(clock.time);
            drawInk(clock.time);
            revealWords(clock.time);
            drawMark(clock.time);
            if (holdNav) revealNav(during(clock.time, NAV.start, NAV.duration));
        };

        tl.to(clock, { time: end, duration: lead + end, ease: "none", onUpdate: render }, 0);
        tl.from([bio, below].filter(Boolean), { autoAlpha: 0, y: 12, duration: BIO.duration, ease: "power2.out" }, lead + BIO.start);
        tl.timeScale(speed);
        render();
        onPlay?.();

        return () => {
            if (holdNav) revealNav(1);
            words.forEach((word) => word.style.removeProperty("clip-path"));
            shapes.forEach((path, i) => {
                drawShape(path, stages[i]);
                path.style.removeProperty("visibility");
            });
        };
    }, shouldSkip);

    return (
        <HeroFrame ref={ref} stages={stages} below={belowContent} overlay={<canvas className="size-full" />}>
            {children}
        </HeroFrame>
    );
}
