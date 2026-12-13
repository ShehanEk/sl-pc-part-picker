import { unstable_cache } from 'next/cache'
import { and, asc, eq, inArray, ne, sql, type SQL } from 'drizzle-orm'

import { getDb } from '@/db'
import { listings, parts, priceHistory } from '@/db/schema'
import { cpuHasGraphics, type BuildPart } from '@/compat/build'
import { buildTier, type BuiltTier, type Stock } from '@/builds/pick'
import { TIERS } from '@/builds/tiers'
import { CATEGORIES, TRACKED_SHOPS, type Category } from '@/lib/site'
import type { CoolingType } from '@/lib/specs'

/**
 * The catalogue as the indexable pages need it.
 *
 * Deliberately not `loadCatalogue()`. That one exists to feed the configurator
 * and drops anything with no in-stock offer, which is right for a build tool and
 * wrong for a page that search engines have indexed: a card selling out
 * everywhere would take its URL down with it, and a URL that 404s loses whatever
 * ranking it had. Here every part with a listing keeps its page, and stock is
 * reported rather than used as a filter.
 */

/**
 * Two days. Prices only change when the pipeline runs (every other night since
 * 2026-11-01), and that run clears the `catalog` tag through /api/revalidate,
 * so this is a backstop rather than the refresh. At 30 minutes each refresh re-read the whole catalogue (~5 MB)
 * up to 48 times a day, which used up Neon's 5 GB free transfer by 25 October.
 */
const CACHE_SECONDS = 172_800

/**
 * Bump when any cached function below changes what it returns, so entries in
 * the old shape are not served after a deploy.
 */
const CACHE_VERSION = 'v1'

/**
 * unstable_cache with a key that is the same in every bundle.
 *
 * unstable_cache keys each entry on `fn.toString()`. The minifier compiles this
 * file differently for pages than for route handlers (share images, sitemap),
 * so the two got different keys and each filled its own copy of every entry
 * from Neon: a part page and its share image read the same part twice
 * (measured 2026-12-06). A wrapper whose toString is fixed gives one key, and
 * CACHE_VERSION takes over the job of invalidating on code changes.
 */
function cached<A extends unknown[], R>(name: string, fn: (...args: A) => Promise<R>) {
  const cb = (...args: A) => fn(...args)
  cb.toString = () => `${name}-${CACHE_VERSION}`
  return unstable_cache(cb, [name, CACHE_VERSION], { revalidate: CACHE_SECONDS, tags: ['catalog'] })
}

/** How old a listing may be before its price is presented as last-seen. */
export const STALE_AFTER_DAYS = 7

export type SeoOffer = {
  shop: string
  priceLkr: number
  url: string
  inStock: boolean
  /** ISO date. Used to caption a price we can no longer confirm. */
  seenOn: string
  stale: boolean
}

/** A build part widened to every category, since peripherals have pages too. */
export type SeoPart = Omit<BuildPart, 'category'> & {
  category: Category
  peripheralType: 'keyboard' | 'mouse' | 'gamepad' | null
  wireless: boolean | null
  cpuModel: string | null
  gpuModel: string | null
  memoryGb: number | null
  storageGb: number | null
  screenInches: number | null
  makerCode: string | null
  consoleType: 'console' | 'handheld' | null
  platform: string | null
  coolingType: CoolingType | null
  radiatorMm: number | null
  vramGb: number | null
  efficiencyRating: string | null
  /** cpu: has built-in graphics, so a build can run without a card. */
  integratedGraphics?: boolean | null
  offers: SeoOffer[]
  /** Cheapest in-stock price, or null when nobody has it. */
  bestLkr: number | null
  lowLkr: number
  highLkr: number
  inStockShops: number
  updatedOn: string
}

export type Directory = Record<Category, SeoPart[]>

export async function loadDirectory(): Promise<Directory> {
  const lists = await Promise.all(CATEGORIES.map((c) => loadCategory(c)))
  return Object.fromEntries(CATEGORIES.map((c, i) => [c, lists[i]])) as Directory
}

/**
 * One category of the directory, cached as its own entry.
 *
 * The whole directory was one entry until laptops took it to 2.4MB, past the
 * 2MB Next.js allows. Over the limit the write fails and the stale entry keeps
 * being served, so prices would have stopped updating without an error on the
 * page. Ten entries keep each well under it.
 */
export const loadCategory = cached('seo-category', _loadCategory)

