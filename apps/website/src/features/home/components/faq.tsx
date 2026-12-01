import { CONTACT_EMAIL } from "@/config/site";
import type { LandingCopy } from "@/features/home/landing-copy";
import { FaqList } from "./faq-list";
import { Container, SectionLabel } from "./parts";

/**
 * Questions (docs/website/README.md, Page): the heading and a way to reach the team on the start
 * side, the answers between hairlines on the other.
 */
export function Faq({ copy }: { copy: LandingCopy["faq"] }) {
  return (
    <section id="faq" aria-labelledby="faq-title" className="scroll-mt-20 bg-white py-24 lg:py-36">
      <Container className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.45fr)] lg:gap-20">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <SectionLabel num="06" label={copy.label} />
          <h2 id="faq-title" className="mt-5 font-display text-[clamp(2rem,4.4vw,3.5rem)] leading-[1.15] rtl:leading-[1.42] font-semibold tracking-display text-balance">
            {copy.titleLine1}
            <br />
            {copy.titleLine2}
          </h2>
          <p className="mt-6 text-[17px] text-[var(--nm-text)]">{copy.text}</p>
          <a
            href={`mailto:${CONTACT_EMAIL}`}
            className="mt-2 inline-block border-b-[1.5px] border-[var(--nm-ink)] pb-1 font-display text-[16px] font-semibold transition-colors hover:border-[var(--nm-emerald)] hover:text-[var(--nm-emerald)]"
          >
            {copy.talk}
          </a>
        </div>
        <FaqList items={copy.items} />
      </Container>
    </section>
  );
}
