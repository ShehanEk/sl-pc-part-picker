import { buildPowerDraw, evaluateBuild, type Build, type BuildPart, type BuildSlot } from '@/compat/build'
import type { PricePoint, SeoPart } from '@/queries/seo'

import type { Platform, Tier } from './tiers'

/**
 * Turns a tier's rules into tonight's parts list.
 *
 * Pure: given the catalogue and price history it always returns the same build,
 * so it runs once per night inside the cache warm and never on a page view.
 *
 * Priority when the budget is tight: keep the best graphics card, then the
 * largest drive, then the best processor. Within a slot the cheapest in-stock
 * part that meets the spec wins; ties go to the first listed.
 */

/** The categories the picker reads. */
export type Stock = Record<BuildSlot, SeoPart[]>

export type BuildLine = {
  slot: BuildSlot
  partId: string
  name: string
  shop: string
  priceLkr: number
  url: string
}

export type PickedBuild = {
  lines: BuildLine[]
  total: number
  /** True when the processor's box cooler stands in for the cooling slot. */
  boxCooler: boolean
}

export type Swap = { kind: 'less' | 'more'; slot: BuildSlot; partId: string; name: string; deltaLkr: number; note: string }

export type BuiltTier = {
  slug: string
  build: PickedBuild
  /** Nothing in stock fits the budget tonight; this is the cheapest that fits together. */
  overBudget: boolean
  shopCount: number
  /** Shops that stock every slot, cheapest total first. */
  oneShop: { shop: string; total: number }[]
  /** Shops missing at least one slot tonight. */
  partialShops: string[]
  /** Only the lines that differ from the AMD build, and the Intel total. */
  intel: { lines: BuildLine[]; total: number; boxCooler: boolean; overBudget: boolean } | null
  swaps: Swap[]
  /** Daily total of these exact parts, on days every one was in stock. */
  trend: PricePoint[]
  /** Pass messages from the compatibility checks. */
  checks: string[]
  updatedOn: string
}

type Offer = { part: SeoPart; shop: string; priceLkr: number; url: string }

/** Cheapest in-stock, still-current offer, optionally at one shop only. */
function bestOffer(part: SeoPart, shop?: string): Offer | null {
  for (const o of part.offers) {
    if (!o.inStock || o.stale) continue
    if (shop && o.shop !== shop) continue
    // Offers are sorted buyable first, then cheapest.
    return { part, shop: o.shop, priceLkr: o.priceLkr, url: o.url }
  }
  return null
}

function cheapest(parts: SeoPart[], ok: (p: SeoPart) => boolean, shop?: string): Offer | null {
  let best: Offer | null = null
  for (const p of parts) {
    if (!ok(p)) continue
    const o = bestOffer(p, shop)
    if (o && (!best || o.priceLkr < best.priceLkr)) best = o
  }
  return best
}

/** "Adata Legend 1TB" → 1000. Drive capacity is only in the title. */
export function driveGb(model: string): number | null {
  const m = model.match(/(\d+(?:\.\d+)?)\s?(TB|GB)\b/i)
  if (!m) return null
  const n = Number(m[1])
  return m[2].toUpperCase() === 'TB' ? Math.round(n * 1000) : n
}

const SIZE_RANK = { ITX: 0, mATX: 1, ATX: 2 } as const

const asBuildPart = (o: Offer): BuildPart => ({
  ...(o.part as unknown as BuildPart),
  shop: o.shop,
  priceLkr: o.priceLkr,
})

const line = (slot: BuildSlot, o: Offer): BuildLine => ({
  slot,
  partId: o.part.partId,
  name: `${o.part.brand} ${o.part.model}`.replace(/^Unbranded /, ''),
  shop: o.shop,
  priceLkr: o.priceLkr,
  url: o.url,
})

type Choice = { cpu: string; gpu: string | null; storageGb: number }

/**
 * One concrete build for a given processor, card and drive size, or null if a
 * slot has nothing in stock that fits.
 */
