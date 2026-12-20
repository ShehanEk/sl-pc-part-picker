import type { Category } from '@/lib/site'
import {
  COOLING_TYPE_ORDER,
  compareGpuChips,
  consoleTypeLabel,
  coolingLabel,
  cpuFamily,
  driveLabel,
  gpuChip,
  peripheralLabel,
  sizeLabel,
} from '@/lib/specs'
import type { SeoPart } from '@/queries/seo'

/**
 * The spec filters, per category, shared by the category pages and the
 * builder so both offer the same filters under the same names.
 *
 * Written against a loose part shape: a category page passes its full
 * `SeoPart`, the builder its lighter `PartOffer`, which lacks some fields
 * (stock counts, laptop specs) that its categories never filter on.
 */
export type FacetPart = Partial<Omit<SeoPart, 'offers'>> & { model: string }

export type Facet = {
  label: string
  /** Several values when a part belongs under each, e.g. a cooler's sockets. */
  value: (p: FacetPart) => string | string[] | null
  /** Display order when alphabetical or numeric order would be wrong. */
  order?: string[]
  /** Like `order`, for values not known ahead of time. */
  sort?: (a: string, b: string) => number
  /** One line under the buttons. */
  note?: string
}

const STORAGE_TYPE = { 'm2-nvme': 'M.2 NVMe', 'm2-sata': 'M.2 SATA', sata: 'SATA' } as const

/**
 * The specs worth filtering on, per category, in sidebar order.
 *
 * Only specs the data actually covers: a filter over a mostly-empty column
 * hides most of the list. Processors have no memory-type filter on purpose:
 * LGA1700 chips take either generation, so their `ramType` is null, and a DDR5
 * filter would wrongly hide them.
 */
export const FACETS: Record<Category, Facet[]> = {
  gpu: [
    { label: 'Video memory', value: (p) => (p.vramGb ? `${p.vramGb} GB` : null) },
    {
      label: 'GPU chipset',
      // In-stock cards only, so the list doesn't fill with chips nobody sells
      // now. The builder lists only in-stock parts and carries no count.
      value: (p) => (p.inStockShops === 0 ? null : gpuChip(p.model)),
      sort: compareGpuChips,
      note: 'Only chipsets in stock today.',
    },
  ],
  cpu: [{ label: 'Socket', value: (p) => p.socket ?? null }],
  motherboard: [
    { label: 'Socket', value: (p) => p.socket ?? null },
    { label: 'Memory type', value: (p) => p.ramType ?? null },
    { label: 'Form factor', value: (p) => p.formFactor ?? null },
  ],
  ram: [
    { label: 'Memory type', value: (p) => p.ramType ?? null },
    { label: 'Capacity', value: (p) => (p.capacityGb ? `${p.capacityGb} GB` : null) },
    { label: 'Speed', value: (p) => (p.speedMhz ? `${p.speedMhz} MHz` : null) },
  ],
  storage: [
    { label: 'Type', value: (p) => driveLabel(p.driveType), order: ['SSD', 'Hard disk'] },
    { label: 'Interface', value: (p) => (p.storageInterface ? STORAGE_TYPE[p.storageInterface] : null) },
    { label: 'Capacity', value: (p) => sizeLabel(p.capacityGb) },
  ],
  psu: [
    { label: 'Wattage', value: (p) => (p.ratedWatts ? `${p.ratedWatts} W` : null) },
    {
      label: 'Efficiency',
      value: (p) => p.efficiencyRating ?? null,
      order: ['80+', '80+ Bronze', '80+ Silver', '80+ Gold', '80+ Platinum', '80+ Titanium'],
    },
  ],
  case: [{ label: 'Form factor', value: (p) => p.formFactor ?? null }],
  peripherals: [
    {
      label: 'Type',
      value: (p) => peripheralLabel(p.peripheralType ?? null),
      order: ['Keyboard', 'Mouse', 'Gamepad'],
    },
    {
      label: 'Connection',
      value: (p) => (p.wireless == null ? null : p.wireless ? 'Wireless' : 'Wired'),
    },
  ],
  laptops: [
    { label: 'Graphics', value: (p) => p.gpuModel ?? null },
    { label: 'Processor', value: (p) => cpuFamily(p.cpuModel) },
    { label: 'Memory', value: (p) => (p.memoryGb ? `${p.memoryGb} GB` : null) },
    { label: 'Storage', value: (p) => sizeLabel(p.storageGb) },
  ],
  consoles: [
    { label: 'Type', value: (p) => consoleTypeLabel(p.consoleType ?? null), order: ['Console', 'Handheld'] },
    { label: 'Platform', value: (p) => p.platform ?? null },
  ],
  cooling: [
    { label: 'Type', value: (p) => coolingLabel(p.coolingType ?? null), order: COOLING_TYPE_ORDER },
    // A cooler fits several sockets, so it is counted and matched under each.
    { label: 'Socket', value: (p) => (p.coolerSockets?.length ? p.coolerSockets : null) },
    { label: 'Radiator', value: (p) => (p.radiatorMm ? `${p.radiatorMm} mm` : null) },
  ],
}

/** A row's value(s) for one facet, as a list. */
export function facetValues(v: string | string[] | null): string[] {
  return v === null ? [] : Array.isArray(v) ? v : [v]
}

export function countBy(values: string[]): Record<string, number> {
  const out: Record<string, number> = {}
  for (const v of values) out[v] = (out[v] ?? 0) + 1
  return out
}

export function toggle(set: Set<string>, value: string): Set<string> {
  const next = new Set(set)
  if (next.has(value)) next.delete(value)
  else next.add(value)
  return next
}

/**
 * "8 GB" before "12 GB": numbers by value, everything else alphabetically,
 * unless the facet gives its own order (80+ Bronze before Gold before Platinum).
 */
export function sortValues(values: string[], order?: string[]): string[] {
  if (order) {
    const rank = (v: string) => (order.includes(v) ? order.indexOf(v) : order.length)
    return values.sort((a, b) => rank(a) - rank(b) || a.localeCompare(b))
  }
  const num = (v: string) => {
    const m = v.match(/^([\d.]+)\s*(TB|GB|W)?/)
    if (!m) return null
    return Number(m[1]) * (m[2] === 'TB' ? 1000 : 1)
  }
  return values.sort((a, b) => {
    const x = num(a)
    const y = num(b)
    return x !== null && y !== null ? x - y : a.localeCompare(b)
  })
}
