import type { GlobalConfig } from "payload";

import { hexColorField } from "../fields/hexColor";
import { revalidateHome } from "../hooks/revalidate";
import { DEFAULT_HERO_SETTINGS, HERO_LIMITS, SHAPE_COLOR_FIELDS } from "../lib/heroSettings";
import { breakpoints, globalPreviewURL } from "../lib/livePreview";

const SHAPE_LABELS: Record<(typeof SHAPE_COLOR_FIELDS)[number], string> = {
    circle: "1. Circle",
    second: "2. Soft square",
    third: "3. Soft diamond",
    fourth: "4. Rounded square",
    fifth: "5. Tilted square",
    square: "6. Square",
};

export const HomeHero: GlobalConfig = {
    slug: "home-hero",
    label: "Home Hero",
    admin: {
        group: "Settings",
        description: "The intro animation on the home page. Save to replay it in the live preview.",
        livePreview: {
            url: () => globalPreviewURL("/", "home-hero"),
            breakpoints,
        },
    },
    access: {
        read: () => true,
    },
    hooks: {
        afterChange: [revalidateHome],
    },
    fields: [
        {
            type: "tabs",
            tabs: [
                {
                    label: "Colors",
                    fields: [
                        {
                            name: "shapeColors",
                            type: "group",
                            label: "Shape colors",
                            admin: { description: "The six shapes above the headline, left to right. Clear one to go back to its original color." },
                            fields: SHAPE_COLOR_FIELDS.map((name, i) => hexColorField(name, { label: SHAPE_LABELS[name], defaultValue: DEFAULT_HERO_SETTINGS.shapeColors[i].toUpperCase() })),
                        },
                        {
                            name: "colorWave",
                            type: "checkbox",
                            label: "Use these colors in the wave and letters too",
                            defaultValue: DEFAULT_HERO_SETTINGS.colorWave,
                            admin: { description: "Off keeps the original rainbow there, so only the six shapes change." },
                        },
                    ],
                },
                {
                    label: "Motion",
                    fields: [
                        {
                            name: "playback",
                            type: "select",
                            label: "Play the intro",
                            required: true,
                            defaultValue: DEFAULT_HERO_SETTINGS.playback,
                            options: [
                                { label: "Once, until the site is refreshed", value: "session" },
                                { label: "Every time the home page opens", value: "always" },
                                { label: "Never (show the finished hero)", value: "never" },
                            ],
                            admin: { description: "Visitors who prefer reduced motion never see it." },
                        },
                        {
                            type: "row",
                            fields: [
                                {
                                    name: "delay",
                                    type: "number",
                                    label: "Opening pause (seconds)",
                                    required: true,
                                    defaultValue: DEFAULT_HERO_SETTINGS.delay,
                                    ...HERO_LIMITS.delay,
                                    admin: { step: 0.1, description: "Empty page before anything moves, 0 to 3." },
                                },
                                {
                                    name: "speed",
                                    type: "number",
                                    label: "Speed",
                                    required: true,
                                    defaultValue: DEFAULT_HERO_SETTINGS.speed,
                                    ...HERO_LIMITS.speed,
                                    admin: { step: 0.05, description: "1 is normal, 2 is twice as fast, 0.5 is half." },
                                },
                            ],
                        },
                        {
                            type: "row",
                            fields: [
                                {
                                    name: "density",
                                    type: "select",
                                    label: "Wave grid",
                                    required: true,
                                    defaultValue: DEFAULT_HERO_SETTINGS.density,
                                    options: [
                                        { label: "Fine", value: "fine" },
                                        { label: "Standard", value: "standard" },
                                        { label: "Coarse", value: "coarse" },
                                    ],
                                    admin: { description: "Size of the tiny shapes that form the words." },
                                },
                                {
                                    name: "bounce",
                                    type: "select",
                                    label: "Unfold bounce",
                                    required: true,
                                    defaultValue: DEFAULT_HERO_SETTINGS.bounce,
                                    options: [
                                        { label: "None", value: "none" },
                                        { label: "Subtle", value: "subtle" },
                                        { label: "Standard", value: "standard" },
                                        { label: "Big", value: "big" },
                                    ],
                                    admin: { description: "How far the shapes overshoot as they slide out of the circle." },
                                },
                            ],
                        },
                        {
                            name: "holdNav",
                            type: "checkbox",
                            label: "Hide the navbar until the intro ends",
                            defaultValue: DEFAULT_HERO_SETTINGS.holdNav,
                        },
                    ],
                },
            ],
        },
    ],
    versions: false,
    authorship: false,
};
