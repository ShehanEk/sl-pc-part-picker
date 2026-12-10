'use client'

import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useState } from 'react'

import { OpenInBuilder } from '@/app/components/OpenInBuilder'
import { BUDGET_PRESETS, matchBuilds, needKey, parseBudget, type Match, type Use, type Work } from '@/builds/choose'
import { rupees } from '@/lib/site'

import type { QuizBuild } from './page'

const USES: { value: Use; label: string; hint: string }[] = [
  { value: 'gaming', label: 'Gaming', hint: 'New games at 1080p to 4K' },
  { value: 'everyday', label: 'Everyday', hint: 'Browsing, school, video, calls' },
  { value: 'work', label: 'Work', hint: 'Coding, video editing or office' },
]

const WORKS: { value: Work; label: string; hint: string }[] = [
  { value: 'coding', label: 'Coding', hint: 'IDEs, builds, containers, many tabs' },
  { value: 'video', label: 'Video editing', hint: 'Premiere Pro, DaVinci Resolve' },
  { value: 'office', label: 'Office work', hint: 'Documents, spreadsheets, email' },
]

const FOR_LABEL = { gaming: 'gaming', everyday: 'everyday use', coding: 'coding', video: 'video editing', office: 'office work' } as const

const isUse = (v: string | null): v is Use => USES.some((u) => u.value === v)
const isWork = (v: string | null): v is Work => WORKS.some((w) => w.value === v)
const withCommas = (n: number) => n.toLocaleString('en-LK')

/** Big tap target for questions 1 and 2. */
function Card({ on, label, hint, onClick }: { on: boolean; label: string; hint: string; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`flex min-h-[76px] flex-col items-start gap-1 rounded-[14px] border-2 px-4 py-3.5 text-left transition ${
        on ? 'border-[var(--accent)] bg-[rgb(120_160_255/10%)]' : 'border-[rgb(30_50_100/12%)] bg-white hover:border-[var(--accent-soft-border)]'
      }`}
    >
      <span className="text-[15.5px] font-semibold text-ink">{label}</span>
      <span className="text-[12.5px] text-ink-3">{hint}</span>
    </button>
  )
}

function Legend({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <legend className="mb-2.5 p-0 text-[15px] font-semibold">
      <span className="mono mr-2 text-ink-3">{n}</span>
      {children}
    </legend>
  )
}

