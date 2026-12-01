import { notFound } from "next/navigation";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { FIND_WORKSPACE_URL } from "@/config/site";
import { Challenge } from "@/features/home/components/challenge";
import { DemoCta } from "@/features/home/components/demo-cta";
import { Faq } from "@/features/home/components/faq";
import { GettingStarted } from "@/features/home/components/getting-started";
import { Hero } from "@/features/home/components/hero";
import { Journey } from "@/features/home/components/journey";
import { Platform } from "@/features/home/components/platform";
import { Roles } from "@/features/home/components/roles";
import { LANDING_COPY } from "@/features/home/landing-copy";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";

/**
 * The home page (docs/website/README.md, "Page"): the hero, the challenge, one client's journey,
 * the platform, each role, getting started, questions, and the demo request.
 */
export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(locale)) notFound();
  const copy = LANDING_COPY[locale];
  const dict = await getDictionary(locale);
  const sample = copy.hero.sample;

  return (
    <>
      <SiteHeader copy={copy.nav} locale={locale} signInHref={FIND_WORKSPACE_URL} />
      <main id="main">
        <Hero copy={copy.hero} />
        <Challenge copy={copy.challenge} />
        <Journey copy={copy.journey} sample={sample} />
        <Platform copy={copy.platform} sample={sample} />
        <Roles copy={copy.roles} sample={sample} />
        <GettingStarted copy={copy.start} />
        <Faq copy={copy.faq} />
        <DemoCta copy={copy.demo} form={dict.demo.form} locale={locale} />
      </main>
      <SiteFooter copy={copy.footer} nav={copy.nav} locale={locale} signInHref={FIND_WORKSPACE_URL} />
    </>
  );
}
