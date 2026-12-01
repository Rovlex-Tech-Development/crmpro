import { IconCheck } from "@tabler/icons-react";
import dashboard from "@/assets/app/dashboard.jpg";
import lead from "@/assets/app/lead.jpg";
import notifications from "@/assets/app/notifications.jpg";
import type { LandingCopy } from "@/features/home/landing-copy";
import { Container, Phone, SampleTag, SectionHead } from "./parts";

const SCREENS = [lead, notifications, dashboard];

/**
 * For every role (docs/website/README.md, Page): the sales agent, the sales manager and
 * management, each in a Nomow arch with the screen they live in, what it gives them in one line,
 * and four points between hairlines.
 */
export function Roles({ copy, sample }: { copy: LandingCopy["roles"]; sample: string }) {
  return (
    <section id="roles" aria-labelledby="roles-title" className="scroll-mt-20 bg-white py-24 lg:py-36">
      <Container>
        <SectionHead id="roles-title" num="04" label={copy.label} line1={copy.titleLine1} line2={copy.titleLine2} text={copy.text} />

        <ul className="mt-14 grid gap-16 md:grid-cols-3 md:gap-8 lg:mt-20 lg:gap-12">
          {copy.items.map((role, index) => (
            <li key={role.title} className="nm-reveal group">
              <div className="nm-arch relative mx-auto aspect-[4/5] max-w-[400px] overflow-hidden bg-[var(--nm-emerald-soft)]">
                <div className="absolute inset-x-[19%] top-[15%] transition-transform duration-700 ease-[cubic-bezier(0.2,0.7,0.2,1)] motion-safe:group-hover:-translate-y-4">
                  <Phone src={SCREENS[index]} alt={role.alt} sizes="(max-width: 768px) 60vw, 260px" />
                </div>
              </div>
              <h3 className="mt-8 font-display text-[22px] font-semibold">{role.title}</h3>
              <p className="mt-1.5 text-[16px] text-[var(--nm-text)]">{role.sub}</p>
              <ul className="mt-6 border-t border-[var(--nm-line)]">
                {role.points.map((point) => (
                  <li key={point} className="nm-rule flex items-start gap-3 border-b border-[var(--nm-line)] py-3.5 text-[15.5px] leading-[1.6]">
                    <IconCheck className="mt-1 size-4 shrink-0 text-[var(--nm-emerald)]" stroke={2.4} />
                    {point}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
        <SampleTag className="mt-8">{sample}</SampleTag>
      </Container>
    </section>
  );
}
