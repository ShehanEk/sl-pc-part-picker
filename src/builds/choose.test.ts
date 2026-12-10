import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { matchBuilds, parseBudget, type Choice } from './choose'

/** Tonight's totals from the 2026-12-08 production refresh. */
const choice = (slug: string, total: number, family: Choice['family'] = slug.startsWith('gaming') ? 'gaming' : 'office'): Choice => ({
  slug,
  family,
  title: slug,
  parts: '',
  total,
  ramGb: 32,
  use: '1440p',
})

const CHOICES = [
  choice('gaming-pc-under-300000', 308_000),
  choice('gaming-pc-under-400000', 393_350),
  choice('gaming-pc-under-500000', 499_000),
  choice('gaming-pc-under-850000', 827_500),
  choice('gaming-pc-under-1400000', 1_247_500),
  choice('office-pc-under-150000', 155_500),
  choice('office-pc-under-225000', 216_500),
  choice('office-pc-under-350000', 336_000),
]

describe('matchBuilds', () => {
  it('video editing at Rs 900,000: gaming 850k, with office 350k and gaming 1.4M either side', () => {
    const m = matchBuilds({ use: 'work', work: 'video', budget: 900_000 }, CHOICES)!
    assert.equal(m.best.choice.slug, 'gaming-pc-under-850000')
    assert.equal(m.bestOverBudget, false)
    assert.equal(m.less?.choice.slug, 'office-pc-under-350000')
    assert.equal(m.more?.choice.slug, 'gaming-pc-under-1400000')
  })

  it('takes the strongest build that fits, on the total not the tier name', () => {
    // Gaming 300k costs Rs 308,000 tonight, so Rs 300,000 does not reach it.
    const m = matchBuilds({ use: 'gaming', work: null, budget: 400_000 }, CHOICES)!
    assert.equal(m.best.choice.slug, 'gaming-pc-under-400000')
    assert.equal(m.less?.choice.slug, 'gaming-pc-under-300000')
    assert.equal(m.more?.choice.slug, 'gaming-pc-under-500000')
  })

  it('falls back to the cheapest build, flagged, when nothing fits', () => {
    const m = matchBuilds({ use: 'gaming', work: null, budget: 200_000 }, CHOICES)!
    assert.equal(m.best.choice.slug, 'gaming-pc-under-300000')
    assert.equal(m.bestOverBudget, true)
    assert.equal(m.less, null)
    assert.equal(m.more?.choice.slug, 'gaming-pc-under-400000')
  })

  it('has no stretch above the top build', () => {
    const m = matchBuilds({ use: 'gaming', work: null, budget: 1_500_000 }, CHOICES)!
    assert.equal(m.best.choice.slug, 'gaming-pc-under-1400000')
    assert.equal(m.more, null)
  })

  it('everyday and office work use the office builds; coding starts one up', () => {
    assert.equal(matchBuilds({ use: 'everyday', work: null, budget: 1_000_000 }, CHOICES)!.best.choice.slug, 'office-pc-under-225000')
    assert.equal(matchBuilds({ use: 'work', work: 'office', budget: 200_000 }, CHOICES)!.best.choice.slug, 'office-pc-under-150000')
    assert.equal(matchBuilds({ use: 'work', work: 'coding', budget: 1_000_000 }, CHOICES)!.best.choice.slug, 'office-pc-under-350000')
  })

  it('skips builds missing tonight and needs a complete answer', () => {
    const without850 = CHOICES.filter((c) => c.slug !== 'gaming-pc-under-850000')
    assert.equal(matchBuilds({ use: 'work', work: 'video', budget: 900_000 }, without850)!.best.choice.slug, 'office-pc-under-350000')
    assert.equal(matchBuilds({ use: 'work', work: null, budget: 900_000 }, CHOICES), null)
    assert.equal(matchBuilds({ use: 'gaming', work: null, budget: 0 }, CHOICES), null)
    assert.equal(matchBuilds({ use: 'gaming', work: null, budget: 500_000 }, []), null)
  })

  it('explains office builds for video editing differently from gaming ones', () => {
    const m = matchBuilds({ use: 'work', work: 'video', budget: 400_000 }, CHOICES)!
    assert.match(m.best.why, /slower without a graphics card/)
    assert.match(m.more!.why, /graphics card speeds up/)
  })
})

describe('parseBudget', () => {
  it('reads the ways people type an amount', () => {
    assert.equal(parseBudget('900,000'), 900_000)
    assert.equal(parseBudget('Rs 450000'), 450_000)
    assert.equal(parseBudget('450k'), 450_000)
    assert.equal(parseBudget('1.2M'), 1_200_000)
    assert.equal(parseBudget('abc'), 0)
    assert.equal(parseBudget(''), 0)
  })
})
