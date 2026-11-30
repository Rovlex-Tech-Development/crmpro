import { IconLanguage, IconMail } from "@tabler/icons-react";
import { LOGO_WORDMARK } from "@crmpro/shared/brand";
import { Logo } from "@/components/brand/logo";
import { LanguageLink } from "@/components/site/language-link";
import { CONTACT_EMAIL } from "@/config/site";
import type { Locale } from "@/i18n/config";
import type { HomeCopy } from "@/features/home/copy";
import type { SectionsCopy } from "@/features/home/sections-copy";

/**
 * Footer: the logo and one line about Nomow, the language switch and the contact address;
 * two short link columns; the copyright; and the wordmark set very large and faint along
 * the bottom edge.
 */
export function SiteFooter({
  copy,
  nav,
  navExtra,
  locale,
  signInHref,
}: {
  copy: SectionsCopy["footer"];
  nav: HomeCopy["nav"];
  navExtra: SectionsCopy["nav"];
  locale: Locale;
  signInHref: string;
}) {
  const other: Locale = locale === "ar" ? "en" : "ar";
  const link = "text-[15px] text-[var(--nm-text)] transition-colors hover:text-[var(--nm-ink)]";
  return (
    <footer className="relative overflow-clip border-t border-[var(--nm-line)] bg-white">
      <div className="mx-auto grid max-w-[1200px] gap-12 px-5 pt-16 sm:px-8 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <Logo className="text-[20px]" />
          <p className="mt-4 max-w-[22em] text-[15px] leading-relaxed text-[var(--nm-text)]">{copy.tagline}</p>
          <div className="mt-6 flex flex-wrap gap-2">
            <LanguageLink
              to={other}
              label={other === "ar" ? "اقرأ الصفحة بالعربي" : "Read this page in English"}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--nm-line)] px-3.5 text-[14px] transition-colors hover:border-[var(--nm-border)]"
            >
              <IconLanguage className="size-4" stroke={1.7} />
              {other === "ar" ? "عربي" : "English"}
            </LanguageLink>
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              dir="ltr"
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--nm-line)] px-3.5 text-[14px] transition-colors hover:border-[var(--nm-border)]"
            >
              <IconMail className="size-4" stroke={1.7} />
              {CONTACT_EMAIL}
            </a>
          </div>
        </div>
        <nav aria-label={copy.product}>
          <h2 className="font-display text-[14px] font-semibold">{copy.product}</h2>
          <ul className="mt-4 space-y-3">
            <li><a href="#how" className={link}>{nav.how}</a></li>
            <li><a href="#features" className={link}>{nav.features}</a></li>
            <li><a href="#screens" className={link}>{navExtra.screens}</a></li>
            <li><a href="#faq" className={link}>{navExtra.faq}</a></li>
          </ul>
        </nav>
        <nav aria-label={copy.start}>
          <h2 className="font-display text-[14px] font-semibold">{copy.start}</h2>
          <ul className="mt-4 space-y-3">
            <li><a href="#demo" className={link}>{nav.demo}</a></li>
            {signInHref && <li><a href={signInHref} className={link}>{nav.signIn}</a></li>}
          </ul>
        </nav>
      </div>
      <div className="mx-auto mt-14 flex max-w-[1200px] flex-wrap justify-between gap-3 px-5 text-[13px] text-[var(--nm-subtle)] sm:px-8">
        <span>
          © {new Date().getFullYear()} Nomow. {copy.rights}
        </span>
        <span dir="ltr">nomow.app</span>
      </div>
      {/* The wordmark, very large and faint, cut by the bottom edge. */}
      <div aria-hidden="true" dir="ltr" className="mx-auto mt-10 max-w-[1240px] px-3 [mask-image:linear-gradient(to_bottom,black_70%,rgb(0_0_0/0.15))]">
        <svg viewBox={LOGO_WORDMARK.viewBox} className="block h-auto w-full translate-y-[4%] fill-[#e4e8ec]">
          <path d={LOGO_WORDMARK.lettersPath} />
          <path d={LOGO_WORDMARK.dotPath} className="fill-[#b6eccf]" />
        </svg>
      </div>
    </footer>
  );
}
