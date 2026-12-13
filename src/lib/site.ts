import { BUILD_SLOTS, type BuildSlot } from '@/compat/build'
import type { Category } from '@/scrapers/types'

export type { Category }

/**
 * Site identity, used by metadata, canonical URLs, the sitemap and JSON-LD.
 *
 * The absolute origin has to be known at build time, because canonical URLs and
 * sitemap entries cannot be relative. On Vercel the production domain is
 * supplied automatically, so nothing needs configuring until there is a custom
 * domain — at which point set NEXT_PUBLIC_SITE_URL, or every canonical will
 * keep pointing at the vercel.app host and split the ranking between two names.
 */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : 'http://localhost:3000')
).replace(/\/$/, '')

export const SITE_NAME = 'PCPrice.lk'

export const canonical = (path: string) => `${SITE_URL}${path}`

/**
 * Every category the site browses, in menu order: the build slots, then those
 * the builder does not use. A category is also its URL: /gpu, /peripherals.
 */
export const CATEGORIES: Category[] = [...BUILD_SLOTS, 'peripherals', 'laptops', 'consoles']

export const isCategory = (value: string): value is Category =>
  (CATEGORIES as string[]).includes(value)

/** Whether the PC builder has a slot for this category. */
export const isBuildSlot = (value: Category): value is BuildSlot =>
  (BUILD_SLOTS as string[]).includes(value)

/**
 * Per-category wording for the browse pages.
 *
 * `heading` leads the title and the H1, and is the noun a person actually
 * types — "graphics card price sri lanka", never "gpu price sri lanka". It is
 * singular because the title reads "Graphics card prices"; `plural` is for
 * running text and breadcrumbs, where "power supplies" is the natural form.
 *
 * `blurb` gives each page a paragraph of its own rather than eight
 * near-identical ones, which is the difference between eight indexed pages and
 * one indexed page plus seven treated as duplicates of it.
 */
export const CATEGORY_COPY: Record<
  Category,
  { heading: string; plural: string; singular: string; blurb: string }
> = {
  gpu: {
    heading: 'Graphics card',
    plural: 'graphics cards',
    singular: 'graphics card',
    blurb:
      'Every graphics card we can find in stock in Sri Lanka, with the cheapest local price for each and which shop has it. Prices are checked daily.',
  },
  cpu: {
    heading: 'Processor',
    plural: 'processors',
    singular: 'processor',
    blurb:
      'Desktop processors available in Sri Lanka, with local prices and the socket each one needs, so you can match a motherboard to it.',
  },
  motherboard: {
    heading: 'Motherboard',
    plural: 'motherboards',
    singular: 'motherboard',
    blurb:
      'Motherboards in stock in Sri Lanka, listed with their socket and memory generation so you can check a processor and memory fit before you buy.',
  },
  ram: {
    heading: 'RAM',
    plural: 'RAM',
    singular: 'memory kit',
    blurb:
      'Desktop DDR4 and DDR5 memory available in Sri Lanka, with capacity, speed and the cheapest local price for each kit.',
  },
  storage: {
    heading: 'SSD and hard drive',
    plural: 'SSDs and hard drives',
    singular: 'drive',
    blurb:
      'SSDs (NVMe, M.2 SATA and 2.5-inch SATA) and hard disks in stock in Sri Lanka, with capacity and the cheapest local price for each.',
  },
  psu: {
    heading: 'Power supply',
    plural: 'power supplies',
    singular: 'power supply',
    blurb:
      'Power supplies available in Sri Lanka, with rated wattage and efficiency rating, so you can size one against the card you are buying.',
  },
  case: {
    heading: 'PC case',
    plural: 'PC cases',
    singular: 'case',
    blurb:
      'PC cases in stock in Sri Lanka, with the largest motherboard size each one accepts and the cheapest local price.',
  },
  peripherals: {
    heading: 'Keyboard, mouse and gamepad',
    plural: 'keyboards, mice and gamepads',
    singular: 'keyboard, mouse or gamepad',
    blurb:
      'Gaming keyboards, mice and controllers from the major brands, Logitech, Razer, Corsair, SteelSeries, HyperX, ASUS and more, with the cheapest local price for each and which shop has it.',
  },
  laptops: {
    heading: 'Laptop',
    plural: 'laptops',
    singular: 'laptop',
    blurb:
      'New laptops from the major brands in stock in Sri Lanka, with processor, graphics, memory and storage, so you only compare a price against the same machine.',
  },
  consoles: {
    heading: 'Game console and handheld',
    plural: 'game consoles and handhelds',
    singular: 'console or handheld',
    blurb:
      'PlayStation, Xbox and Nintendo consoles and handheld gaming PCs like the Steam Deck, ROG Ally and Legion Go, with the cheapest local price for each.',
  },
  cooling: {
    heading: 'CPU cooler, fan and RGB',
    plural: 'coolers, fans and lighting',
    singular: 'cooler, fan or light',
    blurb:
      'Air and liquid CPU coolers, case fans, thermal paste and RGB lighting, with the cheapest local price for each and which shop has it.',
  },
}