async function _loadCategory(category: Category): Promise<SeoPart[]> {
  if (prefill) return prefill.categories.get(category) ?? []
  return directoryOrder(await seoParts(eq(parts.category, category)))
}

/** In stock first, then cheapest. */
function directoryOrder(list: SeoPart[]): SeoPart[] {
  return list.sort(
    (a, b) =>
      Number(b.inStockShops > 0) - Number(a.inStockShops > 0) ||
      (a.bestLkr ?? a.lowLkr) - (b.bestLkr ?? b.lowLkr),
  )
}

/**
 * The whole catalogue, built in bulk by warmCatalogue(). While it is set, the
 * cached loaders read from it instead of Neon.
 */
let prefill: {
  categories: Map<Category, SeoPart[]>
  pages: Map<string, PartPage>
  priceIndex: Record<string, PricePoint[]>
} | null = null

/**
 * Fills every catalogue cache entry right after the nightly clear.
 *
 * Each part page is its own cache entry. Left to fill on demand, crawlers
 * walking ~1,700 parts at about one a minute kept Neon awake nonstop (~6
 * CU-hrs/day, measured 2026-12-08). Here two bulk reads (~3 MB) build every
 * entry and Neon can sleep again a few minutes later.
 */
export async function warmCatalogue(): Promise<{ parts: number }> {
  const [all, priceIndex] = await Promise.all([seoParts(undefined), _loadPriceIndex()])

  const categories = new Map<Category, SeoPart[]>()
  for (const c of CATEGORIES) {
    categories.set(c, directoryOrder(all.filter((p) => p.category === c)))
  }

  const pages = new Map<string, PartPage>()
  for (const part of all) {
    // Same rule as _loadPart: the six nearest by headline price.
    const anchor = part.bestLkr ?? part.lowLkr
    const related = categories
      .get(part.category)!
      .filter((p) => p.partId !== part.partId)
      .map((p) => ({ p, gap: Math.abs((p.bestLkr ?? p.lowLkr) - anchor) }))
      .sort((a, b) => a.gap - b.gap)
      .slice(0, 6)
      .map((x) => x.p)
    pages.set(part.partId, { part, related, series: priceIndex[part.partId] ?? [] })
  }

  prefill = { categories, pages, priceIndex }
  try {
    await loadPriceIndex()
    for (const c of CATEGORIES) await Promise.all([loadCategory(c), loadPartIds(c)])
    await loadBuilds()
    for (let i = 0; i < all.length; i += 50) {
      await Promise.all(all.slice(i, i + 50).map((p) => loadPart(p.category, p.partId)))
    }
  } finally {
    prefill = null
  }
  return { parts: all.length }
}

