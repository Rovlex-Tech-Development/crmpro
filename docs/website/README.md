# Nomow Website (`apps/website`)

Last updated: 2026-11-30

The public website at `nomow.app`. Today it is one page: a "coming soon" landing page with a
demo request form. It is built as a real site from the start (routing, locales, metadata,
sitemap) so it can grow into the full marketing site without a rewrite. Light only.

It is separate from the product:

| App            | What it is               | Host               |
| -------------- | ------------------------ | ------------------ |
| `apps/website` | Public marketing site    | `nomow.app`        |
| `apps/web`     | Tenant CRM (the product) | `<slug>.nomow.app` |
| `apps/admin`   | Platform admin           | `admin.nomow.app`  |

The website has no auth and no tenant data. Its only server-side code is the demo form's
server action, which emails demo requests to the team for now and will later send them as leads
to Nomow's own workspace (see "Demo form").

---

## Run it

```bash
pnpm dev:website        # http://localhost:3003 → redirects to /en or /ar
```

Per app: `pnpm --filter website build | lint | typecheck | capture`. It is part of the root
`pnpm dev`, `build`, `lint` and `typecheck` (turbo), and `.claude/launch.json` has a `website`
entry for the in-app preview.

Settings (see `apps/website/.env.example`). `NEXT_PUBLIC_*` values are baked in at build time,
so the image is built per environment, as for `apps/web`:

| Variable                         | Default (dev)                 | Production                    |
| -------------------------------- | ----------------------------- | ----------------------------- |
| `NEXT_PUBLIC_SITE_URL`           | `http://localhost:3003`       | `https://nomow.app`           |
| `NEXT_PUBLIC_FIND_WORKSPACE_URL` | `http://localhost:3001/login` | empty for now: hides "Sign in" |
| `NEXT_PUBLIC_CONTACT_EMAIL`      | `hello@mail.nomow.app`        | `hello@mail.nomow.app`        |
| `DEMO_LEADS_URL` (server)        | empty                         | later: Nomow workspace inbound URL |
| `DEMO_LEADS_API_KEY` (server)    | empty                         | later: API key from that workspace |
| `DEMO_EMAIL_TO` (server)         | empty                         | the team's address (now)      |
| `SITE_MAIL_FROM`, `SMTP_*` (server) | empty                      | Resend, as for the API        |

With no delivery set, development logs demo requests instead of sending them.

The contact inbox is `hello@mail.nomow.app`. The apex `nomow.app` has no MX record, so an address
on it bounces; mail lives on the `mail.nomow.app` subdomain.

`robots.txt` allows crawling only when `NEXT_PUBLIC_SITE_URL` is exactly `https://nomow.app`;
every other build (staging, local) disallows everything.

---

## Stack and structure

Same stack and conventions as `apps/web`: Next.js 16 (App Router), React 19, Tailwind CSS 4,
`@tabler/icons-react`, `cn()` from `clsx` + `tailwind-merge`, `cva` for variants, the same ESLint
and TypeScript config, and `NEXT_OUTPUT=standalone` support for Docker images. The only extra
dependency is `playwright-core` (dev), for the screenshot script.

```text
apps/website
├── scripts/capture-screenshots.mjs        desktop screenshots from a local CRM (see below)
├── scripts/capture-phone-screenshots.mjs  the same pages at phone size
└── src
    ├── app
    │   ├── [locale]/layout.tsx          html lang/dir, fonts, init script (js flag), metadata
    │   ├── [locale]/page.tsx            home: composes the sections below
    │   ├── [locale]/opengraph-image.tsx share image: white lockup on emerald
    │   ├── [locale]/not-found.tsx       localized 404; [...rest]/page.tsx sends unknown paths to it
    │   ├── globals.css                  Tailwind, brand tokens, base styles, reduced motion
    │   ├── site.css                     the site's palette (`.nm` on <body>), decoration, motion
    │   └── sitemap.ts, robots.ts, icon.svg, apple-icon.png
    ├── proxy.ts                         `/` and any locale-less path → /en or /ar
    ├── assets/hero/                     headline and section photos
    ├── assets/product/light/            desktop screenshots and crops (regenerate with `capture`)
    ├── assets/product/phone/            phone screenshots
    ├── i18n/                            config (locales, dir), dictionaries/en.ts + ar.ts
    ├── config/site.ts                   SITE_URL, FIND_WORKSPACE_URL, CONTACT_EMAIL
    ├── components/brand/logo.tsx        Logo lockup + LogoSymbol, from @crmpro/shared/brand
    ├── components/site/                 site-header (floating capsule), site-footer, language-link
    ├── features/home/                   copy.ts + sections-copy.ts (EN/AR), components/:
    │                                    hero, phone-today, how-it-works, sections (problem,
    │                                    features, audiences, FAQ), screens, faq-list, demo-cta,
    │                                    primary-button, section-heading, live
    └── features/demo/                   actions.ts (server action), mail.ts, types.ts, demo-form
```

