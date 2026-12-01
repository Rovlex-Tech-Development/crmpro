import Image from "next/image";
import type { CSSProperties } from "react";
import towers from "@/assets/hero/residential-towers.jpg";
import today from "@/assets/app/today.jpg";
import type { LandingCopy } from "@/features/home/landing-copy";
import { cn } from "@/lib/utils";
import { Container, Phone, PrimaryLink, SampleTag, TextLink } from "./parts";

const rise = (ms: number) => ({ "--in": `${ms}ms` }) as CSSProperties;

/**
 * Hero (docs/website/README.md, Page): the headline and the case for Nomow on the start side; on
 * the other, a building framed by the Nomow arch, with the real Today page on a phone in front of
 * it and the next step pinned to the photo. Below, four plain promises in a row.
 */
export function Hero({ copy }: { copy: LandingCopy["hero"] }) {
  return (
    <section aria-labelledby="hero-title" className="overflow-clip bg-white pt-8 lg:pt-14">
      <Container>
        <div className="grid items-center gap-14 lg:grid-cols-[minmax(0,1.12fr)_minmax(0,1fr)] lg:gap-10">
          <div className="lg:pb-24">
            <p className="nm-rise flex items-center gap-3 text-[14px] font-medium text-[var(--nm-text)] sm:text-[15px]" style={rise(0)}>
              <span aria-hidden="true" className="h-[2px] w-8 bg-[var(--nm-emerald)]" />
              {copy.kicker}
            </p>
            <h1
              id="hero-title"
              className="nm-rise mt-6 font-display text-[clamp(2.5rem,5.2vw,4.75rem)] leading-[1.1] rtl:leading-[1.42] font-semibold tracking-display text-[var(--nm-ink)]"
              style={rise(80)}
            >
              <span className="block">{copy.titleLine1}</span>
              <span className="block text-[var(--nm-emerald)]">{copy.titleLine2}</span>
            </h1>
            <p className="nm-rise mt-6 max-w-[33em] text-[17px] leading-[1.85] text-pretty text-[var(--nm-text)] sm:text-[19px]" style={rise(160)}>
              {copy.lede}
            </p>
            <div className="nm-rise mt-9 flex flex-wrap items-center gap-x-8 gap-y-5" style={rise(240)}>
              <PrimaryLink href="#demo">{copy.primary}</PrimaryLink>
              <TextLink href="#journey">{copy.secondary}</TextLink>
            </div>
            <p className="nm-rise mt-8 text-[13.5px] leading-relaxed text-[var(--nm-subtle)]" style={rise(320)}>
              {copy.proof}
            </p>
          </div>

          {/* The building in the arch, the phone and the next step. */}
          <div className="nm-rise relative mx-auto w-full max-w-[520px] lg:mx-0 lg:justify-self-end" style={rise(200)}>
            <div aria-hidden="true" className="nm-arch absolute -inset-x-4 -top-4 bottom-0 border border-b-0 border-[var(--nm-emerald)]/35 sm:-inset-x-5 sm:-top-5" />
            <div className="nm-arch relative aspect-[520/740] w-full overflow-hidden bg-[#dde5e1]">
              <Image
                src={towers}
                alt={copy.photoAlt}
                fill
                priority
                sizes="(max-width: 1024px) 90vw, 520px"
                placeholder="blur"
                className="nm-settle object-cover object-[30%_50%]"
              />
              <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-b from-transparent to-[#03110c]/40" />
            </div>
            <div className="nm-float absolute top-[30%] -start-6 w-[46%] max-w-[250px] sm:-start-9">
              <Phone src={today} alt={copy.phoneAlt} priority sizes="(max-width: 640px) 42vw, 250px" />
              <SampleTag className="mt-3 w-full justify-center">{copy.sample}</SampleTag>
            </div>
            <div style={{ "--float": "-3.5s" } as CSSProperties} className="nm-float absolute -end-3 top-[66%] rounded-2xl border border-[var(--nm-line)] bg-white px-5 py-4 shadow-[0_12px_32px_-10px_rgb(3_17_12/0.18)] sm:-end-6">
              <p className="flex items-center gap-2 text-[12.5px] font-medium text-[var(--nm-subtle)]">
                <span aria-hidden="true" className="nm-ping relative size-2 rounded-full bg-[var(--nm-emerald)]" />
                {copy.fact.label}
              </p>
              <p className="mt-1 font-display text-[16px] font-semibold text-[var(--nm-ink)] sm:text-[17px]">{copy.fact.title}</p>
              <p className="mt-0.5 text-[13px] text-[var(--nm-text)]">{copy.fact.meta}</p>
            </div>
          </div>
        </div>

        {/* Four plain promises, between hairlines. */}
        <ul className="nm-reveal mt-20 grid border-t border-[var(--nm-line)] sm:grid-cols-2 lg:mt-24 lg:grid-cols-4">
          {copy.index.map((item, index) => (
            <li
              key={item.title}
              className={cn(
                "nm-rule group border-b border-[var(--nm-line)] py-8 sm:pe-6 lg:border-b-0",
                index % 2 === 1 && "sm:border-s sm:ps-6",
                index === 0 ? "lg:border-s-0 lg:ps-0" : "lg:border-s lg:ps-6",
              )}
            >
              <p className="nm-num text-[14px] font-semibold text-[var(--nm-emerald)] transition-transform duration-500 motion-safe:group-hover:translate-x-1 rtl:motion-safe:group-hover:-translate-x-1">{String(index + 1).padStart(2, "0")}</p>
              <h2 className="mt-3 font-display text-[18px] font-semibold text-[var(--nm-ink)]">{item.title}</h2>
              <p className="mt-2 max-w-[24em] text-[15px] leading-[1.75] text-[var(--nm-text)]">{item.text}</p>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