export function ChooseQuiz({ builds }: { builds: QuizBuild[] }) {
  const params = useSearchParams()
  const [use, setUse] = useState<Use | null>(() => {
    const v = params.get('use')
    return isUse(v) ? v : null
  })
  const [work, setWork] = useState<Work | null>(() => {
    const v = params.get('work')
    return isWork(v) ? v : null
  })
  const [budgetText, setBudgetText] = useState(() => {
    const n = parseBudget(params.get('budget') ?? '')
    return n > 0 ? withCommas(n) : ''
  })
  const [copied, setCopied] = useState(false)

  const budget = parseBudget(budgetText)

  // Keep the answers in the link, so it can be shared or bookmarked.
  const save = (next: { use: Use | null; work: Work | null; budget: number }) => {
    const q = new URLSearchParams()
    if (next.use) q.set('use', next.use)
    if (next.use === 'work' && next.work) q.set('work', next.work)
    if (next.budget > 0) q.set('budget', String(next.budget))
    const s = q.toString()
    window.history.replaceState(null, '', s ? `?${s}` : window.location.pathname)
    setCopied(false)
  }

  const pickUse = (v: Use) => {
    setUse(v)
    save({ use: v, work, budget })
  }
  const pickWork = (v: Work) => {
    setWork(v)
    save({ use, work: v, budget })
  }
  const pickBudget = (n: number) => {
    setBudgetText(withCommas(n))
    save({ use, work, budget: n })
  }

  const key = use ? needKey({ use, work }) : null
  const matches = use && key ? matchBuilds({ use, work, budget }, builds) : null
  const missing = !use ? 'what you’ll use it for' : !key ? 'the kind of work' : !(budget > 0) ? 'your budget' : null

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setCopied(true)
    } catch {
      // Clipboard blocked: the address bar already holds the same link.
    }
  }

  return (
    <>
      <form
        onSubmit={(e) => e.preventDefault()}
        className="flex flex-col gap-[22px] rounded-[20px] border border-[rgb(30_50_100/9%)] bg-white/90 p-5 shadow-[0_8px_24px_-14px_rgb(35_55_110/22%)] sm:p-6"
      >
        <fieldset className="m-0 flex flex-col gap-2.5 border-0 p-0">
          <Legend n={1}>What will you use it for?</Legend>
          <div className="grid gap-2.5 sm:grid-cols-3">
            {USES.map((u) => (
              <Card key={u.value} on={use === u.value} label={u.label} hint={u.hint} onClick={() => pickUse(u.value)} />
            ))}
          </div>
        </fieldset>

        {use === 'work' && (
          <fieldset className="m-0 flex flex-col gap-2.5 border-0 p-0">
            <Legend n={2}>What kind of work?</Legend>
            <div className="grid gap-2.5 sm:grid-cols-3">
              {WORKS.map((w) => (
                <Card key={w.value} on={work === w.value} label={w.label} hint={w.hint} onClick={() => pickWork(w.value)} />
              ))}
            </div>
          </fieldset>
        )}

        <fieldset className="m-0 flex flex-col gap-2.5 border-0 p-0">
          <Legend n={use === 'work' ? 3 : 2}>What’s your budget?</Legend>
          <div className="flex flex-wrap gap-2">
            {BUDGET_PRESETS.map((p) => {
              const on = budget >= p.min && (budget <= p.max || p.min > 1_000_000)
              return (
                <button
                  key={p.label}
                  type="button"
                  aria-pressed={on}
                  onClick={() => pickBudget(p.max)}
                  className={`mono min-h-11 rounded-full border-2 px-4 text-[13.5px] font-medium transition ${
                    on
                      ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
                      : 'border-[rgb(30_50_100/14%)] bg-white text-ink-2 hover:border-[var(--accent-soft-border)]'
                  }`}
                >
                  {p.label}
                </button>
              )
            })}
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-2.5">
            <label htmlFor="budget-amount" className="text-[13.5px] text-ink-2">Or type your exact budget</label>
            <span className="inline-flex min-h-11 items-center gap-2 rounded-[12px] border border-[rgb(30_50_100/16%)] bg-white px-3.5 focus-within:border-[var(--accent)]">
              <span aria-hidden className="mono text-[14px] text-ink-3">Rs</span>
              <input
                id="budget-amount"
                inputMode="numeric"
                autoComplete="off"
                placeholder="500,000"
                value={budgetText}
                onChange={(e) => {
                  setBudgetText(e.target.value)
                  save({ use, work, budget: parseBudget(e.target.value) })
                }}
                onBlur={() => budget > 0 && setBudgetText(withCommas(budget))}
                className="mono w-[120px] border-0 bg-transparent text-[15px] text-ink outline-none"
              />
            </span>
            <span className="text-[12.5px] text-ink-3">Tapping a range fills this in; edit it to match your budget.</span>
          </div>
        </fieldset>
      </form>

      <section aria-labelledby="results-title" aria-live="polite" className="flex flex-col gap-3.5 pt-7">
        {missing || !matches || !key ? (
          <p className="m-0 text-[15px] text-ink-2">
            {missing ? `Pick ${missing} to see your matches.` : 'No ready-made build is in stock tonight. Try again tomorrow.'}
          </p>
        ) : (
          <>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 id="results-title" className="m-0 text-[22px] font-semibold tracking-[-0.02em]">
                Your matches for {FOR_LABEL[key]}, up to {rupees(budget)}
              </h2>
              <button type="button" onClick={copyLink} className="min-h-11 text-[13.5px] font-semibold text-accent hover:underline">
                {copied ? 'Link copied' : 'Copy link to share'}
              </button>
            </div>

            <Best match={matches.best} overBudget={matches.bestOverBudget} budget={budget} builds={builds} useLabel={FOR_LABEL[key]} />

            {(matches.less || matches.more) && (
              <div className="grid gap-3 sm:grid-cols-[repeat(auto-fill,minmax(300px,1fr))]">
                {matches.less && <Alt kind="Spend less" match={matches.less} best={matches.best} budget={budget} />}
                {matches.more && <Alt kind="Stretch" match={matches.more} best={matches.best} budget={budget} />}
              </div>
            )}

            <p className="m-0 text-[12.5px] leading-[1.5] text-ink-3">
              Builds are re-picked every night from what is in stock. Prices change; confirm with the shop before you buy.
            </p>
          </>
        )}
      </section>
    </>
  )
}