/** Parts matching `where`, with their offers, as the pages show them. */
async function seoParts(where: SQL | undefined): Promise<SeoPart[]> {
  const db = getDb()
  const matching = db.select({ partId: parts.partId }).from(parts).where(where)
  const [allParts, allListings] = await Promise.all([
    db.select().from(parts).where(where),
    db.select().from(listings).where(inArray(listings.partId, matching)),
  ])

  const staleBefore = Date.now() - STALE_AFTER_DAYS * 86_400_000

  const byPart = new Map<string, SeoOffer[]>()
  for (const l of allListings) {
    const seen = l.scrapedAt instanceof Date ? l.scrapedAt : new Date(l.scrapedAt)
    const offer: SeoOffer = {
      shop: l.shop,
      priceLkr: Number(l.priceLkr),
      url: l.url,
      inStock: l.inStock,
      seenOn: seen.toISOString().slice(0, 10),
      stale: seen.getTime() < staleBefore,
    }
    const existing = byPart.get(l.partId)
    if (existing) existing.push(offer)
    else byPart.set(l.partId, [offer])
  }

  const out: SeoPart[] = []

  for (const p of allParts) {
    const slot = p.category

    const offers = byPart.get(p.partId)
    if (!offers || offers.length === 0) continue

    // Buyable first, then cheapest. A headline price you cannot pay is worse
    // than a higher one you can.
    offers.sort(
      (a, b) =>
        Number(b.inStock) - Number(a.inStock) ||
        Number(a.stale) - Number(b.stale) ||
        a.priceLkr - b.priceLkr,
    )

    const prices = offers.map((o) => o.priceLkr)
    const buyable = offers.filter((o) => o.inStock && !o.stale)

    out.push({
      partId: p.partId,
      category: slot,
      brand: p.brand,
      model: p.model,
      shop: offers[0].shop,
      priceLkr: offers[0].priceLkr,
      socket: p.socket,
      ramType: p.ramType,
      tdpWatts: p.tdpWatts,
      recommendedPsuWatts: p.recommendedPsuWatts,
      powerConnector: p.powerConnector,
      ramSlots: p.ramSlots,
      maxRamGb: p.maxRamGb,
      maxSupportedSpeedMhz: p.maxSupportedSpeedMhz,
      speedMhz: p.speedMhz,
      capacityGb: p.capacityGb,
      modules: p.modules,
      ratedWatts: p.ratedWatts,
      storageInterface: p.storageInterface,
      driveType: p.driveType,
      formFactor: p.formFactor,
      connectors: p.connectors,
      vramGb: p.vramGb,
      efficiencyRating: p.efficiencyRating,
      integratedGraphics: p.category === 'cpu' ? (p.integratedGraphics ?? cpuHasGraphics(p.model)) : null,
      peripheralType: p.peripheralType,
      wireless: p.wireless,
      cpuModel: p.cpuModel,
      gpuModel: p.gpuModel,
      memoryGb: p.memoryGb,
      storageGb: p.storageGb,
      screenInches: p.screenInches === null ? null : Number(p.screenInches),
      makerCode: p.makerCode,
      consoleType: p.consoleType,
      platform: p.platform,
      coolingType: p.coolingType,
      coolerSockets: p.coolerSockets,
      radiatorMm: p.radiatorMm,
      offers,
      bestLkr: buyable.length ? Math.min(...buyable.map((o) => o.priceLkr)) : null,
      lowLkr: Math.min(...prices),
      highLkr: Math.max(...prices),
      inStockShops: buyable.length,
      updatedOn: offers.map((o) => o.seenOn).sort().at(-1)!,
    })
  }

  return out
}

/**
 * The ids of every part in a category that has a page, a few KB per category.
 *
 * Checked before loadPart so that a URL for a part we don't have (old links,
 * bots guessing) 404s without a database query. Without it each made-up id was
 * its own cache miss, and the trickle kept Neon awake all day (~5 CU-hrs/day,
 * measured 2026-12-06).
 */
export const loadPartIds = cached('seo-part-ids', _loadPartIds)

async function _loadPartIds(category: Category): Promise<string[]> {
  if (prefill) return (prefill.categories.get(category) ?? []).map((p) => p.partId)
  const rows = await getDb()
    .selectDistinct({ partId: listings.partId })
    .from(listings)
    .innerJoin(parts, eq(parts.partId, listings.partId))
    .where(eq(parts.category, category))
  return rows.map((r) => r.partId)
}

export type PartPage = { part: SeoPart; related: SeoPart[]; series: PricePoint[] }

/**
 * One part page's data: the part, its six nearest-priced neighbours and its
 * price series, a few KB in all.
 *
 * Part pages used to read their whole category (up to ~1 MB) and the whole
 * price index (~0.9 MB) to show one part. After each nightly cache clear every
 * visited or crawled part page refetched both, about 200 MB of Neon transfer
 * per clear (measured 2026-12-02/03). Here only the rows the page shows leave
 * the database.
 */
export const loadPart = cached('seo-part', _loadPart)

async function _loadPart(category: Category, partId: string): Promise<PartPage | null> {
  if (prefill) {
    const page = prefill.pages.get(partId)
    return page && page.part.category === category ? page : null
  }
  const db = getDb()
  const [part] = await seoParts(and(eq(parts.category, category), eq(parts.partId, partId)))
  // One line per cache miss, so Vercel's logs show what still reaches Neon.
  console.log(`seo-part miss ${category}/${partId} ${part ? 'found' : 'none'}`)
  if (!part) return null

  // Nearest by headline price: the cheapest buyable offer, else the lowest
  // listed, the same rule as bestLkr ?? lowLkr.
  const anchor = part.bestLkr ?? part.lowLkr
  const near = await db
    .select({ partId: listings.partId })
    .from(listings)
    .innerJoin(parts, eq(parts.partId, listings.partId))
    .where(and(eq(parts.category, category), ne(listings.partId, partId)))
    .groupBy(listings.partId)
    .orderBy(
      sql`abs(coalesce(
        min(${listings.priceLkr}) filter (
          where ${listings.inStock}
            and ${listings.scrapedAt} >= now() - make_interval(days => ${STALE_AFTER_DAYS})
        ),
        min(${listings.priceLkr})
      ) - ${anchor})`,
    )
    .limit(6)

  const ids = near.map((r) => r.partId)
  const [related, series] = await Promise.all([
    ids.length ? seoParts(inArray(parts.partId, ids)) : Promise.resolve([]),
    priceSeries(partId),
  ])
  const order = new Map(ids.map((id, i) => [id, i]))
  related.sort((a, b) => order.get(a.partId)! - order.get(b.partId)!)

  return { part, related, series }
}

