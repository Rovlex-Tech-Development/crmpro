import type { CSSProperties } from "react";
import { IconCheck, IconCoins, IconHomeCheck } from "@tabler/icons-react";
import { DemoForm } from "@/features/demo/components/demo-form";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import type { HomeCopy } from "@/features/home/copy";
import { Live } from "./live";

/**
 * The closing section, where every "Book a demo" leads: a navy panel with a plan grid and two
 * washes; the pitch and three reassurances on one side, the real demo request form in a white
 * card on the other, with two small product cards (a reservation, this month's commission)
 * drifting at its corners. Moving parts are transform only, and only while on screen.
 */
export function DemoCta({
  copy,
  form,
  locale,
}: {
  copy: HomeCopy["cta"];
  form: Dictionary["demo"]["form"];
  locale: Locale;
}) {
  return (
    <section id="demo" className="scroll-mt-24 px-3 pb-10 sm:px-8">
      <Live className="relative mx-auto max-w-[1200px] overflow-clip rounded-[32px] bg-[var(--nm-ink)] text-white">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="nm-plan-light absolute inset-0 [background-size:44px_44px] [mask-image:radial-gradient(ellipse_80%_90%_at_30%_40%,black_10%,transparent_75%)]" />
          <div className="absolute -top-56 start-[-12%] size-[620px] bg-[radial-gradient(closest-side,rgb(54_185_135/0.28),transparent)]" />
          <div className="absolute -end-40 -bottom-64 size-[620px] bg-[radial-gradient(closest-side,rgb(232_168_90/0.22),transparent)]" />
        </div>

        <div className="relative grid items-center gap-12 p-7 sm:p-12 lg:grid-cols-[1fr_1fr] lg:gap-14 lg:p-14">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 font-display text-[12.5px] font-semibold text-[var(--nm-mint)]">
              <span className="size-1.5 rounded-full bg-[var(--nm-mint)]" />
              {copy.badge}
            </span>
            <h2 className="mt-5 font-display text-[clamp(2rem,4.2vw,3.2rem)] leading-[1.06] font-bold tracking-[-0.035em] text-balance [html[lang=ar]_&]:leading-[1.3] [html[lang=ar]_&]:tracking-normal">
              {copy.title}
            </h2>
            <p className="mt-4 max-w-[30em] text-[17px] leading-relaxed text-pretty text-[#b4bccc]">{copy.text}</p>
            <ul className="mt-8 space-y-3 text-[15px] text-[#c3c9d6]">
              {copy.points.map((point) => (
                <li key={point} className="flex items-center gap-3">
                  <span className="grid size-6 place-items-center rounded-full bg-[var(--nm-emerald)]/25 text-[var(--nm-mint)]">
                    <IconCheck className="size-3.5" stroke={2.6} />
                  </span>
                  {point}
                </li>
              ))}
            </ul>
          </div>

          {/* The form, with two cards drifting at its corners. */}
          <div className="relative py-6 sm:px-6">
            <div
              aria-hidden="true"
              className="nm-anim nm-drift absolute -top-1 end-0 z-10 hidden items-center gap-3 rounded-2xl bg-[var(--nm-gold-soft)] p-3 pe-4 text-[var(--nm-ink)] shadow-[0_20px_44px_-14px_rgb(0_0_0/0.55)] sm:flex"
              style={{ "--in": "-3s" } as CSSProperties}
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white text-[var(--nm-gold-ink)]">
                <IconCoins className="size-5" stroke={1.8} />
              </span>
              <span className="leading-tight">
                <span className="block text-[12px] text-[var(--nm-gold-ink)]">{copy.commission}</span>
                <span className="block font-display text-[16px] font-bold tabular-nums">{copy.commissionValue}</span>
              </span>
            </div>

            <div className="relative rounded-[26px] bg-white p-6 text-[var(--nm-ink)] shadow-[0_40px_90px_-30px_rgb(0_0_0/0.8)] sm:p-8">
              <DemoForm copy={form} locale={locale} />
            </div>

            <div
              aria-hidden="true"
              className="nm-anim nm-drift absolute start-0 -bottom-2 z-10 hidden items-center gap-3 rounded-2xl bg-white p-3 pe-4 text-[var(--nm-ink)] shadow-[0_20px_44px_-14px_rgb(0_0_0/0.55)] ring-1 ring-black/5 sm:flex"
              style={{ "--in": "0ms" } as CSSProperties}
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[var(--nm-emerald-soft)] text-[var(--nm-emerald)]">
                <IconHomeCheck className="size-5" stroke={1.8} />
              </span>
              <span className="leading-tight">
                <span className="block text-[12px] text-[var(--nm-subtle)]">{copy.reserved}</span>
                <span className="block font-display text-[16px] font-bold tabular-nums">{copy.reservedValue}</span>
              </span>
            </div>
          </div>
        </div>
      </Live>
    </section>
  );
}