function Best({ match, overBudget, budget, builds, useLabel }: { match: Match; overBudget: boolean; budget: number; builds: QuizBuild[]; useLabel: string }) {
  const c = match.choice
  const builder = builds.find((b) => b.slug === c.slug)?.builder ?? []
  return (
    <article className="flex flex-col gap-3.5 rounded-[20px] border-2 border-[var(--accent)] bg-white/95 p-5 shadow-[0_14px_34px_-18px_rgb(35_55_110/35%)] sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1.5">
          <span className="self-start rounded-full bg-[var(--accent)] px-2.5 py-1 text-[11.5px] font-semibold tracking-[0.04em] text-white">
            BEST MATCH
          </span>
          <h3 className="m-0 text-[20px] font-semibold tracking-[-0.015em]">{c.title}</h3>
          <span className="text-[14px] text-ink-2">{c.parts}</span>
        </div>
        <div className="flex flex-col items-end gap-0.5">
          <span className="eyebrow text-[11px]">Tonight</span>
          <span className="mono text-[30px] font-medium tracking-[-0.03em] text-accent">{rupees(c.total)}</span>
          {overBudget && (
            <span className="mono text-[13px] text-[oklch(0.5_0.15_45)]">+ {rupees(c.total - budget)} over your budget</span>
          )}
        </div>
      </div>
      {overBudget && (
        <p className="m-0 text-[14px] leading-[1.5] text-ink-2">
          No build fits {rupees(budget)} tonight. This is the cheapest complete build for {useLabel}.
        </p>
      )}
      <p className="m-0 text-[14.5px] leading-[1.55] text-ink-2">
        <strong className="font-semibold text-ink">Why for {useLabel}:</strong> {match.why}
      </p>
      <div className="flex flex-wrap gap-2.5">
        <Link
          href={`/builds/${c.slug}`}
          className="inline-flex min-h-[46px] items-center rounded-[12px] bg-[var(--accent)] px-[18px] text-[14.5px] font-semibold text-white transition hover:bg-[var(--accent-strong)]"
        >
          See the parts and shops
        </Link>
        <OpenInBuilder
          parts={builder}
          className="inline-flex min-h-[46px] items-center rounded-[12px] border border-[rgb(90_130_230/35%)] bg-white px-[18px] text-[14.5px] font-semibold text-[var(--accent-strong)] transition hover:border-[var(--accent)]"
        >
          Open in the PC builder
        </OpenInBuilder>
      </div>
    </article>
  )
}

function Alt({ kind, match, best, budget }: { kind: string; match: Match; best: Match; budget: number }) {
  const c = match.choice
  const delta = c.total - best.choice.total
  const over = c.total > budget
  return (
    <Link
      href={`/builds/${c.slug}`}
      className="glass flex flex-col gap-2 p-[18px] text-ink transition hover:-translate-y-0.5"
    >
      <span className="eyebrow text-[11px]">{kind}</span>
      <span className="text-[16px] font-semibold">{c.title}</span>
      <span className="text-[13px] text-ink-2">{c.parts}</span>
      <span className="flex items-baseline justify-between gap-2 border-t border-[var(--hairline)] pt-2">
        <span className="mono text-[16px] font-medium text-accent">{rupees(c.total)}</span>
        <span className={`mono text-[13px] ${delta < 0 ? 'text-[oklch(0.48_0.13_152)]' : 'text-[oklch(0.5_0.15_45)]'}`}>
          {delta < 0 ? '−' : '+'} {rupees(Math.abs(delta))}
        </span>
      </span>
      <span className="text-[12.5px] leading-[1.45] text-ink-3">
        {over ? 'Over your budget. ' : ''}
        {match.why}
      </span>
    </Link>
  )
}
