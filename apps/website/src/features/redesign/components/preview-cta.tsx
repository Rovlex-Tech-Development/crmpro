import type { CSSProperties } from "react";
import Image from "next/image";
import { IconCheck, IconCoins, IconHomeCheck } from "@tabler/icons-react";
import residentialTowers from "@/assets/hero/residential-towers.jpg";
import type { RedesignCopy } from "../copy";
import { Live } from "./live";
import { PrimaryButton } from "./primary-button";

/**
 * The closing call to action: a navy panel with a light plan grid and two soft washes; the
 * pitch, both actions and three short reassurances on one side; on the other, the towers
 * photo in a frame with two small product cards drifting over it (a reservation and this
 * month's commission). Everything moving is transform only, and only while on screen.
 */
export function PreviewCta({ copy, demoHref }: { copy: RedesignCopy["cta"]; demoHref: string }) {
  return (
    <section id="demo" className="scroll-mt-24 px-3 pb-8 sm:px-8">
      <Live className="relative mx-auto max-w-[1200px] overflow-clip rounded-[32px] bg-[var(--nm-ink)] text-white">
        {/* Decoration (static): a plan grid, an emerald and a gold wash. */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="nm-plan-light absolute inset-0 [background-size:44px_44px] [mask-image:radial-gradient(ellipse_80%_90%_at_30%_40%,black_10%,transparent_75%)]" />
          <div className="absolute -top-56 start-[-12%] size-[620px] bg-[radial-gradient(closest-side,rgb(54_185_135/0.28),transparent)]" />
          <div className="absolute -end-40 -bottom-64 size-[620px] bg-[radial-gradient(closest-side,rgb(232_168_90/0.22),transparent)]" />
        </div>

        <div className="relative grid items-center gap-12 p-7 sm:p-12 lg:grid-cols-[1.05fr_1fr] lg:gap-10 lg:p-14">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 font-display text-[12.5px] font-semibold text-[var(--nm-mint)]">
              <span className="size-1.5 rounded-full bg-[var(--nm-mint)]" />
              {copy.badge}
            </span>
            <h2 className="mt-5 font-display text-[clamp(2rem,4.2vw,3.2rem)] leading-[1.06] font-bold tracking-[-0.035em] text-balance [html[lang=ar]_&]:leading-[1.3] [html[lang=ar]_&]:tracking-normal">
              {copy.title}
            </h2>
            <p className="mt-4 max-w-[30em] text-[17px] leading-relaxed text-pretty text-[#b4bccc]">{copy.text}</p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <PrimaryButton href={demoHref} label={copy.primary} />
              <a
                href="#how"
                className="inline-flex h-[3.25rem] items-center rounded-full border border-white/20 bg-white/[0.06] px-6 font-display text-[15px] font-semibold transition-colors hover:border-white/40 hover:bg-white/10"
              >
                {copy.secondary}
              </a>
            </div>

            <ul className="mt-9 flex flex-wrap gap-x-6 gap-y-2.5 text-[14px] text-[#b4bccc]">
              {copy.points.map((point) => (
                <li key={point} className="inline-flex items-center gap-2">
                  <span className="grid size-5 place-items-center rounded-full bg-[var(--nm-emerald)]/25 text-[var(--nm-mint)]">
                    <IconCheck className="size-3" stroke={2.6} />
                  </span>
                  {point}
                </li>
              ))}
            </ul>
          </div>

          {/* The photo in a frame, with two cards drifting over its edges. */}
          <div className="relative mx-auto w-full max-w-[520px] px-4 py-6 sm:px-8">
            <div className="relative aspect-[4/3] overflow-hidden rounded-[22px] ring-1 ring-white/10">
              <Image
                src={residentialTowers}
                alt={copy.photoAlt}
                fill
                quality={70}
                sizes="(max-width: 1024px) 90vw, 520px"
                className="-scale-x-100 object-cover object-[50%_40%]"
              />
              <div className="absolute inset-0 bg-[linear-gradient(to_top,rgb(15_23_42/0.55),transparent_55%)]" />
            </div>

            <div
              className="nm-anim nm-drift absolute start-0 bottom-2 flex items-center gap-3 rounded-2xl bg-white p-3 pe-4 text-[var(--nm-ink)] shadow-[0_20px_44px_-14px_rgb(0_0_0/0.55)] sm:bottom-4"
              style={{ "--in": "0ms" } as CSSProperties}
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[var(--nm-emerald-soft)] text-[var(--nm-emerald)]">
                <IconHomeCheck className="size-5" stroke={1.8} />
              </span>
              <span className="leading-tight">
                <span className="block text-[12px] text-[var(--nm-subtle)]">{copy.reserved}</span>
                <span className="block font-display text-[17px] font-bold tabular-nums">{copy.reservedValue}</span>
              </span>
            </div>

            <div
              className="nm-anim nm-drift absolute end-0 top-1 flex items-center gap-3 rounded-2xl bg-[var(--nm-gold-soft)] p-3 pe-4 text-[var(--nm-ink)] shadow-[0_20px_44px_-14px_rgb(0_0_0/0.55)] sm:top-3"
              style={{ "--in": "-3s" } as CSSProperties}
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white text-[var(--nm-gold-ink)]">
                <IconCoins className="size-5" stroke={1.8} />
              </span>
              <span className="leading-tight">
                <span className="block text-[12px] text-[var(--nm-gold-ink)]">{copy.commission}</span>
                <span className="block font-display text-[17px] font-bold tabular-nums">{copy.commissionValue}</span>
              </span>
            </div>
          </div>
        </div>
      </Live>
    </section>
  );
}
