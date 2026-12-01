import {
  IconBellRinging,
  IconBrandWhatsapp,
  IconCopyCheck,
  IconFolders,
  IconListCheck,
  IconShieldLock,
} from "@tabler/icons-react";
import dashboard from "@/assets/app/dashboard.jpg";
import team from "@/assets/app/team.jpg";
import today from "@/assets/app/today.jpg";
import type { LandingCopy } from "@/features/home/landing-copy";
import { cn } from "@/lib/utils";
import { Container, Phone, SampleTag, SectionHead } from "./parts";

const SCREENS = [today, team, dashboard];
const ICONS = [IconBrandWhatsapp, IconListCheck, IconBellRinging, IconFolders, IconCopyCheck, IconShieldLock];

/**
 * The platform (docs/website/README.md, Page): the page's one dark block. Three real app screens,
 * each with what it is for, then six features in a grid of hairlines. Phones scroll the screens
 * sideways (CSS scroll snap).
 */
export function Platform({ copy, sample }: { copy: LandingCopy["platform"]; sample: string }) {
  return (
    <section id="platform" aria-labelledby="platform-title" className="scroll-mt-20 bg-[var(--nm-night)] py-24 text-white lg:py-36">
      <Container>
        <SectionHead id="platform-title" num="03" label={copy.label} line1={copy.titleLine1} line2={copy.titleLine2} text={copy.text} dark />

        <ul className="nm-reveal -mx-5 mt-14 flex snap-x snap-mandatory gap-5 overflow-x-auto px-5 pb-2 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-8 sm:overflow-visible sm:px-0 lg:mt-24 lg:gap-12">
          {copy.screens.map((screen, index) => (
            <li key={screen.title} className={cn("w-[72%] shrink-0 snap-center sm:w-auto", index === 1 && "sm:-mt-10 lg:-mt-16")}>
              <Phone src={SCREENS[index]} alt={screen.alt} dark className="nm-lift mx-auto max-w-[300px]" sizes="(max-width: 640px) 72vw, 300px" />
              <div className="nm-rule mt-8 border-t border-white/12 pt-5 [--nm-rule:var(--nm-mint)]">
                <p className="nm-num text-[13px] font-semibold text-[var(--nm-mint)]">{String(index + 1).padStart(2, "0")}</p>
                <h3 className="mt-2 font-display text-[19px] font-semibold">{screen.title}</h3>
                <p className="mt-2 text-[15.5px] leading-[1.75] text-white/60">{screen.text}</p>
              </div>
            </li>
          ))}
        </ul>
        <SampleTag className="mt-6 text-white/45">{sample}</SampleTag>

        <ul className="mt-20 grid border-t border-white/12 sm:grid-cols-2 lg:mt-28 lg:grid-cols-3">
          {copy.features.map((feature, index) => {
            const Icon = ICONS[index];
            return (
              <li
                key={feature.title}
                className={cn(
                  "nm-rule group border-b border-white/12 py-8 transition-colors duration-500 [--nm-rule:var(--nm-mint)] hover:bg-white/[0.025] sm:pe-8",
                  index % 2 === 1 && "sm:border-s sm:ps-8",
                  index % 3 === 0 ? "lg:border-s-0 lg:ps-0" : "lg:border-s lg:ps-8",
                )}
              >
                <Icon className="size-6 text-[var(--nm-mint)] transition-transform duration-500 motion-safe:group-hover:-translate-y-1" stroke={1.6} />
                <h3 className="mt-4 font-display text-[18px] font-semibold">{feature.title}</h3>
                <p className="mt-2 max-w-[26em] text-[15px] leading-[1.75] text-white/60">{feature.text}</p>
              </li>
            );
          })}
        </ul>
      </Container>
    </section>
  );
}
