import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FIND_WORKSPACE_URL } from "@/config/site";
import { PreviewBento } from "@/features/redesign/components/preview-bento";
import { PreviewCta } from "@/features/redesign/components/preview-cta";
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
        <PreviewCta copy={copy.cta} demoHref={`/${locale}#demo`} />
      </main>
    </div>
  );
}
