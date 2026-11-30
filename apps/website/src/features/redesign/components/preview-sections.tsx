import type { CSSProperties } from "react";
import Image from "next/image";
import {
  IconArrowRight,
  IconBuildingSkyscraper,
  IconCheck,
  IconHistory,
  IconMessages,
  IconNotebook,
  IconPhoneOff,
  IconTable,
} from "@tabler/icons-react";
import attentionShot from "@/assets/product/light/crop-attention.jpg";
import viewsShot from "@/assets/product/light/crop-lead-views.jpg";
import performanceShot from "@/assets/product/light/crop-performance.jpg";
import nextShot from "@/assets/product/light/crop-today-next.jpg";
import dashboardShot from "@/assets/product/light/dashboard.jpg";
import type { Dictionary } from "@/i18n/get-dictionary";
import { cn } from "@/lib/utils";
import type { RedesignCopy } from "../copy";
import type { SectionsCopy } from "../sections-copy";
import { Live } from "./live";
import { PhoneToday } from "./phone-today";
import { Card } from "./preview-bento";
import { FaqList } from "./preview-faq-list";
import { SectionHeading } from "./section-heading";

/* ---------------------------------------------------------------- The problem */

const SCATTERED_ICONS = [IconTable, IconMessages, IconNotebook, IconPhoneOff];
const SCATTER = [
  { place: "top-[24%] start-[6%]", tilt: "-rotate-[5deg]", delay: "0ms" },
  { place: "top-[40%] end-[5%]", tilt: "rotate-[4deg]", delay: "-1.5s" },
  { place: "bottom-[20%] start-[10%]", tilt: "rotate-[3deg]", delay: "-3s" },
  { place: "bottom-[5%] end-[12%]", tilt: "-rotate-[3deg]", delay: "-4.5s" },
];

