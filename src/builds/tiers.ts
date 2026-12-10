/**
 * The ready-made builds: one entry per page under /builds.
 *
 * Each tier names its parts by rule, not by listing. Processor and graphics card
 * come from a ranked list, best first: the picker takes the best one in stock
 * that keeps the build under budget. Everything else is the cheapest in-stock
 * part that meets the spec and fits.
 *
 * The rankings follow the leading international build guides at each price
 * point (PCPartPicker's Entry/Modest/Great/Excellent builds, Tom's Hardware,
 * Tech Guided), as of 2026-12, limited to models Sri Lankan shops stock. Review
 * them monthly; a model nobody stocks is simply skipped.
 */

export type Family = 'gaming' | 'office'

/** A processor and whether it comes with a cooler in the box. */
export type CpuPick = { model: string; boxCooler: boolean }

export type Platform = {
  cpus: CpuPick[]
  socket: string
  ramType: 'DDR4' | 'DDR5'
}

export type Tier = {
  slug: string
  family: Family
  /** Rupees. The total must stay under it. */
  budget: number
  /** Short form for cards and links, e.g. "Rs 400k". */
  short: string
  /** What it suits, e.g. "1080p" or "Office, school". */
  use: string
  amd: Platform
  /** The same build on Intel, shown as a section of the same page. */
  intel: Platform
  /** Best first. Empty for office builds: they use the processor's graphics. */
  gpus: string[]
  ramGb: number
  /** Drive sizes to try, largest first. The picker drops to a smaller one before a weaker processor. */
  storageGb: number[]
  minPsuWatts: number
  boardSizes: ('ATX' | 'mATX' | 'ITX')[]
}

const c = (model: string, boxCooler: boolean): CpuPick => ({ model, boxCooler })

