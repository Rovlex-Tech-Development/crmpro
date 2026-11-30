import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FIND_WORKSPACE_URL } from "@/config/site";
import { PreviewBento } from "@/features/redesign/components/preview-bento";
import { PreviewHeader } from "@/features/redesign/components/preview-header";
import { PreviewHero } from "@/features/redesign/components/preview-hero";
import { REDESIGN_COPY } from "@/features/redesign/copy";
import "@/features/redesign/redesign.css";
import { hasLocale } from "@/i18n/config";

/**
 * Redesign prototype: the new hero and one bento row, to judge the look before the whole
 * page is rebuilt. Not linked from anywhere and kept out of search results.
 */
export const metadata: Metadata = {
  title: "Nomow · Redesign preview",
  robots: { index: false, follow: false },
};

export default async function PreviewPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(locale)) notFound();
  const copy = REDESIGN_COPY[locale];

  return (
    <div className="nm min-h-dvh">
      <PreviewHeader copy={copy.nav} locale={locale} signInHref={FIND_WORKSPACE_URL} />
      <main>
        <PreviewHero copy={copy.hero} phone={copy.phone} />
        <PreviewBento copy={copy.bento} />
        <section id="demo" className="scroll-mt-20 px-3 pb-6 sm:px-8">
          <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-6 rounded-[30px] bg-[var(--nm-ink)] px-7 py-12 text-white sm:px-12">
            <p className="max-w-[24em] font-display text-[clamp(1.5rem,3vw,2.2rem)] leading-tight font-bold tracking-[-0.03em] [html[lang=ar]_&]:tracking-normal">
              {copy.hero.badgeText}
            </p>
            <a
              href={`/${locale}#demo`}
              className="inline-flex h-12 items-center rounded-full bg-[var(--nm-emerald)] px-6 font-display text-[15px] font-semibold transition-colors hover:bg-[var(--nm-emerald-hover)]"
            >
              {copy.hero.primary}
            </a>
          </div>
        </section>
      </main>
    </div>
  );
}
