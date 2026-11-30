import type { Metadata } from "next";
import { LOGO_WORDMARK } from "@crmpro/shared/brand";
import { notFound } from "next/navigation";
import { FIND_WORKSPACE_URL } from "@/config/site";
import { PreviewBento } from "@/features/redesign/components/preview-bento";
import { PreviewCta } from "@/features/redesign/components/preview-cta";
import { PreviewFooter } from "@/features/redesign/components/preview-footer";
import { PreviewHeader } from "@/features/redesign/components/preview-header";
import { PreviewHero } from "@/features/redesign/components/preview-hero";
import { PreviewScreens } from "@/features/redesign/components/preview-screens";
import { PreviewAudiences, PreviewFaq, PreviewFeatures, PreviewProblem } from "@/features/redesign/components/preview-sections";
import { SectionHeading } from "@/features/redesign/components/section-heading";
import { REDESIGN_COPY } from "@/features/redesign/copy";
import "@/features/redesign/redesign.css";
import { SECTIONS_COPY } from "@/features/redesign/sections-copy";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";

/**
 * Redesign prototype: the whole home page in the new direction (cal.com's feel, Nomow's
 * brand, light only), to judge before it replaces the current one. Not linked from anywhere
 * and kept out of search results.
 */
export const metadata: Metadata = {
  title: "Nomow · Redesign preview",
  robots: { index: false, follow: false },
};

/** The new site is light only: drop the dark class the layout may have set from the visitor's system. */
const LIGHT_ONLY = `document.documentElement.classList.remove("dark");document.documentElement.style.colorScheme="light";`;

/** "This is {brand}." with the brand set as the wordmark itself, sized to the heading's letters. */
function withWordmark(title: string) {
  const [before, after = ""] = title.split("{brand}");
  return (
    <>
      {before}
      <svg
        viewBox={LOGO_WORDMARK.viewBox}
        role="img"
        aria-label="Nomow"
        className="ms-[0.14em] inline-block h-[0.72em] w-auto fill-current align-[-0.02em]"
      >
        <path d={LOGO_WORDMARK.lettersPath} />
        <path d={LOGO_WORDMARK.dotPath} className="fill-[var(--nm-emerald)]" />
      </svg>
      {after}
    </>
  );
}

export default async function PreviewPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(locale)) notFound();
  const copy = REDESIGN_COPY[locale];
  const more = SECTIONS_COPY[locale];
  const dict = await getDictionary(locale);

  return (
    <div className="nm min-h-dvh">
      <script dangerouslySetInnerHTML={{ __html: LIGHT_ONLY }} />
      <PreviewHeader copy={copy.nav} extra={more.nav} locale={locale} signInHref={FIND_WORKSPACE_URL} />
      <main>
        <PreviewHero copy={copy.hero} phone={copy.phone} />
        <PreviewProblem copy={dict.problem} extra={more.problem} />
        <PreviewBento copy={copy.bento} />
        <PreviewFeatures copy={dict.features} extra={more.features} />
        <section id="screens" className="scroll-mt-24 pb-28">
          <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
            <SectionHeading center label={dict.product.label} title={withWordmark(dict.product.title)} lede={dict.product.lede} />
            <div className="nm-reveal mt-10">
              <PreviewScreens copy={dict.product} swipe={more.screens.swipe} />
            </div>
          </div>
        </section>
        <PreviewAudiences copy={more.audiences} phone={copy.phone} notify={copy.hero} />
        <PreviewFaq copy={more.faq} />
        <PreviewCta copy={copy.cta} form={dict.demo.form} locale={locale} />
      </main>
      <PreviewFooter copy={more.footer} nav={copy.nav} navExtra={more.nav} locale={locale} signInHref={FIND_WORKSPACE_URL} />
    </div>
  );
}