export const TIERS: Tier[] = [
  {
    slug: 'gaming-pc-under-300000',
    family: 'gaming',
    budget: 300_000,
    short: 'Rs 300k',
    use: '1080p',
    amd: { cpus: [c('Ryzen 5 5600', true), c('Ryzen 5 5500', true)], socket: 'AM4', ramType: 'DDR4' },
    intel: {
      cpus: [c('Core i3-12100F', true), c('Core i3-14100', true), c('Core i3-12100', true)],
      socket: 'LGA1700',
      ramType: 'DDR4',
    },
    gpus: ['RX 9050 8GB', 'RTX 5050 8GB', 'RX 7600 8GB', 'RTX 3050 8GB'],
    ramGb: 16,
    storageGb: [1000, 500],
    minPsuWatts: 550,
    boardSizes: ['mATX', 'ATX'],
  },
  {
    slug: 'gaming-pc-under-400000',
    family: 'gaming',
    budget: 400_000,
    short: 'Rs 400k',
    use: '1080p high',
    amd: {
      cpus: [c('Ryzen 5 7600X', false), c('Ryzen 5 7600', true), c('Ryzen 5 8400F', true)],
      socket: 'AM5',
      ramType: 'DDR5',
    },
    intel: { cpus: [c('Core i5-14400F', true), c('Core i5-12400F', true)], socket: 'LGA1700', ramType: 'DDR5' },
    gpus: ['RX 9060 XT 8GB', 'RTX 5060 8GB', 'RTX 5050 8GB', 'RX 9050 8GB'],
    ramGb: 16,
    storageGb: [1000, 500],
    minPsuWatts: 650,
    boardSizes: ['mATX', 'ATX'],
  },
  {
    slug: 'gaming-pc-under-500000',
    family: 'gaming',
    budget: 500_000,
    short: 'Rs 500k',
    use: '1440p',
    amd: {
      cpus: [c('Ryzen 5 9600X', false), c('Ryzen 5 7600X', false), c('Ryzen 5 7600', true)],
      socket: 'AM5',
      ramType: 'DDR5',
    },
    intel: { cpus: [c('Core i5-14600K', false), c('Core i5-14400F', true)], socket: 'LGA1700', ramType: 'DDR5' },
    gpus: ['RX 9060 XT 16GB', 'RTX 5060 Ti 16GB', 'RX 9060 XT 8GB', 'RTX 5060 8GB'],
    ramGb: 16,
    storageGb: [1000, 500],
    minPsuWatts: 650,
    boardSizes: ['mATX', 'ATX'],
  },
  {
    slug: 'gaming-pc-under-850000',
    family: 'gaming',
    budget: 850_000,
    short: 'Rs 850k',
    use: '1440p high',
    amd: {
      cpus: [c('Ryzen 7 7800X3D', false), c('Ryzen 5 7500X3D', false), c('Ryzen 5 9600X', false)],
      socket: 'AM5',
      ramType: 'DDR5',
    },
    intel: { cpus: [c('Core Ultra 5 250K', false), c('Core i5-14600K', false)], socket: 'LGA1851', ramType: 'DDR5' },
    gpus: ['RX 9070 XT 16GB', 'RTX 5070 12GB', 'RX 9070 16GB', 'RX 9060 XT 16GB'],
    ramGb: 32,
    storageGb: [1000],
    minPsuWatts: 850,
    boardSizes: ['ATX', 'mATX'],
  },
  {
    slug: 'gaming-pc-under-1400000',
    family: 'gaming',
    budget: 1_400_000,
    short: 'Rs 1.4M',
    use: '4K',
    amd: { cpus: [c('Ryzen 7 9800X3D', false), c('Ryzen 7 7800X3D', false)], socket: 'AM5', ramType: 'DDR5' },
    intel: { cpus: [c('Core Ultra 7 265K', false), c('Core Ultra 5 250K', false)], socket: 'LGA1851', ramType: 'DDR5' },
    gpus: ['RTX 5080 16GB', 'RTX 5070 Ti 16GB', 'RX 9070 XT 16GB'],
    ramGb: 32,
    storageGb: [2000, 1000],
    minPsuWatts: 850,
    boardSizes: ['ATX'],
  },
  {
    slug: 'office-pc-under-150000',
    family: 'office',
    budget: 150_000,
    short: 'Rs 150k',
    use: 'Office, school',
    amd: {
      cpus: [c('Ryzen 5 5600GT', true), c('Ryzen 5 5500GT', true), c('Ryzen 5 3400G', true)],
      socket: 'AM4',
      ramType: 'DDR4',
    },
    intel: { cpus: [c('Core i3-14100', true), c('Core i3-12100', true)], socket: 'LGA1700', ramType: 'DDR4' },
    gpus: [],
    ramGb: 16,
    storageGb: [1000, 500],
    minPsuWatts: 400,
    boardSizes: ['mATX', 'ATX'],
  },
  {
    slug: 'office-pc-under-225000',
    family: 'office',
    budget: 225_000,
    short: 'Rs 225k',
    use: 'Home, light editing',
    amd: { cpus: [c('Ryzen 5 8600G', true), c('Ryzen 5 8500G', true)], socket: 'AM5', ramType: 'DDR5' },
    intel: { cpus: [c('Core i5-14400', true), c('Core i5-12400', true)], socket: 'LGA1700', ramType: 'DDR5' },
    gpus: [],
    ramGb: 16,
    storageGb: [1000, 500],
    minPsuWatts: 400,
    boardSizes: ['mATX', 'ATX'],
  },
  {
    slug: 'office-pc-under-350000',
    family: 'office',
    budget: 350_000,
    short: 'Rs 350k',
    use: 'Heavy multitasking',
    amd: { cpus: [c('Ryzen 7 8700G', false), c('Ryzen 5 8600G', true)], socket: 'AM5', ramType: 'DDR5' },
    intel: { cpus: [c('Core i5-14400', true), c('Core i5-12400', true)], socket: 'LGA1700', ramType: 'DDR5' },
    gpus: [],
    ramGb: 32,
    storageGb: [1000],
    minPsuWatts: 450,
    boardSizes: ['mATX', 'ATX'],
  },
]

export const tierBySlug = (slug: string) => TIERS.find((t) => t.slug === slug) ?? null

/** "Gaming PC under Rs 400,000". */
export const tierTitle = (t: Tier) =>
  `${t.family === 'gaming' ? 'Gaming' : 'Office'} PC under Rs ${t.budget.toLocaleString('en-LK')}`
