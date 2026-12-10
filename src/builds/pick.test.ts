import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import type { SeoPart } from '../queries/seo'
import { buildTier, driveGb, type Stock } from './pick'
import type { Tier } from './tiers'

/**
 * The picker decides what a page recommends, so the rules that matter are
 * tested directly: stay under budget, keep the card before the drive before the
 * processor, and only count what is in stock.
 */

let id = 0
const part = (category: string, model: string, price: number, spec: Partial<SeoPart> = {}, shop = 'a.lk'): SeoPart =>
  ({
    partId: `p${++id}`,
    category,
    brand: 'Brand',
    model,
    updatedOn: '2026-12-10',
    offers: [{ shop, priceLkr: price, url: `https://${shop}/${id}`, inStock: true, seenOn: '2026-12-10', stale: false }],
    ...spec,
  }) as unknown as SeoPart

const tier = (over: Partial<Tier> = {}): Tier => ({
  slug: 't',
  family: 'gaming',
  budget: 400_000,
  short: 'Rs 400k',
  use: '1080p',
  amd: { cpus: [{ model: 'CPU-A', boxCooler: false }, { model: 'CPU-B', boxCooler: true }], socket: 'AM5', ramType: 'DDR5' },
  intel: { cpus: [{ model: 'CPU-I', boxCooler: true }], socket: 'LGA1700', ramType: 'DDR5' },
  gpus: ['GPU-BIG', 'GPU-MID'],
  ramGb: 16,
  storageGb: [1000, 500],
  minPsuWatts: 550,
  boardSizes: ['mATX', 'ATX'],
  ...over,
})

const stock = (over: Partial<Stock> = {}): Stock => ({
  cpu: [
    part('cpu', 'CPU-A', 60_000, { socket: 'AM5', ramType: 'DDR5', tdpWatts: 105 }),
    part('cpu', 'CPU-B', 55_000, { socket: 'AM5', ramType: 'DDR5', tdpWatts: 65 }),
    part('cpu', 'CPU-I', 50_000, { socket: 'LGA1700', ramType: 'DDR5', tdpWatts: 65 }),
  ],
  gpu: [
    part('gpu', 'GPU-BIG', 250_000, { tdpWatts: 200 }),
    part('gpu', 'GPU-MID', 160_000, { tdpWatts: 150 }),
  ],
  motherboard: [
    part('motherboard', 'B650M', 35_000, { socket: 'AM5', ramType: 'DDR5', formFactor: 'mATX', ramSlots: 2, maxRamGb: 96 }),
    part('motherboard', 'H610M', 30_000, { socket: 'LGA1700', ramType: 'DDR5', formFactor: 'mATX', ramSlots: 2, maxRamGb: 64 }),
  ],
  ram: [part('ram', '16GB DDR5', 70_000, { ramType: 'DDR5', capacityGb: 16, modules: 1 })],
  storage: [
    part('storage', 'Drive 1TB', 40_000, { storageInterface: 'm2-nvme' }),
    part('storage', 'Drive 512GB', 20_000, { storageInterface: 'm2-nvme' }),
    part('storage', 'Drive 500GB', 18_000, { storageInterface: 'm2-nvme' }),
  ],
  psu: [part('psu', '650W', 15_000, { ratedWatts: 650 }), part('psu', '450W', 9_000, { ratedWatts: 450 })],
  case: [part('case', 'Case', 12_000, { formFactor: 'ATX' })],
  cooling: [part('cooling', 'Air', 5_000, { coolingType: 'air', coolerSockets: ['AM5', 'AM4'] })],
  ...over,
})

const slots = (b: ReturnType<typeof buildTier>) => Object.fromEntries(b!.build.lines.map((l) => [l.slot, l.name]))