New pages go under `app/[locale]/<page>/page.tsx` with their sections in
`features/<page>/components/`, and are added to `PAGES` in `sitemap.ts`.

---

## Languages

- Every page lives under `/en` or `/ar`. `proxy.ts` redirects locale-less paths using, in order:
  the `NEXT_LOCALE` cookie (set by the language switch), the browser's `Accept-Language`, then
  English. Both locales are prerendered as static HTML.
- The language switch is a plain link (a full page load), because `<html lang>` and `dir` change
  with the locale.
- Arabic sets `dir="rtl"`. Layout uses logical properties (`start`/`end`, `ms`/`pe`) so it
  mirrors by itself; arrows mirror with `flip-rtl`. **The logo, the hero arches and charts never
  mirror** (`dir="ltr"` on them).
- Copy lives in `src/i18n/dictionaries/en.ts`; `ar.ts` is typed against it, so a missing key is
  a type error.
- Arabic text is set in Alexandria (it covers Arabic); Alan Sans is Latin only.

---

## Copy

**Voice:** plain and direct. Short sentences, everyday words, one idea per sentence. Say what
the product does for the reader ("your agents know who to call today"), not what it "is".

**Arabic is written, not translated.** Use clear, professional Modern Standard Arabic in short
sentences, the way a business software company writes: everyday words (فريق المبيعات، الأهداف،
عرض توضيحي، المتابعة التالية), one idea per sentence. Two things were tried and rejected:
heavy, translated-sounding MSA (hard to read) and colloquial Egyptian with sales slang such as
سيلز، تارجت (not professional). The name is **نومو** (never plain نمو). Have a native speaker
read new Arabic copy before it ships.

**Rules:**

- Claim only what the product does today. Every feature on the page maps to a real screen:
  Today, Dashboard ("Needs attention now"), Leads and its quick views, Deals, Targets, My
  performance, Projects, Marketing spend, custom roles and the audit log. Don't present post-MVP
  work (WhatsApp messaging, Meta/Google Ads integrations, AI) as available.
- No invented numbers about the company (customers, results, launch dates).
- Product images are real screenshots with sample data, labelled **Sample data**.
- Don't name real developers, competitors or third-party products as customers or partners.

---

## Brand and design

Source of truth: `brand/nomow/kit/A` (set A, "Rising Arcade") and its guidelines PDF. Direction
(2026-11-30): the feel of cal.com, in Nomow's own brand. Bold, confident type; the product itself
as the hero; small pieces of real UI that move on their own clock; nothing tied to scroll
position except two gentle CSS scroll effects.

- **Logo:** `@crmpro/shared/brand` exports the outlined symbol and wordmark paths
  (`LOGO_SYMBOL`, `LOGO_WORDMARK`), `BRAND_NAME`, `BRAND_NAME_AR`, `BRAND_DOMAIN` and core
  colours. `apps/web`, `apps/admin` and `apps/website` all draw the logo from it. "This is
  nomow." sets the wordmark itself inside the heading.
- **Type:** Alexandria 700 for headlines (tight tracking in English, none in Arabic) and
  Alexandria 600 for UI labels; Alan Sans for text.
- **Colour (light only):** the whole palette, in `site.css` (`.nm` tokens): paper `#f5f7f9`,
  white cards, navy `#0f172a` for headlines, plates and contrast cards, emerald `#00845b` for
  actions and "done", mint `#36b987` on navy, sunset gold `#e8a85a` and its soft tint for warm
  accents and warnings. Selected text is solid emerald with white letters.
- **Shapes:** pill buttons and labels, cards with 24px corners, plates with 30px; sections
  alternate the page grey and white bands (`.nm-band`) with hairline edges.