async function priceSeries(partId: string, days = 90): Promise<PricePoint[]> {
  const rows = await getDb()
    .select({
      day: priceHistory.recordedOn,
      lowest: sql<string>`min(${priceHistory.priceLkr})`,
    })
    .from(priceHistory)
    .where(
      sql`${priceHistory.partId} = ${partId}
          and ${priceHistory.recordedOn} >= current_date - make_interval(days => ${days})
          and coalesce(${priceHistory.inStock}, true)`,
    )
    .groupBy(priceHistory.recordedOn)
    .orderBy(asc(priceHistory.recordedOn))
  return rows.map((r) => ({ day: String(r.day), lowestLkr: Number(r.lowest) }))
}

export type PricePoint = { day: string; lowestLkr: number }

/**
 * Daily lows for every part in one query, rather than one query per page.
 *
 * There are ~1,000 part pages. Fetching a series per page would mean ~1,000
 * round trips per build; the whole table is small enough to hand back at once.
 */
export const loadPriceIndex = cached('seo-price-index', _loadPriceIndex)

async function _loadPriceIndex(days = 90): Promise<Record<string, PricePoint[]>> {
  if (prefill) return prefill.priceIndex
  const db = getDb()
  const rows = await db
    .select({
      partId: priceHistory.partId,
      day: priceHistory.recordedOn,
      lowest: sql<string>`min(${priceHistory.priceLkr})`,
    })
    .from(priceHistory)
    // In-stock prices only, so the chart agrees with the "cheapest in stock"
    // card beside it. A day with nothing in stock anywhere simply has no point.
    .where(
      sql`${priceHistory.recordedOn} >= current_date - make_interval(days => ${days})
          and coalesce(${priceHistory.inStock}, true)`,
    )
    .groupBy(priceHistory.partId, priceHistory.recordedOn)
    .orderBy(asc(priceHistory.partId), asc(priceHistory.recordedOn))

  const out: Record<string, PricePoint[]> = {}
  for (const r of rows) {
    ;(out[r.partId] ??= []).push({ day: String(r.day), lowestLkr: Number(r.lowest) })
  }
  return out
}

/** Flat list of every indexable part, for the sitemap. */
export async function listIndexableParts(): Promise<
  { category: Category; partId: string; updatedOn: string }[]
> {
  const directory = await loadDirectory()
  return CATEGORIES.flatMap((slot) =>
    directory[slot].map((p) => ({
      category: slot,
      partId: p.partId,
      updatedOn: p.updatedOn,
    })),
  )
}

/**
 * Tonight's ready-made builds for /builds, one small entry (~30 KB) for all of
 * them.
 *
 * Built from the cached categories and price index, so a miss reads no more
 * than they do, and warmCatalogue() fills it with the rest each night. A page
 * view never runs the picker.
 */
export const loadBuilds = cached('seo-builds', _loadBuilds)

async function _loadBuilds(): Promise<Record<string, BuiltTier | null>> {
  const [categories, priceIndex] = await Promise.all([
    Promise.all(CATEGORIES.map((c) => _loadCategory(c))),
    _loadPriceIndex(),
  ])
  const byCategory = Object.fromEntries(CATEGORIES.map((c, i) => [c, categories[i]])) as Record<Category, SeoPart[]>
  const stock: Stock = {
    cpu: byCategory.cpu,
    motherboard: byCategory.motherboard,
    ram: byCategory.ram,
    gpu: byCategory.gpu,
    storage: byCategory.storage,
    psu: byCategory.psu,
    case: byCategory.case,
    cooling: byCategory.cooling,
  }
  return Object.fromEntries(TIERS.map((t) => [t.slug, buildTier(t, stock, priceIndex, TRACKED_SHOPS)]))
}
