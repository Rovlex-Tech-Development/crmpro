import Image, { getImageProps } from "next/image";
import { preload } from "react-dom";
import { IconBolt, IconCheck, IconPhone } from "@tabler/icons-react";
import residentialTowers from "@/assets/hero/residential-towers.jpg";
import housePalms from "@/assets/hero/house-palms.jpg";
import todayShot from "@/assets/product/light/today.jpg";
import type { HomeCopy } from "@/features/home/copy";
import { Live } from "./live";
import { PhoneToday } from "./phone-today";
import { PrimaryButton } from "./primary-button";

const BLANK = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";

/**
 * Hero (reference: cal.com): a bold, centred headline with two small live pieces set in the
 * text, the actions, then the product itself on a navy plate over the towers photo, where a
 * new lead arrives and gets an owner. Everything moves on its own clock, never with scroll.
 */
export function Hero({ copy, phone }: { copy: HomeCopy["hero"]; phone: HomeCopy["phone"] }) {
  const { props: desktop } = getImageProps({
    src: todayShot,
    alt: copy.shotAlt,
    quality: 80,
    priority: true,
    sizes: "(max-width: 1240px) 96vw, 1140px",
  });
  // Preload the desktop screen for larger screens only (phones never need it). The deploy's image
  // warm-up (infra/deploy.sh) reads these preload links to encode the hero's sizes ahead of visitors.
  preload(desktop.src, {
    as: "image",
    imageSrcSet: desktop.srcSet,
    imageSizes: desktop.sizes,
    media: "(min-width: 640px)",
    fetchPriority: "high",
  });
  return (
    // Pulled up under the floating header (h-14 plus its 12px/16px top gap), so the hero's grid
    // and washes run behind it with no seam.
    <section className="relative -mt-[4.25rem] overflow-clip pt-[calc(3.5rem+4.25rem)] pb-20 sm:-mt-[4.5rem] sm:pt-[calc(5rem+4.5rem)] sm:pb-28">
      {/* Decoration (static): a faint blueprint grid behind the headline and two soft washes. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[760px]">
        <div className="nm-blueprint absolute inset-0" />
        <div className="nm-wash-emerald absolute -top-48 start-[-8%] size-[640px]" />
        <div className="nm-wash-gold absolute -top-24 end-[-10%] size-[560px]" />
      </div>
      <Live className="relative mx-auto flex max-w-[960px] flex-col items-center px-5 text-center sm:px-8">
        <span className="nm-rise inline-flex items-center gap-2 rounded-full border border-[var(--nm-line)] bg-white py-1 ps-1 pe-3.5 text-[13px] text-[var(--nm-text)] [--in:0ms]">
          <span className="rounded-full bg-[var(--nm-emerald-soft)] px-2.5 py-0.5 font-display text-[12px] font-semibold text-[var(--nm-emerald)]">
            {copy.badge}
          </span>
          <span className="max-sm:hidden">{copy.badgeText}</span>
          <span className="sm:hidden">{copy.badgeShort}</span>
        </span>

        <h1 className="nm-rise mt-7 font-display text-[clamp(2.6rem,6.6vw,4.9rem)] leading-[1.06] font-bold tracking-[-0.04em] text-balance [--in:120ms] [html[lang=ar]_&]:text-[clamp(2.3rem,5.6vw,4.2rem)] [html[lang=ar]_&]:leading-[1.3] [html[lang=ar]_&]:tracking-normal">
          <span className="block">
            {copy.titleStart}{" "}
            {/* A photo set in the headline, like a word. */}
            <span className="relative mx-[0.06em] inline-block h-[0.78em] w-[1.3em] overflow-hidden rounded-[0.2em] align-[-0.08em] shadow-[inset_0_0_0_1px_rgb(15_23_42/0.08)]">
              <Image src={housePalms} alt="" fill sizes="(max-width: 639px) 80px, 130px" quality={75} className="object-cover object-[50%_55%]" />
            </span>{" "}
            {copy.titleMiddle}
          </span>
          <span className="block">
            {copy.titleFollowed}{" "}
            {/* A live call chip: "Calling" with a pulse, then "Done". */}
            {/* Sized in its own (small) font: 2.6em of it is the 0.78em of the headline the photo uses. */}
            <span className="relative mx-[0.2em] inline-flex h-[2.6em] items-center gap-[0.55em] rounded-full border border-[var(--nm-line)] bg-white ps-[0.35em] pe-[1em] align-middle font-display text-[0.3em] leading-none font-semibold tracking-normal shadow-[0_1px_2px_rgb(15_23_42/0.06)] max-sm:text-[0.36em]">
              <span className="relative grid size-[1.9em] place-items-center rounded-full bg-[var(--nm-emerald)] text-white">
                <span className="nm-anim nm-pulse absolute inset-0 rounded-full bg-[var(--nm-emerald)]" />
                <IconPhone className="relative size-[1em]" stroke={2.2} />
              </span>
              <span className="grid">
                <span className="nm-anim nm-chip-calling [grid-area:1/1] text-[var(--nm-text)]">{copy.chipCalling}</span>
                <span className="nm-anim nm-chip-done inline-flex items-center gap-[0.2em] [grid-area:1/1] text-[var(--nm-emerald)]">
                  <IconCheck className="size-[1em]" stroke={2.6} />
                  {copy.chipDone}
                </span>
              </span>
            </span>{" "}
            <span className="text-[var(--nm-emerald)]">{copy.titleEnd}</span>
          </span>
        </h1>

        <p className="nm-rise mt-6 max-w-[38em] text-[17px] leading-relaxed text-pretty text-[var(--nm-text)] [--in:240ms] sm:text-[18px]">
          {copy.lede}
        </p>

        <div className="nm-rise mt-8 flex flex-wrap items-center justify-center gap-3 [--in:360ms]">
          <PrimaryButton href="#demo" label={copy.primary} />
          <a
            href="#how"
            className="inline-flex h-12 items-center rounded-full border border-[var(--nm-border)] bg-white px-6 font-display text-[15px] font-semibold transition-colors hover:border-[var(--nm-ink)]"
          >
            {copy.secondary}
          </a>
        </div>
      </Live>

      {/* The product on a navy plate over the photo. */}
      <Live className="nm-rise relative mx-auto mt-14 max-w-[1240px] px-3 [--in:480ms] sm:mt-18 sm:px-8">
        {/* Grows slightly as it scrolls into view (CSS scroll timeline, app/site.css). */}
        <div className="nm-plate-scroll relative overflow-hidden rounded-[22px] bg-[var(--nm-ink)] p-2.5 sm:rounded-[30px] sm:p-7 lg:p-12">
          <Image
            src={residentialTowers}
            alt=""
            fill
            quality={60}
            priority
            sizes="(max-width: 1240px) 100vw, 1240px"
            className="-scale-x-100 object-cover object-[50%_35%] opacity-45"
          />
          {/* Phones: the agent's Today page on a phone. */}
          <div className="relative py-8 sm:hidden">
            <PhoneToday copy={phone} notify={copy} />
          </div>

          {/* Larger screens: the real Today page in a browser window. */}
          <div dir="ltr" className="relative overflow-hidden rounded-[12px] bg-white shadow-[0_40px_90px_-24px_rgb(0_0_0/0.65)] max-sm:hidden sm:rounded-[16px]">
            <div className="flex h-8 items-center gap-1.5 border-b border-[var(--nm-line)] px-3.5 sm:h-9">
              <span className="size-2.5 rounded-full bg-[#e5e6e9]" />
              <span className="size-2.5 rounded-full bg-[#e5e6e9]" />
              <span className="size-2.5 rounded-full bg-[#e5e6e9]" />
              <span className="mx-auto rounded-md bg-[var(--nm-paper)] px-10 py-0.5 text-[11px] text-[var(--nm-subtle)] max-sm:hidden">
                prime-estates.nomow.app
              </span>
            </div>
            {/* Phones never download it: below 640px the picture resolves to a 1px placeholder. */}
            <picture>
              <source media="(max-width: 639px)" srcSet={BLANK} />
              <source media="(min-width: 640px)" srcSet={desktop.srcSet} sizes={desktop.sizes} />
              <img {...desktop} alt={copy.shotAlt} className="block h-auto w-full" />
            </picture>
          </div>

          {/* A new lead arrives and gets an owner (loops while on screen). */}
          <div className="pointer-events-none absolute end-5 top-14 max-sm:hidden grid w-[min(300px,62%)] gap-2.5 text-start sm:end-12 sm:top-24 lg:end-20 lg:top-32">
            <div className="nm-anim nm-toast-a flex items-center gap-3 rounded-2xl border border-[var(--nm-line)] bg-white p-3 shadow-[0_18px_40px_-12px_rgb(15_23_42/0.35)]">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[var(--nm-gold-soft)] text-[var(--nm-gold-ink)]">
                <IconBolt className="size-4.5" stroke={2} />
              </span>
              <span className="min-w-0 leading-tight">
                <span className="block font-display text-[13.5px] font-semibold">{copy.toastNew}</span>
                <span className="block truncate text-[12px] text-[var(--nm-subtle)]">{copy.toastSource}</span>
              </span>
            </div>
            <div className="nm-anim nm-toast-b flex items-center gap-3 rounded-2xl bg-[var(--nm-ink)] p-3 text-white shadow-[0_18px_40px_-12px_rgb(15_23_42/0.5)]">
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[var(--nm-mint)] font-display text-[12px] font-semibold text-[var(--nm-ink)]">
                NE
              </span>
              <span className="min-w-0 leading-tight">
                <span className="block font-display text-[13.5px] font-semibold">{copy.toastAssigned}</span>
                <span className="block truncate text-[12px] text-[#9ca5b9]">{copy.toastNext}</span>
              </span>
            </div>
          </div>
        </div>
      </Live>
    </section>
  );
}