- **Decoration (static, painted once):** a faint plan grid behind the hero and inside each card's
  visual, a dot field behind How it works, soft emerald and gold washes (radial gradients, never
  blur filters).

### Page

0. **Header** (`components/site/site-header.tsx`): a floating capsule, 12px below the top. At
   the top of the page it is transparent over the hero; a white pill with a soft shadow fades in
   over the first 96px of scroll (CSS scroll timeline). Links sit in a segmented group (How it
   works, Features, Screens, FAQ, the language switch); "Sign in" and a navy "Book a demo" pill
   with an emerald arrow on the right. Phones get a menu panel (`<details>`, works without
   JavaScript). A skip link comes first for keyboard users.
1. **Hero** (`hero.tsx`): a centred headline with two pieces set in the text: a photo chip (a
   modern house among palms) and a live call chip ("Calling" → "Done"). The lede, the primary
   button and "See how it works". Below, the product on a navy plate over the towers photo:
   larger screens see the real Today page in a browser window, phones see the agent's Today page
   on a phone (`phone-today.tsx`, coded to match the app, so it is sharp and reads in Arabic). A
   new lead arrives ("New lead · Facebook ad") and gets an owner ("Assigned to Nour"), on a loop.
   The plate grows from 95% to full size as it scrolls into view. Phones never download the
   desktop screenshot (`<picture>` with a 1px placeholder below 640px).
2. **The problem** (white band): scraps (a sheet, a group chat, a notebook, a missed call)
   tilted and drifting, against the real "Up next" card.
3. **How it works** (`how-it-works.tsx`): four cards, each a small live piece of the product:
   the lead flow (ad → owner → next step, joined by drawing lines), nudges going out one by one,
   money against target (navy, bars fill once), the same card in Arabic and English (gold).
