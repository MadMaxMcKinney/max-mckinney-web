import Link from "next/link";
import Image from "next/image";
import logo from "@assets/img/max_word_mark.png";
import { FadeIn } from "@/app/components/Anim";
import NavLinks from "./NavLinks";

const Header = () => {
    // The bead overhangs the nav, so while an intro holds the nav off screen it is the
    // topmost thing in view. Without `overflow-anchor: none`, a refresh then restores
    // the scroll position relative to it and starts the page 64px down.
    return (
        <FadeIn id="SiteNav" dir="up" as="header" duration={1} className="h-16 w-full px-6 z-10 top-0 absolute border-b border-white/10 [overflow-anchor:none]">
            <div className="relative flex justify-between mx-auto w-full h-full max-w-(--content-max-width)">
                {/* Site Logo Container */}
                <div className="flex flex-row items-center justify-start">
                    <Link className="transition-opacity hover:opacity-80" href="/">
                        <Image className="h-auto w-12" src={logo} placeholder="blur" alt="Max McKinney Logo" priority />
                    </Link>
                </div>

                <NavLinks />
            </div>
        </FadeIn>
    );
};

export default Header;
