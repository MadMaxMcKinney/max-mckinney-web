import { MBodyLead } from "@/app/components/Typography";
import ProfessionalProjectCard from "@components/Cards/ProfessionalProjectCard";
import { HomeHero } from "@/app/components/Hero";
import { getAllWorkProjects, getHeroSettings } from "@/app/fetchers";
import { Tooltip } from "@/app/components/Tooltip";
import Image from "next/image";

export default async function Home() {
    const [workProjects, heroSettings] = await Promise.all([getAllWorkProjects(), getHeroSettings()]);
    const leftColumn = workProjects.filter((_, i) => i % 2 === 0);
    const rightColumn = workProjects.filter((_, i) => i % 2 === 1);

    function careerHighlightTooltip() {
        return (
            <div className="flex flex-col pb-1 gap-2 text-sm text-center text-zinc-400">
                <Image src="/work/figma-1.jpg" alt="Max McKinney speaking at Config 2025" width={400} height={300} className="rounded-md border border-white/5" />
                <p>Me, speaking at Figma's Config 2025.</p>
            </div>
        );
    }

    return (
        <HomeHero
            settings={heroSettings}
            below={
                /* Project Card Grid — two staggered columns */
                <div id="ProjectGrid" className="mx-auto mt-24 max-w-(--content-max-width) gap-x-12 sm:mt-32 md:grid md:grid-cols-2">
                    {/* Mobile: single column ordered by sort order */}
                    <div className="flex flex-col gap-20 md:hidden">
                        {workProjects.map((project) => (
                            <ProfessionalProjectCard info={project} slug={project.slug} key={project.title}></ProfessionalProjectCard>
                        ))}
                    </div>
                    {/* Desktop: two staggered columns */}
                    <div className="hidden flex-col gap-20 md:flex lg:gap-28">
                        {leftColumn.map((project) => (
                            <ProfessionalProjectCard info={project} slug={project.slug} key={project.title}></ProfessionalProjectCard>
                        ))}
                    </div>
                    <div className="hidden flex-col gap-20 md:mt-24 md:flex lg:mt-32 lg:gap-28">
                        {rightColumn.map((project) => (
                            <ProfessionalProjectCard info={project} slug={project.slug} key={project.title}></ProfessionalProjectCard>
                        ))}
                    </div>
                </div>
            }
        >
            <div className="text-zinc-400">
                <MBodyLead className="mb-6">
                    I'm <span className="text-white">Max McKinney</span>. A design engineer and big 'ol nerd. I love to tinker and build with all things web technology based, extend and modify
                    software, and build classic cars. I'm currently a{" "}
                    <Tooltip padding={4} edges={8} content={careerHighlightTooltip()} className="text-white underline decoration-dotted font-medium">
                        software engineer at Figma
                    </Tooltip>
                    .
                </MBodyLead>

                <MBodyLead className="mb-6">
                    I specialize in product design architecture and thrive in undefined problem spaces. My personal background is in user experience design, web and software development,
                    design systems, and design leadership.
                </MBodyLead>
            </div>
        </HomeHero>
    );
}