4. **Features** (white band): six cards, three real screen crops (needs attention, an agent's
   numbers, what's slipping) and three coded (marketing spend, projects, roles and audit log).
5. **Screens** (`screens.tsx`): "This is nomow." with tabs (Today, Dashboard, Leads, Deals,
   Targets). Larger screens: the real screen in a browser window on a light plate; phones: the
   phone screenshot in a phone frame. Only the chosen screen is in the page.
6. **For agents and managers** (white band): the phone (agents) and the dashboard in a light
   bezel (managers), each with three points.
7. **FAQ** (`faq-list.tsx`): an accordion, one answer open at a time; the answer's height eases
   open (grid rows 0fr → 1fr) while its text fades in.
8. **Book a demo** (`demo-cta.tsx`, `#demo`): a navy panel with the pitch and three points, and
   the real demo request form in a white card, with two product cards drifting at its corners.
   Every "Book a demo" leads here.
9. **Footer** (`site-footer.tsx`): the logo and one line, the language switch and the contact
   address, two link columns, the copyright, and the wordmark set very large along the bottom.

### Motion

- **On their own clock, only while on screen:** the call chip, the hero's new-lead loop, the
  bento loops, the drifting cards and the button's shine. `<Live>` sets `data-live` while its
  block is in view and `site.css` pauses every `.nm-anim` otherwise.
- **Tied to scroll, in CSS only:** the header's pill fading in, the hero plate's scale, and
  sections rising in (`.nm-reveal`). These are scroll-driven animations
  (`animation-timeline: scroll()/view()`), run by the browser off the main thread; where
  unsupported, nothing moves and everything is shown.
- **Hover (pointer devices only):** cards lift; each bento visual reacts (the flow's steps rise
  and the joins turn gold, a nudge row offers its action, a target row shows its share, the
  language card flips); the primary button's label rolls and its arrow slides through.
- Only `opacity` and `transform` animate. Resting styles are the readable end state, so
  `prefers-reduced-motion` (all animation off) and visitors without JavaScript see a complete
  page.

### Performance budget

The previous home page lagged on phones and mid-range laptops: its hero blurred its headline with
scroll, its pinned product tour restyled a 660-element dashboard on every frame and animated
filters and shadows. The rules that keep this one light:

- **Nothing heavy is tied to scroll.** The only scroll-linked effects are CSS scroll timelines on
  three elements (transform and opacity). No JavaScript runs per scroll frame.
- **Only opacity and transform move**, never blur, `filter`, shadows or layout. No
  `backdrop-filter` anywhere (the header is solid white).
- **Loops pause off screen** (`<Live>`), and each is a few small elements.
- **Images:** AVIF/WebP through `next/image`; phones never download desktop screenshots, and the
  screens section loads only the chosen screen. Decoration is CSS gradients, painted once.
- **No WebGL, no Lottie, no video.**
- Measured 2026-11-30 (production build, Chrome trace of a scripted scroll through the whole page
  in 5s, 390×844 at 2× and 1440×900 at 2×): see the numbers in the commit "replace the home page"
  and re-measure with the same method after big changes: a Chrome trace (`devtools.timeline`)
  summing `UpdateLayoutTree` (with `elementCount`), `Paint` and `RasterTask`, plus a
  `requestAnimationFrame` frame-time histogram.

### Theme

Light only. The layout's init script only marks that JavaScript runs; there is no theme switch
and no dark tokens. The `dark:` variant is kept bound to a `.dark` class that is never set, so any
leftover `dark:` class stays inert.

---

## Product screenshots

All product images are real screenshots of `apps/web`, captured from the seeded demo workspace
(`prime-estates`), light theme:

- **Desktop** (`scripts/capture-screenshots.mjs`): 1440×900 at 2×, in
  `src/assets/product/light/` (full pages and exact crops).
- **Phone** (`scripts/capture-phone-screenshots.mjs`): 390×844 at 3×, in
  `src/assets/product/phone/` (Today, Dashboard, Leads, Deals, Targets). The app has no Arabic
  interface yet, so there are no Arabic shots.

To refresh them after UI changes:

```bash
pnpm docker:up && pnpm db:seed          # once
pnpm dev:api                            # and, in another terminal:
pnpm dev:web                            # http://prime-estates.localhost:3001
pnpm --filter website capture           # USERS=agent to redo part of the set
```

- The scripts sign in as the seeded **manager** and **agent**, never the owner, and rename the
  seed's owner ("Seif Admin" → "Sherif Adel") on screen before capturing, so no real person's name
  is published. The phone script stops if the real name is still on the page.
- They need an installed Chrome (`CHROME_PATH` to override). Sign-in is rate limited per IP and
  email; if a run times out at sign-in, wait for the window to pass (locally you can delete the
  `rate-limit:default:login:*` keys in Redis).
- Crops are exact: the element matching a CSS `selector` (preferred) or the box around a text
  `anchor`, with no padding, so no app chrome leaks in. The website frames them itself.
- Capture "Today" during the working day: early in the morning its counters are all zero.
- The seed's project names include real developers' projects (for example Madinaty, Eastown).
  They are visible in the Leads and Deals screenshots; decide before launch whether to keep them or
  change the seed's project names.

---

## Demo form

Four fields: name, mobile number, company, sales team size (optional). Team size is four
choices in a row (native radio buttons, styled), not a dropdown: one tap, all options visible,
no operating-system menu. It is built for conversion and access: visible labels, `autocomplete` and the right mobile keyboards, errors tied
to their fields (`aria-invalid`, `aria-describedby`) and announced, focus moved to the first
problem (or to the thank-you message), and it works without JavaScript (a server action with
`useActionState`). A hidden honeypot field drops bots.

**Where requests go:** the server action (`features/demo/actions.ts`) delivers each request one
of two ways. **Now:** as an **email to the team** (`DEMO_EMAIL_TO`, sent over SMTP by
`features/demo/mail.ts`, Resend on the server), since production and Nomow's own workspace don't
exist yet. **Later:** as a **lead in Nomow's own workspace** through the CRM's inbound leads API
(`POST /api/v1/inbound/leads`, see `docs/api/inbound-leads.md`), so demo requests are followed up
in Nomow itself, with an owner and a next step. The leads API wins when both are set. Abuse
limits: 5 requests per visitor an hour and 300 a day per server process; one email per form view.

- Payload: `fullName`, `phone`, `source: "Website"`, `externalId` (one per form view, so retries
  and double clicks never create a second lead), a `message` with the company, team size,
  language and page, and the ad's `utm_*` tags from the page URL.
- Setup: in Nomow's workspace, create an API key (Settings → Integrations; the workspace's plan
  needs API access), optionally pinned to a "Website" lead source. Set `DEMO_LEADS_URL` and
  `DEMO_LEADS_API_KEY` on the website server. Both are server-only.
