/**
 * Captures phone-size product screenshots for the website from a local CRM
 * (apps/web + apps/api) running on the seeded demo workspace. Same pages and
 * rules as capture-screenshots.mjs (seeded manager and agent, never the owner,
 * whose seed name is a real person's), at 390x844 CSS px and 3x density, so the
 * app's own phone layout renders.
 *
 *   CRM_URL=http://prime-estates.localhost:3011 node apps/website/scripts/capture-phone-screenshots.mjs
 *
 * Writes src/assets/product/phone/*.jpg. Uses an installed Chrome (CHROME_PATH to override).
 */
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, devices } from "playwright-core";

const BASE = process.env.CRM_URL ?? "http://prime-estates.localhost:3001";
// The seed's default demo password (packages/database/prisma/seed.ts), unless overridden there too.
const PASSWORD = process.env.SEED_USER_PASSWORD ?? "Password123!";
const CHROME = process.env.CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const OUT = join(dirname(fileURLToPath(import.meta.url)), "../src/assets/product/phone");
const THEME = process.env.THEME ?? "light";

const SHOTS = [
  { name: "dashboard", user: "manager", path: "/dashboard" },
  { name: "leads", user: "manager", path: "/leads" },
  { name: "deals", user: "manager", path: "/deals" },
  { name: "targets", user: "manager", path: "/targets" },
  { name: "today", user: "agent", path: "/today" },
];

/** Same rule as capture-screenshots.mjs: the owner's seed name must never appear. */
const RENAME = [
  ["Seif Admin", "Sherif Adel"],
  ["Seif", "Sherif"],
];

const USERS = { manager: "manager@primeestates.com", agent: "agent@primeestates.com" };
const onlyUsers = process.env.USERS?.split(",");

const browser = await chromium.launch({ executablePath: CHROME, headless: true });
mkdirSync(OUT, { recursive: true });

for (const [user, email] of Object.entries(USERS)) {
  if (onlyUsers && !onlyUsers.includes(user)) continue;
  const shots = SHOTS.filter((shot) => shot.user === user);
  const context = await browser.newContext({
    ...devices["iPhone 13"],
    viewport: { width: 390, height: 844 },
    screen: { width: 390, height: 844 },
    deviceScaleFactor: 3,
    colorScheme: THEME,
  });
  await context.addInitScript((value) => localStorage.setItem("crmpro-theme", value), THEME);
  const page = await context.newPage();

  await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
  await page.fill("#email", email);
  await page.fill("#password", PASSWORD);
  await page.keyboard.press("Enter");
  await page.waitForURL((url) => !url.pathname.startsWith("/login"), { timeout: 30_000 });

  for (const shot of shots) {
    await page.goto(`${BASE}${shot.path}`, { waitUntil: "networkidle" });
    await page.addStyleTag({ content: "nextjs-portal{display:none!important}" });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(2500);
    await page.evaluate((pairs) => {
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        for (const [from, to] of pairs) node.nodeValue = node.nodeValue.replaceAll(from, to);
      }
    }, RENAME);
    const leaked = await page.evaluate(() => document.body.innerText.includes("Seif"));
    if (leaked) throw new Error(`owner name still visible on ${shot.path}`);

    await page.screenshot({ path: join(OUT, `${shot.name}.jpg`), type: "jpeg", quality: 85 });
    console.log(`saved phone/${shot.name}.jpg`);
  }
  await context.close();
}

await browser.close();
