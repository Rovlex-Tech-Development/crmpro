import { IconArrowRight, IconLanguage, IconMenu2 } from "@tabler/icons-react";
import { Logo } from "@/components/brand/logo";
import { LanguageLink } from "@/components/site/language-link";
import type { LandingCopy } from "@/features/home/landing-copy";
import type { Locale } from "@/i18n/config";

/**
 * The bar: white, full width, the logo on the start side, four section links, and on the end side
 * the language, sign-in and the main action. A hairline appears under it once the page scrolls
 * (CSS scroll timeline, app/site.css). Phones get a menu (a <details>, so it works without
 * JavaScript).
 */
export function SiteHeader({ copy, locale, signInHref }: { copy: LandingCopy["nav"]; locale: Locale; signInHref: string }) {
  const other: Locale = locale === "ar" ? "en" : "ar";
  const otherLabel = other === "ar" ? "عربي" : "English";
  const otherAria = other === "ar" ? "اقرأ الصفحة بالعربي" : "Read this page in English";
  const links = [
    { href: "#journey", label: copy.journey },
    { href: "#platform", label: copy.platform },
    { href: "#roles", label: copy.roles },
    { href: "#faq", label: copy.faq },
  ];

  return (
    <header className="sticky top-0 z-50 bg-white">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:start-4 focus:top-3 focus:z-[60] focus:rounded-lg focus:bg-[var(--nm-ink)] focus:px-4 focus:py-2 focus:text-[14px] focus:text-white"
      >
        {copy.skip}
      </a>
      <div aria-hidden="true" className="nm-nav-shell absolute inset-x-0 bottom-0 h-px bg-[var(--nm-line)]" />
      <nav className="mx-auto flex h-[72px] w-full max-w-[1312px] items-center gap-4 px-5 sm:px-8 lg:gap-10">
        <a href={`/${locale}`} aria-label="Nomow" className="shrink-0">
          <Logo className="text-[16px] sm:text-[19px]" />
        </a>

        <ul className="hidden items-center gap-8 lg:flex">
          {links.map((link) => (
            <li key={link.href}>
              <a href={link.href} className="nm-link text-[15px] text-[var(--nm-text)] transition-colors hover:text-[var(--nm-ink)]">
                {link.label}
              </a>
            </li>
          ))}
        </ul>

        <div className="ms-auto flex items-center gap-2 sm:gap-6">
          <LanguageLink
            to={other}
            label={otherAria}
            className="hidden items-center gap-1.5 text-[15px] text-[var(--nm-text)] transition-colors hover:text-[var(--nm-ink)] md:inline-flex"
          >
            <IconLanguage className="size-4" stroke={1.7} />
            {otherLabel}
          </LanguageLink>
          {signInHref && (
            <a href={signInHref} className="hidden font-display text-[15px] font-semibold transition-colors hover:text-[var(--nm-emerald)] sm:inline">
              {copy.signIn}
            </a>
          )}
          <a
            href="#demo"
            className="group inline-flex h-11 items-center gap-2 rounded-xl bg-[var(--nm-emerald)] px-4 font-display text-[14px] font-semibold whitespace-nowrap text-white transition-[background-color,box-shadow] duration-300 hover:bg-[var(--nm-emerald-hover)] hover:shadow-[0_10px_24px_-10px_rgb(0_132_91/0.55)] sm:px-5 sm:text-[15px]"
          >
            <span className="sm:hidden">{copy.demoShort}</span>
            <span className="max-sm:hidden">{copy.demo}</span>
            <IconArrowRight className="flip-rtl size-4 transition-transform duration-300 group-hover:translate-x-0.5 max-sm:hidden rtl:group-hover:-translate-x-0.5" stroke={2} />
          </a>

          {/* Phones and tablets: a menu panel. */}
          <details className="relative lg:hidden">
            <summary
              aria-label={copy.menu}
              className="grid size-11 cursor-pointer list-none place-items-center rounded-xl border border-[var(--nm-line)] [&::-webkit-details-marker]:hidden"
            >
              <IconMenu2 className="size-5" stroke={1.8} />
            </summary>
            <div className="absolute end-0 top-[calc(100%+12px)] w-[min(300px,calc(100vw-40px))] rounded-2xl border border-[var(--nm-line)] bg-white p-2 shadow-[0_24px_50px_-20px_rgb(3_17_12/0.3)]">
              {links.map((link) => (
                <a key={link.href} href={link.href} className="block rounded-xl px-4 py-3 text-[15px] font-medium hover:bg-[var(--nm-paper)]">
                  {link.label}
                </a>
              ))}
              <LanguageLink to={other} label={otherAria} className="flex items-center gap-2 rounded-xl px-4 py-3 text-[15px] font-medium hover:bg-[var(--nm-paper)] md:hidden">
                <IconLanguage className="size-4.5" stroke={1.7} />
                {otherLabel}
              </LanguageLink>
              {signInHref && (
                <a href={signInHref} className="mt-1 block rounded-xl border border-[var(--nm-line)] px-4 py-3 text-center font-display text-[15px] font-semibold sm:hidden">
                  {copy.signIn}
                </a>
              )}
            </div>
          </details>
        </div>
      </nav>
    </header>
  );
}