- With no delivery set, development logs the request and shows the thank-you message;
  production shows an error with the contact email instead.
- Tested locally against a stub that records the request; not yet against a real workspace (the
  seeded workspace's plan has no API access).

---

## Deployment

Live on `nomow.app` from the **staging project on rovlex-vps** (`crmpro-staging`), until
production has its own server (decided 2026-11-25; `docs/infrastructure/deployment-plan.md` §3,
and [`infra/README.md`](../../infra/README.md) for the server side). It is one more container in
the same compose project, deploy job and secrets file, not a project of its own.

- **Image:** `apps/website/Dockerfile`, Next standalone (`NEXT_OUTPUT=standalone`, monorepo root
  traced, `@crmpro/shared` built first), Node 24, non-root, health check on `/robots.txt`. Built
  once by `release.yml` as `crmpro-website:<tree>` with `NEXT_PUBLIC_SITE_URL=https://nomow.app`
  and an empty `NEXT_PUBLIC_FIND_WORKSPACE_URL`, so "Sign in" is hidden everywhere.
- **Routing:** host Caddy → staging socket for `nomow.app` and `www.nomow.app`; the project Caddy
  sends `SITE_HOST` (`nomow.app`) to `website:3003`, redirects `www.` with a 308, and keeps the
  site out of staging's `noindex` (the site's own `robots.txt` allows indexing only when it was
  built for `https://nomow.app`).
- **Demo requests:** emailed to `DEMO_EMAIL_TO` (server secrets file) over the same SMTP settings
  as the API (Resend), from `SITE_MAIL_FROM`. Limits per process: 5 per visitor (client address
  from Caddy) an hour, 300 a day, and one email per form view. Once production has Nomow's own
  workspace, set `DEMO_LEADS_URL` + `DEMO_LEADS_API_KEY` and requests become leads instead
  (they win when both are set).
- **Images:** the optimised-image cache is the `website-cache` volume, so a redeploy keeps the
  encoded sizes; `deploy.sh` encodes the hero's sizes after the smoke tests. Encoding a size for
  the first time is the one heavy thing the site does: the 3840px hero AVIF takes ~8 s and peaks
  at ~425 MB (measured; ten at once ran a 320 MB container out of memory). So the container has
  512 MB / 1 CPU (idle ~50 MB), sharp runs one thread per encode with a 30 s limit
  (`experimental.imgOpt*` in `next.config.ts`), `MALLOC_ARENA_MAX=2` returns freed memory, and
  the project Caddy sends `/_next/image` to the site one request at a time.
- **Checks:** every deploy (`/en`, `/ar`, the `www` redirect); every pull request's rehearsal
  also submits the demo form without JavaScript and finds the email in Mailpit.

| Setting (build) | Value |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | `https://nomow.app` |
| `NEXT_PUBLIC_FIND_WORKSPACE_URL` | empty (hides "Sign in") until production serves "find my workspace" |
| `NEXT_PUBLIC_CONTACT_EMAIL` | `hello@mail.nomow.app` (default) |

### When production arrives

Build the image with production's "find my workspace" URL, set `SITE_HOST=nomow.app` in
production's settings and point the host Caddy's `nomow.app` + `www` at production's socket;
staging then serves a `noindex` preview on its own host (for example `site-staging.nomow.app`,
which the `-staging` route already reaches) or nothing.

### Open decisions

- **Where "find my workspace" lives in production.** The deployment plan had the apex serving it
  from `apps/web`; the website now has the apex. It needs its own address (for example a path on
  the apex routed to `apps/web`, or the website calling `POST /public/workspaces/find` itself);
  the site only needs the final URL in `NEXT_PUBLIC_FIND_WORKSPACE_URL`.
- **Nomow's own workspace** for demo leads, on a plan with API access.
- **Seed project names** in screenshots (see "Product screenshots").

---

## Roadmap

The landing page is step one. Planned growth, each a page under `app/[locale]/`:

1. Product pages per module (Leads, Today, Deals, Targets, Marketing spend).
2. Pricing, once plans are public.
3. Legal: privacy policy and terms (needed before the form collects data at scale).
4. Help or docs, if not hosted elsewhere.