/** Why Nomow: leads scattered across a sheet, chats and a notebook, against one next step. */
export function PreviewProblem({ copy, extra }: { copy: Dictionary["problem"]; extra: SectionsCopy["problem"] }) {
  return (
    <section className="nm-band relative overflow-clip py-24 sm:py-28">
      <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
        <SectionHeading center label={copy.label} title={copy.title} lede={copy.text} />

        <Live className="nm-reveal mt-14 grid items-center gap-5 lg:grid-cols-[1fr_auto_1fr]">
          {/* Without: four scraps, tilted and drifting. */}
          <div className="relative min-h-[360px] overflow-hidden rounded-[28px] border border-dashed border-[var(--nm-border)] bg-[var(--nm-paper)] p-6">
            <span className="inline-flex items-center gap-2 rounded-full bg-[#fdecec] px-3 py-1 font-display text-[12.5px] font-semibold text-[#b4312b]">
              <span className="size-1.5 rounded-full bg-[#b4312b]" />
              {copy.before}
            </span>
            {copy.scattered.map((item, index) => {
              const Icon = SCATTERED_ICONS[index];
              const spot = SCATTER[index];
              return (
                <div key={item} className={cn("absolute", spot.place)}>
                  <div
                    className={cn(
                      "nm-anim nm-drift flex items-center gap-2.5 rounded-xl border border-[var(--nm-line)] bg-white px-3 py-2.5 text-[13.5px] text-[var(--nm-text)] shadow-[0_10px_24px_-12px_rgb(15_23_42/0.3)]",
                      spot.tilt,
                    )}
                    style={{ "--in": spot.delay } as CSSProperties}
                  >
                    <Icon className="size-4.5 shrink-0 text-[var(--nm-subtle)]" stroke={1.7} />
                    {item}
                  </div>
                </div>
              );
            })}
          </div>

          {/* The turn. */}
          <div className="flex items-center justify-center lg:flex-col">
            <span className="grid size-14 place-items-center rounded-full bg-[var(--nm-ink)] text-white shadow-[0_12px_30px_-10px_rgb(15_23_42/0.6)] max-lg:rotate-90">
              <IconArrowRight className="flip-rtl size-5" stroke={2} />
            </span>
            <span className="ms-3 font-display text-[12.5px] font-semibold text-[var(--nm-text)] lg:ms-0 lg:mt-3">{extra.arrow}</span>
          </div>

          {/* With: the real "Up next" card. */}
          <div className="relative overflow-hidden rounded-[28px] border border-[#b6eccf] bg-[var(--nm-emerald-soft)] p-6">
            <span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 font-display text-[12.5px] font-semibold text-[var(--nm-emerald)]">
              <span className="size-1.5 rounded-full bg-[var(--nm-emerald)]" />
              {copy.after}
            </span>
            <div className="mt-5 overflow-hidden rounded-2xl bg-white shadow-[0_18px_40px_-18px_rgb(0_101_70/0.45)] ring-1 ring-[#9fe1cb]">
              <Image src={nextShot} alt={copy.afterAlt} sizes="(max-width: 1024px) 90vw, 520px" quality={85} className="h-auto w-full" />
            </div>
            <p className="mt-5 text-[15.5px] leading-relaxed text-pretty text-[#0f5a40]">{copy.afterText}</p>
          </div>
        </Live>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- Features */

/** What's inside: three real screen crops and three small coded pieces. */
export function PreviewFeatures({ copy, extra }: { copy: Dictionary["features"]; extra: SectionsCopy["features"] }) {
  const shot = (src: typeof attentionShot, alt: string, sizes: string) => (
    <div className="w-full overflow-hidden rounded-xl bg-white shadow-[0_16px_40px_-18px_rgb(15_23_42/0.35)] ring-1 ring-black/5">
      <Image src={src} alt={alt} sizes={sizes} quality={85} className="nm-shot h-auto w-full" />
    </div>
  );
  return (
    <section id="features" className="nm-band relative scroll-mt-24 overflow-clip py-24 sm:py-28">
      <div aria-hidden="true" className="nm-wash-gold pointer-events-none absolute top-40 start-[-14%] size-[560px]" />
      <div className="relative mx-auto max-w-[1200px] px-5 sm:px-8">
        <SectionHeading label={copy.label} title={copy.title} />

        <div className="nm-reveal mt-12 grid gap-4 md:grid-cols-6">
          <Card className="md:col-span-4" title={copy.attention.title} text={copy.attention.text}>
            {shot(attentionShot, copy.attention.alt, "(max-width: 768px) 90vw, 720px")}
          </Card>
          <Card tone="navy" className="md:col-span-2" title={copy.performance.title} text={copy.performance.text}>
            {shot(performanceShot, copy.performance.alt, "(max-width: 768px) 90vw, 360px")}
          </Card>
          <Card className="md:col-span-3" title={copy.views.title} text={copy.views.text}>
            {shot(viewsShot, copy.views.alt, "(max-width: 768px) 90vw, 540px")}
          </Card>
          <Card tone="navy" className="md:col-span-3" title={copy.spend.title} text={copy.spend.text}>
            <div className="w-full max-w-[400px] space-y-4">
              {extra.spend.map((row, index) => (
                <div key={row.source}>
                  <div className="flex items-baseline justify-between text-[13px]">
                    <span className="text-[#b4bccc]">{row.source}</span>
                    <span className="font-display font-semibold">
                      {row.perLead} <span className="font-sans text-[11.5px] font-normal text-[#8a93a8]">{extra.perLead}</span>
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/10">
                    <div
                      className={cn("nm-anim nm-bar h-full rounded-full", index === 1 ? "bg-[var(--nm-gold)]" : "bg-[var(--nm-mint)]")}
                      style={{ "--fill": row.share, "--in": `${index * 140}ms` } as CSSProperties}
                    />
                  </div>
                </div>
              ))}
            </div>
          </Card>
          <Card tone="mint" className="md:col-span-3" title={copy.projects.title} text={copy.projects.text}>
            <div className="w-full max-w-[360px] space-y-2.5">
              {extra.projects.map((project, index) => (
                <div
                  key={project.name}
                  className="flex items-center gap-3 rounded-2xl border border-[#b6eccf] bg-white p-3 transition-transform duration-300 hover:-translate-y-0.5"
                >
                  <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl", ["bg-[var(--nm-ink)] text-white", "bg-[var(--nm-emerald)] text-white", "bg-[var(--nm-gold-soft)] text-[var(--nm-gold-ink)]"][index])}>
                    <IconBuildingSkyscraper className="size-5" stroke={1.7} />
                  </span>
                  <span className="font-display text-[14.5px] font-semibold">{project.name}</span>
                  <span className="ms-auto rounded-full bg-[var(--nm-emerald-soft)] px-2.5 py-0.5 text-[12px] font-semibold text-[var(--nm-emerald)] tabular-nums">
                    {project.leads} {extra.leads}
                  </span>
                </div>
              ))}
            </div>
          </Card>
          <Card tone="gold" className="md:col-span-3" title={copy.team.title} text={copy.team.text}>
            <div className="grid w-full max-w-[380px] gap-2.5">
              {extra.audit.map((entry) => (
                <div key={entry.what} className="flex items-start gap-3 rounded-2xl border border-[#f6d9b4] bg-white p-3.5">
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[var(--nm-gold-soft)] text-[var(--nm-gold-ink)]">
                    <IconHistory className="size-4.5" stroke={1.8} />
                  </span>
                  <span className="min-w-0 text-[13.5px] leading-snug">
                    <span className="font-semibold">{entry.who}</span> <span className="text-[var(--nm-text)]">{entry.what}</span>
                    <span className="mt-0.5 block text-[11.5px] text-[var(--nm-subtle)]">{entry.when}</span>
                  </span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- Audiences */

/** For agents (the phone) and for managers (the dashboard). */
export function PreviewAudiences({
  copy,
  phone,
  notify,
}: {
  copy: SectionsCopy["audiences"];
  phone: RedesignCopy["phone"];
  notify: RedesignCopy["hero"];
}) {
  const points = (items: string[], dark: boolean) => (
    <ul className="mt-5 space-y-3">
      {items.map((item) => (
        <li key={item} className={cn("flex gap-3 text-[15.5px] leading-snug", dark ? "text-[#c3c9d6]" : "text-[#0f5a40]")}>
          <span className={cn("mt-0.5 grid size-5 shrink-0 place-items-center rounded-full", dark ? "bg-[var(--nm-emerald)]/25 text-[var(--nm-mint)]" : "bg-white text-[var(--nm-emerald)]")}>
            <IconCheck className="size-3" stroke={2.6} />
          </span>
          {item}
        </li>
      ))}
    </ul>
  );
  return (
    <section className="nm-band relative overflow-clip py-24 sm:py-28">
      <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
        <SectionHeading label={copy.label} title={copy.title} />
        <div className="nm-reveal mt-12 grid gap-4 lg:grid-cols-2">
          <Live className="nm-card flex flex-col overflow-clip rounded-[32px] border border-[#b6eccf] bg-[var(--nm-emerald-soft)]">
            <div className="p-8 sm:p-10">
              <span className="font-display text-[13px] font-semibold text-[var(--nm-emerald)]">{copy.agent.kicker}</span>
              <h3 className="mt-2 font-display text-[clamp(1.6rem,2.6vw,2.1rem)] leading-tight font-bold tracking-[-0.03em] [html[lang=ar]_&]:tracking-normal">
                {copy.agent.title}
              </h3>
              {points(copy.agent.points, false)}
            </div>
            {/* The phone rises out of the card's lower edge. */}
            <div className="relative mt-auto h-[400px] overflow-hidden">
              <div className="absolute inset-x-0 top-0">
                <PhoneToday copy={phone} notify={notify} />
              </div>
            </div>
          </Live>

          <div className="nm-card flex flex-col overflow-clip rounded-[32px] bg-[var(--nm-ink)] text-white">
            <div className="p-8 sm:p-10">
              <span className="font-display text-[13px] font-semibold text-[var(--nm-mint)]">{copy.manager.kicker}</span>
              <h3 className="mt-2 font-display text-[clamp(1.6rem,2.6vw,2.1rem)] leading-tight font-bold tracking-[-0.03em] [html[lang=ar]_&]:tracking-normal">
                {copy.manager.title}
              </h3>
              {points(copy.manager.points, true)}
            </div>
            {/* The dashboard, cropped by the card's corner. */}
            <div dir="ltr" className="relative mt-auto h-[400px] overflow-hidden ps-8 sm:ps-10">
              <div className="absolute top-0 start-8 w-[920px] rounded-tl-[22px] bg-[#e6e9ee] p-2 pe-0 pb-0 shadow-[0_30px_70px_-20px_rgb(0_0_0/0.7)] sm:start-10">
                <div className="overflow-hidden rounded-tl-2xl bg-white">
                <Image src={dashboardShot} alt={copy.manager.shotAlt} sizes="920px" quality={80} className="nm-shot h-auto w-full origin-top-left" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- FAQ */

/** Questions: the heading stays beside the list on large screens; answers open in place. */
export function PreviewFaq({ copy }: { copy: SectionsCopy["faq"] }) {
  return (
    <section id="faq" className="relative scroll-mt-24 py-24 sm:py-28">
      <div className="mx-auto grid max-w-[1200px] gap-10 px-5 sm:px-8 lg:grid-cols-[0.85fr_1.15fr]">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <SectionHeading label={copy.label} title={copy.title} />
        </div>
        <div className="nm-reveal">
          <FaqList items={copy.items} />
        </div>
      </div>
    </section>
  );
}
