import type { CSSProperties } from "react";
import { DemoForm } from "@/features/demo/components/demo-form";
import type { LandingCopy } from "@/features/home/landing-copy";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { Container, SectionLabel } from "./parts";

/**
 * The close, where every "Book a demo" leads: a dark section with the Nomow arch drawn faintly
 * behind the title, and the real demo request form in a white card on the other side.
 */
export function DemoCta({
  copy,
  form,
  locale,
}: {
  copy: LandingCopy["demo"];
  form: Dictionary["demo"]["form"];
  locale: Locale;
}) {
  return (
    <section id="demo" aria-labelledby="demo-title" className="relative scroll-mt-20 overflow-clip bg-[var(--nm-night)] py-24 text-white lg:py-32">
      <div
        aria-hidden="true"
        className="nm-arch absolute -bottom-40 start-[-8%] h-[min(820px,120%)] w-[min(560px,80vw)] border border-b-0 border-white/[0.08]"
      />
      <div
        aria-hidden="true"
        style={{ "--float": "-2s" } as CSSProperties}
        className="nm-float nm-arch absolute -bottom-40 start-[-2%] h-[min(700px,100%)] w-[min(400px,60vw)] border border-b-0 border-[var(--nm-mint)]/15"
      />
      <Container className="relative grid items-center gap-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-20">
        <div>
          <SectionLabel label={copy.label} dark />
          <h2 id="demo-title" className="mt-5 font-display text-[clamp(2.2rem,5vw,4rem)] leading-[1.12] rtl:leading-[1.4] font-semibold tracking-display text-balance">
            {copy.titleLine1}
            <br />
            <span className="text-[var(--nm-mint)]">{copy.titleLine2}</span>
          </h2>
          <p className="mt-6 max-w-[28em] text-[17px] leading-[1.8] text-white/60 lg:text-[19px]">{copy.text}</p>
        </div>
        <div className="rounded-[24px] bg-white p-6 text-[var(--nm-ink)] shadow-[0_40px_90px_-30px_rgb(0_0_0/0.7)] sm:p-10">
          <DemoForm copy={form} locale={locale} />
        </div>
      </Container>
    </section>
  );
}