function assemble(
  stock: Stock,
  tier: Tier,
  platform: Platform,
  choice: Choice,
  shop?: string,
): { offers: Partial<Record<BuildSlot, Offer>>; boxCooler: boolean; build: Build } | null {
  const cpuPick = platform.cpus.find((c) => c.model === choice.cpu)!
  const offers: Partial<Record<BuildSlot, Offer>> = {}

  const cpu = cheapest(stock.cpu, (p) => p.model === choice.cpu, shop)
  if (!cpu) return null
  offers.cpu = cpu

  if (choice.gpu) {
    const gpu = cheapest(stock.gpu, (p) => p.model === choice.gpu, shop)
    if (!gpu) return null
    offers.gpu = gpu
  }

  const board = cheapest(
    stock.motherboard,
    (p) =>
      p.socket === platform.socket &&
      p.ramType === platform.ramType &&
      p.formFactor != null &&
      tier.boardSizes.includes(p.formFactor),
    shop,
  )
  if (!board) return null
  offers.motherboard = board

  const ram = cheapest(
    stock.ram,
    (p) => p.ramType === platform.ramType && p.capacityGb === tier.ramGb,
    shop,
  )
  if (!ram) return null
  offers.ram = ram

  const storage = cheapest(
    stock.storage,
    (p) => p.storageInterface === 'm2-nvme' && driveGb(p.model) === choice.storageGb,
    shop,
  )
  if (!storage) return null
  offers.storage = storage

  if (!cpuPick.boxCooler) {
    // Prefer an air cooler whose listing names the socket. Most listings name
    // none, so fall back to one of those; one naming other sockets never fits.
    const air = (p: SeoPart) => p.coolingType === 'air'
    const cooler =
      cheapest(stock.cooling, (p) => air(p) && (p.coolerSockets ?? []).includes(platform.socket), shop) ??
      cheapest(stock.cooling, (p) => air(p) && !(p.coolerSockets ?? []).length, shop)
    if (!cooler) return null
    offers.cooling = cooler
  }

  const partial: Build = {}
  for (const [slot, o] of Object.entries(offers)) partial[slot as BuildSlot] = asBuildPart(o)
  const need = Math.max(tier.minPsuWatts, buildPowerDraw(partial)?.watts ?? 0)

  const psu = cheapest(stock.psu, (p) => (p.ratedWatts ?? 0) >= need, shop)
  if (!psu) return null
  offers.psu = psu

  const boardSize = SIZE_RANK[board.part.formFactor!]
  const pcCase = cheapest(
    stock.case,
    (p) => p.formFactor != null && SIZE_RANK[p.formFactor] >= boardSize,
    shop,
  )
  if (!pcCase) return null
  offers.case = pcCase

  const build: Build = {}
  for (const [slot, o] of Object.entries(offers)) build[slot as BuildSlot] = asBuildPart(o)
  if (evaluateBuild(build).checks.some((c) => c.status === 'fail')) return null

  return { offers, boxCooler: cpuPick.boxCooler, build }
}

const SLOT_ORDER: BuildSlot[] = ['cpu', 'cooling', 'motherboard', 'ram', 'storage', 'gpu', 'psu', 'case']

function toPicked(a: NonNullable<ReturnType<typeof assemble>>): PickedBuild {
  const lines = SLOT_ORDER.filter((s) => a.offers[s]).map((s) => line(s, a.offers[s]!))
  return { lines, total: lines.reduce((n, l) => n + l.priceLkr, 0), boxCooler: a.boxCooler }
}

/** Best build under budget: card first, then drive size, then processor. */
function pickBest(
  stock: Stock,
  tier: Tier,
  platform: Platform,
  limits: { gpu?: string | null; storageGb?: number } = {},
) {
  const gpus = limits.gpu !== undefined ? [limits.gpu] : tier.gpus.length ? tier.gpus : [null]
  const sizes = limits.storageGb ? [limits.storageGb] : tier.storageGb
  // Kept in case nothing fits: the cheapest build is shown, flagged as over budget.
  let cheapestSeen: { a: NonNullable<ReturnType<typeof assemble>>; picked: PickedBuild; choice: Choice } | null = null
  for (const gpu of gpus) {
    for (const storageGb of sizes) {
      for (const cpu of platform.cpus) {
        const choice = { cpu: cpu.model, gpu, storageGb }
        const a = assemble(stock, tier, platform, choice)
        if (!a) continue
        const picked = toPicked(a)
        if (picked.total <= tier.budget) return { a, picked, choice, overBudget: false }
        if (!cheapestSeen || picked.total < cheapestSeen.picked.total) cheapestSeen = { a, picked, choice }
      }
    }
  }
  return cheapestSeen ? { ...cheapestSeen, overBudget: true } : null
}