/**
 * The shops we track, named in copy so the page says who the prices come from.
 *
 * Keep this in step with `src/scrapers/index.ts` — it is rendered in the public
 * footer and in the homepage meta description, so a shop missing here is a shop
 * the site tells people it does not cover.
 */
export const TRACKED_SHOPS = [
  'nanotek.lk',
  'redlinetech.lk',
  'gamestreet.lk',
  'chamacomputers.lk',
  'pcbuilders.lk',
  'winsoft.lk',
  'tecroot.lk',
] as const

/**
 * When each shop is expected to have run, from the caller workflows in
 * `.github/workflows/`. The desktop app's monitor compares a shop's last landed row
 * against this to tell "quiet because nothing changed" from "quiet because it
 * has stopped working".
 *
 * Hours are UTC, matching the cron expressions; Sri Lanka is UTC+5:30.
 *
 * `ci: false` marks a shop GitHub's runners cannot reach — each answered them
 * with 403 every night while serving the desktop app normally. Their workflows
 * keep `workflow_dispatch` but no schedule, and the desktop app runs them at
 * this slot instead.
 */
export const SHOP_SCHEDULE: Record<string, { cronUtc: string; localLabel: string; ci: boolean }> = {
  'tecroot.lk': { cronUtc: '0 18 */2 * *', localLabel: '23:30', ci: true },
  'winsoft.lk': { cronUtc: '30 18 */2 * *', localLabel: '00:00', ci: true },
  'nanotek.lk': { cronUtc: '0 19 */2 * *', localLabel: '00:30', ci: true },
  'redlinetech.lk': { cronUtc: '30 19 */2 * *', localLabel: '01:00', ci: true },
  'gamestreet.lk': { cronUtc: '0 20 */2 * *', localLabel: '01:30', ci: false },
  'chamacomputers.lk': { cronUtc: '30 20 */2 * *', localLabel: '02:00', ci: false },
  'pcbuilders.lk': { cronUtc: '0 21 */2 * *', localLabel: '02:30', ci: false },
}

/**
 * Hours since a shop's last expected run, from its cron's minute, hour and
 * day-of-month step ("*" or "*\/2"). Every other day since 2026-11-01 to halve
 * the database reads and page rebuilds each run causes.
 */
export function hoursSinceExpectedRun(cronUtc: string, now = new Date()): number {
  const [minute, hour, day] = cronUtc.split(' ')
  const step = day.startsWith('*/') ? Number(day.slice(2)) : 1
  const expected = new Date(now)
  expected.setUTCHours(Number(hour), Number(minute), 0, 0)
  // Walk back to the latest slot: today's may not have come round yet, and
  // with a step, today may not be a run day (cron runs days 1, 3, 5…).
  while (expected > now || (expected.getUTCDate() - 1) % step !== 0) {
    expected.setUTCDate(expected.getUTCDate() - 1)
  }
  return (now.getTime() - expected.getTime()) / 3_600_000
}

export const rupees = (n: number) => `Rs ${Math.round(n).toLocaleString('en-LK')}`

/** "graphics cards" → "Graphics cards". "RAM" and "SSDs…" are already cased. */
export function sentenceCase(s: string): string {
  return /^[A-Z]/.test(s) ? s : s[0].toUpperCase() + s.slice(1)
}
