"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import logo from "@assets/img/max_word_mark.png";
import PageNavButton from "@components/Buttons/PageNavButton";
import { usePathname } from "next/navigation";
import { FadeIn } from "@/app/components/Anim";

// When Vercel regenerates the ISR-cached home page it renders it under the
// route's on-disk name, so usePathname() reports "/index" instead of "/" and the
// cached HTML ships with no tab highlighted until the client navigates.
const normalizePath = (pathname: string) => {
    const path = pathname.replace(/\/index$/, "").replace(/(.)\/$/, "$1");
    return path === "" ? "/" : path;
};

const isActive = (pathname: string, section: string) => {
    const path = normalizePath(pathname);
    return path === section || path.startsWith(`${section}/`);
};

const Header = () => {
    const pathname = usePathname();
    const path = normalizePath(pathname);

    return (
        <FadeIn id="SiteNav" dir="up" as="header" duration={1} className="h-16 grid place-items-center w-full px-6 z-10 top-0 absolute border-b border-white/10">
            <div className="flex justify-between mx-auto w-full max-w-(--content-max-width)">
                {/* Site Logo Container */}
                <div className="flex flex-row items-center justify-start">
                    <Link className="transition-opacity hover:opacity-80" href="/">
                        <Image className="h-auto w-12" src={logo} placeholder="blur" alt="Max McKinney Logo" priority />
                    </Link>
                </div>

                <ul className="grid grid-flow-col gap-2 justify-end items-center list-none md:gap-4">
                    {/* Page Tabs */}
                    <li id="professionalProjects">
                        <Link href={"/"}>
                            <PageNavButton isActivePage={path === "/" || isActive(pathname, "/work")}>work</PageNavButton>
                        </Link>
                    </li>
                    <li id="personalProjects">
                        <Link href="/personal">
                            <PageNavButton isActivePage={isActive(pathname, "/personal")}>personal</PageNavButton>
                        </Link>
                    </li>
                    <li id="about">
                        <Link href="/about">
                            <PageNavButton isActivePage={isActive(pathname, "/about")}>about</PageNavButton>
                        </Link>
                    </li>
                </ul>
            </div>
        </FadeIn>
    );
};

export default Header;
