import React from "react";

interface LabelProps {
    children?: React.ReactNode;
    /** A list of values to show inline, separated by thin vertical rules. Empty values are skipped. */
    items?: (string | null | undefined | false)[];
    className?: string;
    as?: React.ElementType;
}

/**
 * Small uppercase, letter-spaced label used for eyebrows and metadata
 * across the personal and work pages. Keeps that styling centralized.
 *
 * Pass `items` (e.g. project topics or role + client) instead of joining them
 * into one string: each value is rendered on its own, separated by a hairline
 * rule that matches the site's `border-white/10` dividers.
 */
export default function Label({ children, items, className = "", as: Component = "p" }: LabelProps) {
    const base = "text-xs uppercase tracking-wider text-zinc-500";

    if (items) {
        const values = items.filter(Boolean) as string[];
        return (
            <Component className={`${base} flex flex-wrap items-center gap-x-2.5 gap-y-1 ${className}`}>
                {values.map((value, i) => (
                    <React.Fragment key={`${value}-${i}`}>
                        {i > 0 && <span aria-hidden className="h-2.5 w-px bg-white/20" />}
                        <span>{value}</span>
                    </React.Fragment>
                ))}
            </Component>
        );
    }

    return <Component className={`${base} ${className}`}>{children}</Component>;
}