/** Sum of the parts' daily lows, on days every part was in stock somewhere. */
function trendOf(partIds: string[], index: Record<string, PricePoint[]>): PricePoint[] {
  const byDay = new Map<string, number[]>()
  for (const id of partIds) {
    for (const p of index[id] ?? []) {
      const list = byDay.get(p.day) ?? []
      list.push(p.lowestLkr)
      byDay.set(p.day, list)
    }
  }
  return [...byDay.entries()]
    .filter(([, prices]) => prices.length === partIds.length)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([day, prices]) => ({ day, lowestLkr: prices.reduce((n, v) => n + v, 0) }))
}

export function buildTier(
  tier: Tier,
  stock: Stock,
  priceIndex: Record<string, PricePoint[]>,
  shops: readonly string[],
): BuiltTier | null {
  const best = pickBest(stock, tier, tier.amd)
  if (!best) return null
  const { a, picked, choice, overBudget } = best

  // The same spec at a single shop: same processor and card, same drive size.
  const oneShop: { shop: string; total: number }[] = []
  const partialShops: string[] = []
  for (const shop of shops) {
    const s = assemble(stock, tier, tier.amd, choice, shop)
    if (s) oneShop.push({ shop, total: toPicked(s).total })
    else partialShops.push(shop)
  }
  oneShop.sort((x, y) => x.total - y.total)

  // Intel: same card and drive, Intel processor, board and memory.
  const intelBest = pickBest(stock, tier, tier.intel, { gpu: choice.gpu, storageGb: choice.storageGb })
  const intel = intelBest
    ? {
        lines: intelBest.picked.lines.filter(
          (l) => !picked.lines.some((p) => p.slot === l.slot && p.partId === l.partId),
        ),
        total: intelBest.picked.total,
        boxCooler: intelBest.picked.boxCooler,
        overBudget: intelBest.overBudget,
      }
    : null

  const swaps: Swap[] = []
  if (choice.gpu) {
    const gpuLine = picked.lines.find((l) => l.slot === 'gpu')!
    const i = tier.gpus.indexOf(choice.gpu)
    // The nearest lower-ranked card that actually costs less, and the nearest
    // higher-ranked one that costs more. Prices do not always follow the ranking.
    const swapTo = (models: string[], kind: 'less' | 'more', note: string) => {
      for (const model of models) {
        const o = cheapest(stock.gpu, (p) => p.model === model)
        if (!o) continue
        const deltaLkr = o.priceLkr - gpuLine.priceLkr
        if (kind === 'less' ? deltaLkr < 0 : deltaLkr > 0) {
          swaps.push({ kind, slot: 'gpu', partId: o.part.partId, name: model, deltaLkr, note })
          return
        }
      }
    }
    swapTo(tier.gpus.slice(i + 1), 'less', 'A step down in graphics, for a lower total.')
    swapTo(tier.gpus.slice(0, i).reverse(), 'more', 'A step up in graphics, if the budget can stretch.')
  }
  const ramLine = picked.lines.find((l) => l.slot === 'ram')!
  const moreRam = cheapest(stock.ram, (p) => p.ramType === tier.amd.ramType && p.capacityGb === tier.ramGb * 2)
  if (moreRam) {
    swaps.push({
      kind: 'more',
      slot: 'ram',
      partId: moreRam.part.partId,
      name: `${tier.ramGb * 2}GB ${tier.amd.ramType} instead of ${tier.ramGb}GB`,
      deltaLkr: moreRam.priceLkr - ramLine.priceLkr,
      note: 'Worth it for streaming, editing or many apps open at once.',
    })
  }

  return {
    slug: tier.slug,
    build: picked,
    overBudget,
    shopCount: new Set(picked.lines.map((l) => l.shop)).size,
    oneShop: oneShop.slice(0, 3),
    partialShops,
    intel,
    swaps,
    trend: trendOf(picked.lines.map((l) => l.partId), priceIndex).slice(-90),
    checks: evaluateBuild(a.build)
      .checks.filter((c) => c.status === 'pass')
      .map((c) => c.message),
    updatedOn: [...Object.values(a.offers)]
      .map((o) => o!.part.updatedOn)
      .sort()
      .at(-1)!,
  }
}
