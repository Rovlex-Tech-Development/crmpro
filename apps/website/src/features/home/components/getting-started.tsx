import type { LandingCopy } from "@/features/home/landing-copy";
import { Container, SectionHead } from "./parts";

/**
 * Getting started (docs/website/README.md, Page): three steps, each under a large outlined
 * numeral and a hairline.
 */
export function GettingStarted({ copy }: { copy: LandingCopy["start"] }) {
  return (
    <section aria-labelledby="start-title" className="border-y border-[var(--nm-line)] bg-[var(--nm-paper)] py-24 lg:py-32">
      <Container>
        <SectionHead id="start-title" num="05" label={copy.label} line1={copy.title} text={copy.text} />
        <ol className="nm-reveal mt-14 grid gap-10 sm:grid-cols-3 sm:gap-8 lg:mt-20 lg:gap-12">
          {copy.steps.map((step, index) => (
            <li key={step.title} className="group">
              <span aria-hidden="true" className="nm-num nm-outline-num block text-[72px] leading-none font-semibold lg:text-[96px]">
                {index + 1}
              </span>
              <div className="nm-rule mt-6 border-t border-[var(--nm-line)] pt-6">
                <h3 className="font-display text-[20px] font-semibold">{step.title}</h3>
                <p className="mt-2 max-w-[26em] text-[16px] leading-[1.8] text-[var(--nm-text)]">{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </Container>
    </section>
  );
}
