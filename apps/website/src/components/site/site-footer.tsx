import { IconLanguage, IconMail } from "@tabler/icons-react";
import { LOGO_WORDMARK } from "@crmpro/shared/brand";
import { Logo } from "@/components/brand/logo";
import { LanguageLink } from "@/components/site/language-link";
import { CONTACT_EMAIL } from "@/config/site";
import type { LandingCopy } from "@/features/home/landing-copy";
import type { Locale } from "@/i18n/config";

/**
 * Footer, continuing the dark close: the logo and one line about Nomow, the language switch and
 * the contact address; two short link columns; the copyright; and the wordmark set very large
 * and faint along the bottom edge.
 */
export function SiteFooter({
  copy,
  nav,
  locale,
  signInHref,
}: {
  copy: LandingCopy["footer"];
  nav: LandingCopy["nav"];
  locale: Locale;
  signInHref: string;
}) {
  const other: Locale = locale === "ar" ? "en" : "ar";
  const link = "nm-link text-[15px] text-white/60 transition-colors hover:text-white";
  const pill =
    "inline-flex h-10 items-center gap-1.5 rounded-xl border border-white/12 px-3.5 text-[14px] text-white/80 transition-colors hover:border-white/30 hover:text-white";
  return (
    <footer className="relative overflow-clip border-t border-white/10 bg-[var(--nm-night)] text-white">
      <div className="mx-auto grid max-w-[1312px] gap-12 px-5 pt-16 sm:px-8 md:grid-cols-[1.6fr_1fr_1fr] lg:pt-20">
        <div>
          <Logo tone="onDark" className="text-[20px]" />
          <p className="mt-5 max-w-[22em] text-[15px] leading-relaxed text-white/60">{copy.tagline}</p>
          <div className="mt-7 flex flex-wrap gap-2">
            <LanguageLink to={other} label={other === "ar" ? "اقرأ الصفحة بالعربي" : "Read this page in English"} className={pill}>
              <IconLanguage className="size-4" stroke={1.7} />
              {other === "ar" ? "عربي" : "English"}
            </LanguageLink>
            <a href={`mailto:${CONTACT_EMAIL}`} dir="ltr" className={pill}>
              <IconMail className="size-4" stroke={1.7} />
              {CONTACT_EMAIL}
            </a>
          </div>
        </div>
        <nav aria-label={copy.product}>
          <h2 className="font-display text-[14px] font-semibold text-white/90">{copy.product}</h2>
          <ul className="mt-5 space-y-3.5">
            <li><a href="#journey" className={link}>{nav.journey}</a></li>
            <li><a href="#platform" className={link}>{nav.platform}</a></li>
            <li><a href="#roles" className={link}>{nav.roles}</a></li>
            <li><a href="#faq" className={link}>{nav.faq}</a></li>
          </ul>
        </nav>
        <nav aria-label={copy.start}>
          <h2 className="font-display text-[14px] font-semibold text-white/90">{copy.start}</h2>
          <ul className="mt-5 space-y-3.5">
            <li><a href="#demo" className={link}>{nav.demo}</a></li>
            {signInHref && <li><a href={signInHref} className={link}>{nav.signIn}</a></li>}
          </ul>
        </nav>
      </div>
      <div className="mx-auto mt-16 flex max-w-[1312px] flex-wrap justify-between gap-3 border-t border-white/10 px-5 pt-6 text-[13px] text-white/45 sm:px-8">
        <span>
          © {new Date().getFullYear()} Nomow. {copy.rights}
        </span>
        <span dir="ltr">nomow.app</span>
      </div>
      {/* The wordmark, very large and faint, cut by the bottom edge. */}
      <div aria-hidden="true" dir="ltr" className="mx-auto mt-10 max-w-[1312px] px-3 [mask-image:linear-gradient(to_bottom,black_60%,transparent)]">
        <svg viewBox={LOGO_WORDMARK.viewBox} className="block h-auto w-full translate-y-[8%] fill-white/[0.05]">
          <path d={LOGO_WORDMARK.lettersPath} />
          <path d={LOGO_WORDMARK.dotPath} className="fill-[var(--nm-mint)]/[0.09]" />
        </svg>
      </div>
    </footer>
  );
}
