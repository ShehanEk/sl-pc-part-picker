import type { Tier } from './tiers'

/**
 * "Help me choose a PC": maps a use and a budget to tonight's ready-made builds.
 *
 * Pure and small enough to run in the browser: the page hands it a short
 * summary of each build, so a quiz answer never queries anything.
 */

export type Use = 'gaming' | 'everyday' | 'work'
export type Work = 'coding' | 'video' | 'office'

/** What the quiz needs from one built tier. */
export type Choice = {
  slug: string
  family: Tier['family']
  title: string
  /** e.g. "Ryzen 5 7500X3D · RTX 5070 12GB · 32GB DDR5 · 1TB" */
  parts: string
  total: number
  ramGb: number
  /** The tier's "good for", e.g. "1440p". */
  use: string
}

export type Answers = { use: Use; work: Work | null; budget: number }

export type Match = { choice: Choice; why: string }

export type Matches = {
  best: Match
  /** The best match is the cheapest candidate and is still over the budget. */
  bestOverBudget: boolean
  less: Match | null
  /** The next build up; over the budget by definition. */
  more: Match | null
}

/** The tiers each answer draws from (decided 2026-12-10). */
const CANDIDATES: Record<Exclude<Use, 'work'> | Work, string[]> = {
  gaming: [
    'gaming-pc-under-300000',
    'gaming-pc-under-400000',
    'gaming-pc-under-500000',
    'gaming-pc-under-850000',
    'gaming-pc-under-1400000',
  ],
  everyday: ['office-pc-under-150000', 'office-pc-under-225000'],
  office: ['office-pc-under-150000', 'office-pc-under-225000'],
  coding: ['office-pc-under-225000', 'office-pc-under-350000'],
  video: ['office-pc-under-350000', 'gaming-pc-under-850000', 'gaming-pc-under-1400000'],
}

/** Budget presets; tapping one fills in its upper end. */
export const BUDGET_PRESETS = [
  { label: 'Under Rs 200k', min: 0, max: 200_000 },
  { label: 'Rs 200k – 400k', min: 200_001, max: 400_000 },
  { label: 'Rs 400k – 600k', min: 400_001, max: 600_000 },
  { label: 'Rs 600k – 1M', min: 600_001, max: 1_000_000 },
  { label: 'Rs 1M+', min: 1_000_001, max: 1_500_000 },
] as const

/** The key into CANDIDATES for a set of answers, or null if Work has no sub-answer yet. */
export function needKey(a: { use: Use; work: Work | null }): keyof typeof CANDIDATES | null {
  if (a.use !== 'work') return a.use
  return a.work
}

/** A plain-words line on why this build suits the use. */
export function why(key: keyof typeof CANDIDATES, c: Choice): string {
  const gpu = c.family === 'gaming'
  switch (key) {
    case 'gaming':
      return `Plays new games at ${c.use}, with ${c.ramGb}GB of memory.`
    case 'everyday':
      return `The processor’s built-in graphics handle browsing, video and calls; ${c.ramGb}GB of memory keeps many tabs open.`
    case 'office':
      return `Documents, spreadsheets and email with room to spare; ${c.ramGb}GB of memory keeps many windows open.`
    case 'coding':
      return `${c.ramGb}GB of memory runs an editor, builds, containers and a browser at the same time.`
    case 'video':
      return gpu
        ? `${c.ramGb}GB of memory keeps long timelines smooth, and the graphics card speeds up effects and exports.`
        : 'Fine for 1080p editing; exports are slower without a graphics card.'
  }
}

/**
 * Best match: the strongest candidate whose total fits the budget, or the
 * cheapest one when none fits. Spend less and stretch are its neighbours.
 * Returns null when the answers are incomplete or no candidate is built tonight.
 */
export function matchBuilds(answers: Answers, choices: Choice[]): Matches | null {
  const key = needKey(answers)
  if (!key || !(answers.budget > 0)) return null
  const pool = CANDIDATES[key]
    .map((slug) => choices.find((c) => c.slug === slug))
    .filter((c): c is Choice => c !== undefined)
    .sort((a, b) => a.total - b.total)
  if (pool.length === 0) return null

  let i = -1
  for (let j = 0; j < pool.length; j++) if (pool[j].total <= answers.budget) i = j
  const bestOverBudget = i === -1
  if (bestOverBudget) i = 0

  const m = (c: Choice | undefined): Match | null => (c ? { choice: c, why: why(key, c) } : null)
  return {
    best: m(pool[i])!,
    bestOverBudget,
    less: m(pool[i - 1]),
    more: m(pool[i + 1]),
  }
}

/** Parses "900,000", "Rs 900000" or "900k" to rupees; 0 when unreadable. */
export function parseBudget(text: string): number {
  const t = text.toLowerCase().replace(/rs\.?|,|\s/g, '')
  const m = t.match(/^(\d+(?:\.\d+)?)(k|m)?$/)
  if (!m) return 0
  const n = parseFloat(m[1]) * (m[2] === 'k' ? 1_000 : m[2] === 'm' ? 1_000_000 : 1)
  return Math.round(n)
}