describe('buildTier', () => {
  it('keeps the best card and fills the rest with the cheapest parts that fit', () => {
    const b = buildTier(tier({ budget: 500_000 }), stock(), {}, ['a.lk'])!
    assert.equal(slots(b).gpu, 'Brand GPU-BIG')
    assert.equal(slots(b).cpu, 'Brand CPU-A')
    assert.equal(slots(b).cooling, 'Brand Air', 'CPU-A has no box cooler')
    assert.equal(slots(b).psu, 'Brand 650W', 'the 450W supply is under the tier minimum')
    assert.equal(b.overBudget, false)
    assert.ok(b.build.total <= 500_000)
  })

  it('drops the drive size before the processor, and the processor before the card', () => {
    // GPU-BIG + CPU-A + 1TB = 487,000. With 500GB instead = 465,000.
    const b = buildTier(tier({ budget: 470_000 }), stock(), {}, ['a.lk'])!
    assert.equal(slots(b).gpu, 'Brand GPU-BIG')
    assert.equal(slots(b).storage, 'Brand Drive 500GB')
    assert.equal(slots(b).cpu, 'Brand CPU-A')

    // Still too much: the cheaper box-cooler CPU next (no separate cooler).
    const c = buildTier(tier({ budget: 456_000 }), stock(), {}, ['a.lk'])!
    assert.equal(slots(c).gpu, 'Brand GPU-BIG')
    assert.equal(slots(c).cpu, 'Brand CPU-B')
    assert.equal(slots(c).cooling, undefined)
    assert.equal(c.build.boxCooler, true)
  })

  it('steps the card down only when nothing else fits', () => {
    const b = buildTier(tier({ budget: 400_000 }), stock(), {}, ['a.lk'])!
    assert.equal(slots(b).gpu, 'Brand GPU-MID')
    assert.ok(b.build.total <= 400_000)
  })

  it('shows the cheapest build, flagged, when nothing fits the budget', () => {
    const b = buildTier(tier({ budget: 100_000 }), stock(), {}, ['a.lk'])!
    assert.equal(b.overBudget, true)
    assert.equal(slots(b).gpu, 'Brand GPU-MID')
  })

  it('builds an office PC without a graphics card', () => {
    const b = buildTier(tier({ family: 'office', gpus: [], budget: 300_000 }), stock(), {}, ['a.lk'])!
    assert.equal(slots(b).gpu, undefined)
    assert.ok(b.swaps.every((s) => s.slot !== 'gpu'))
  })

  it('ignores parts that are out of stock', () => {
    const s = stock()
    s.gpu[0].offers[0].inStock = false
    const b = buildTier(tier({ budget: 900_000 }), s, {}, ['a.lk'])!
    assert.equal(slots(b).gpu, 'Brand GPU-MID')
  })

  it('totals a one-shop build only for shops that stock every slot', () => {
    const s = stock()
    s.case.push(part('case', 'Case', 13_000, { formFactor: 'ATX' }, 'b.lk'))
    const b = buildTier(tier({ budget: 900_000 }), s, {}, ['a.lk', 'b.lk'])!
    assert.deepEqual(b.oneShop.map((x) => x.shop), ['a.lk'])
    assert.deepEqual(b.partialShops, ['b.lk'])
  })

  it('lists only the Intel parts that differ', () => {
    const b = buildTier(tier({ budget: 900_000 }), stock(), {}, ['a.lk'])!
    const changed = b.intel!.lines.map((l) => l.slot).sort()
    assert.deepEqual(changed, ['cpu', 'motherboard'])
  })

  it('sums the trend only on days every part was priced', () => {
    const s = stock()
    const b0 = buildTier(tier({ budget: 900_000 }), s, {}, ['a.lk'])!
    const ids = b0.build.lines.map((l) => l.partId)
    const index = Object.fromEntries(
      ids.map((pid, i) => [
        pid,
        [
          { day: '2026-12-08', lowestLkr: 1 },
          ...(i === 0 ? [] : [{ day: '2026-12-09', lowestLkr: 1 }]),
        ],
      ]),
    )
    const b = buildTier(tier({ budget: 900_000 }), s, index, ['a.lk'])!
    assert.deepEqual(b.trend, [{ day: '2026-12-08', lowestLkr: ids.length }])
  })
})

describe('driveGb', () => {
  it('reads the capacity from the title', () => {
    assert.equal(driveGb('Adata Legend 1TB'), 1000)
    assert.equal(driveGb('Samsung 990 EVO 2 TB'), 2000)
    assert.equal(driveGb('Kingston NV3 500GB'), 500)
    assert.equal(driveGb('Mystery drive'), null)
  })
})
