import { notFound } from "next/navigation";
import { LOGO_WORDMARK } from "@crmpro/shared/brand";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { FIND_WORKSPACE_URL } from "@/config/site";
import { DemoCta } from "@/features/home/components/demo-cta";
import { Hero } from "@/features/home/components/hero";
import { HowItWorks } from "@/features/home/components/how-it-works";
import { Screens } from "@/features/home/components/screens";
import { Audiences, Faq, Features, Problem } from "@/features/home/components/sections";
import { SectionHeading } from "@/features/home/components/section-heading";
import { HOME_COPY } from "@/features/home/copy";
import { SECTIONS_COPY } from "@/features/home/sections-copy";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";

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

/**
 * The home page (docs/website/README.md, "Page"): hero, the problem, how it works, features,
 * real screens, for agents and managers, questions, and the demo request.
 */
export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(locale)) notFound();
  const copy = HOME_COPY[locale];
  const more = SECTIONS_COPY[locale];
  const dict = await getDictionary(locale);

  return (
    <>
      <SiteHeader copy={copy.nav} extra={more.nav} locale={locale} signInHref={FIND_WORKSPACE_URL} />
      <main id="main">
        <Hero copy={copy.hero} phone={copy.phone} />
        <Problem copy={dict.problem} extra={more.problem} />
        <HowItWorks copy={copy.bento} />
        <Features copy={dict.features} extra={more.features} />
        <section id="screens" className="scroll-mt-24 py-24 sm:py-28">
          <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
            <SectionHeading center label={dict.product.label} title={withWordmark(dict.product.title)} lede={dict.product.lede} />
            <div className="nm-reveal mt-10">
              <Screens copy={dict.product} />
            </div>
          </div>
        </section>
        <Audiences copy={more.audiences} phone={copy.phone} notify={copy.hero} />
        <Faq copy={more.faq} />
        <DemoCta copy={copy.cta} form={dict.demo.form} locale={locale} />
      </main>
      <SiteFooter copy={more.footer} nav={copy.nav} navExtra={more.nav} locale={locale} signInHref={FIND_WORKSPACE_URL} />
    </>
  );
}
