import type { Metadata } from 'next'
import Link from 'next/link'

import { AdSense } from '@/app/components/AdSense'
import { SiteFooter, SiteHeader } from '@/app/components/SiteChrome'
import type { BuiltTier } from '@/builds/pick'
import { TIERS, tierTitle, type Tier } from '@/builds/tiers'
import { SITE_NAME, canonical, rupees } from '@/lib/site'
import { loadBuilds } from '@/queries/seo'

/**
 * /builds: every ready-made build with tonight's total, and a short guide to
 * choosing a budget. Targets "gaming PC price in Sri Lanka".
 */

export const revalidate = 172800

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

/** 2026-12-10 → 10 Dec 2026, as on the build pages. */
const dayLabel = (iso: string) => {
  const d = new Date(`${iso}T00:00:00Z`)
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()].slice(0, 3)} ${d.getUTCFullYear()}`
}

const part = (b: BuiltTier | null, slot: string) =>
  b?.build.lines.find((l) => l.slot === slot)?.name.replace(/^(AMD|Intel|Nvidia|ASUS|MSI|Gigabyte|Sapphire|Zotac|PNY) /i, '') ?? '—'

export async function generateMetadata(): Promise<Metadata> {
  const builds = await loadBuilds()
  const totals = Object.values(builds).filter((b): b is BuiltTier => b !== null).map((b) => b.build.total)
  const from = totals.length ? Math.min(...totals) : null
  const now = new Date()
  const title = `Gaming PC price in Sri Lanka (${MONTHS[now.getUTCMonth()]} ${now.getUTCFullYear()}): ready-made builds${from ? ` from ${rupees(from)}` : ''}`
  const description = `What a complete PC costs in Sri Lanka tonight: ${TIERS.length} ready-made gaming and office builds, every part in stock at local shops and checked to fit together.`
  return {
    title,
    description,
    alternates: { canonical: canonical('/builds') },
    openGraph: { title: `${title} | ${SITE_NAME}`, description, url: canonical('/builds'), type: 'website' },
  }
}

export default async function BuildsHub() {
  const builds = await loadBuilds()
  const gaming = TIERS.filter((t) => t.family === 'gaming')
  const office = TIERS.filter((t) => t.family === 'office')
  const updated = Object.values(builds).map((b) => b?.updatedOn).filter(Boolean).sort().at(-1)

  // Figures for the guide, from tonight's Rs 400,000 build when it exists.
  const ref = builds['gaming-pc-under-400000']
  const share = (slot: string) => {
    const l = ref?.build.lines.find((x) => x.slot === slot)
    return l && ref ? Math.round((l.priceLkr / ref.build.total) * 100) : null
  }
  const gpuShare = share('gpu')
  const ramShare = share('ram')
  const cheapestOffice = builds['office-pc-under-150000']?.build.total ?? null

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: canonical('/') },
          { '@type': 'ListItem', position: 2, name: 'PC builds', item: canonical('/builds') },
        ],
      },
      {
        '@type': 'ItemList',
        name: 'Ready-made PC builds in Sri Lanka',
        itemListElement: TIERS.map((t, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name: tierTitle(t),
          url: canonical(`/builds/${t.slug}`),
        })),
      },
    ],
  }

  const total = (t: Tier) => {
    const b = builds[t.slug]
    return b ? rupees(b.build.total) : 'Not tonight'
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />

      <SiteHeader />

      <main className="mx-auto max-w-[1240px] px-5 pb-6 sm:px-8">
        <nav aria-label="Breadcrumb" className="pt-7 text-[13px] text-ink-3">
          <Link href="/" className="text-ink-2 underline-offset-2 hover:underline">Home</Link>
          <span aria-hidden className="mx-2">/</span>
          <span aria-current="page">PC builds</span>
        </nav>

        <div className="flex flex-col gap-3.5 pb-7 pt-3.5">
          <span className="eyebrow text-[11.5px] text-accent">
            {TIERS.length} builds{updated ? ` · Updated ${dayLabel(updated)}` : ''}
          </span>
          <h1 className="m-0 max-w-[22ch] text-[clamp(30px,4vw,48px)] font-semibold leading-[1.04] tracking-[-0.035em] [text-wrap:balance]">
            Gaming PC price in Sri Lanka: ready-made builds
          </h1>
          <p className="m-0 max-w-[70ch] text-[16.5px] leading-[1.55] text-ink-2 [text-wrap:pretty]">
            What a complete PC costs tonight, from an office desktop to a 4K gaming machine. Every build uses
            parts that Sri Lankan shops have in stock, at their cheapest price, checked to fit together. Each
            one is re-picked every night.
          </p>
          <p className="m-0 flex flex-wrap items-center gap-x-3 gap-y-2 text-[14.5px] text-ink-2">
            <Link
              href="/builds/choose"
              className="inline-flex min-h-11 items-center rounded-[12px] bg-[var(--accent)] px-4 text-[14px] font-semibold text-white transition hover:bg-[var(--accent-strong)]"
            >
              Help me choose a PC
            </Link>
            Not sure which one? Answer two or three quick questions.
          </p>
        </div>

        <section aria-labelledby="gaming" className="mb-7 flex flex-col gap-3.5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="gaming" className="text-[22px] font-semibold tracking-[-0.02em]">Gaming PC builds</h2>
            <span className="text-[13px] text-ink-3">Totals are the cheapest mix across shops, tonight</span>
          </div>
          <div className="glass overflow-hidden">
            <div className="price-table-wrap">
              <table className="price-table text-[14px]">
                <thead>
                  <tr className="eyebrow text-left text-[11px]">
                    <th scope="col">Budget</th>
                    <th scope="col">Processor</th>
                    <th scope="col">Graphics card</th>
                    <th scope="col">Memory</th>
                    <th scope="col">Good for</th>
                    <th scope="col" className="text-right">Tonight</th>
                    <th scope="col"><span className="sr-only">Open</span></th>
                  </tr>
                </thead>
                <tbody>
                  {gaming.map((t) => {
                    const b = builds[t.slug]
                    return (
                      <tr key={t.slug}>
                        <th scope="row" className="whitespace-nowrap text-left text-[15.5px] font-semibold">{t.short}</th>
                        <td data-label="Processor">{part(b, 'cpu')}</td>
                        <td data-label="Graphics card">{part(b, 'gpu')}</td>
                        <td data-label="Memory" className="mono text-[13px] text-ink-2">{t.ramGb}GB {t.amd.ramType}</td>
                        <td data-label="Good for">
                          <span className="mono whitespace-nowrap rounded-full bg-[rgb(30_50_100/6%)] px-2 py-[3px] text-[11.5px] text-ink-2">{t.use}</span>
                        </td>
                        <td data-label="Tonight" className="mono whitespace-nowrap text-right text-[15px] font-medium text-accent">{total(t)}</td>
                        <td className="text-right">
                          <Link
                            href={`/builds/${t.slug}`}
                            className="inline-flex min-h-9 items-center whitespace-nowrap rounded-[10px] border border-[rgb(30_50_100/12%)] bg-white px-3 text-[13px] font-semibold text-[var(--accent-strong)] transition hover:border-[var(--accent-soft-border)]"
                          >
                            See parts<span className="sr-only"> for the {t.short} gaming build</span>
                          </Link>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <section aria-labelledby="office" className="mb-7 flex flex-col gap-3.5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="office" className="text-[22px] font-semibold tracking-[-0.02em]">Office and home PC builds</h2>
            <span className="text-[13px] text-ink-3">No graphics card: the processor’s built-in graphics drive the screen</span>
          </div>
          <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-[repeat(auto-fill,minmax(260px,1fr))]">
            {office.map((t) => (
              <li key={t.slug}>
                <Link href={`/builds/${t.slug}`} className="glass flex h-full flex-col gap-2.5 p-5 transition hover:-translate-y-0.5">
                  <span className="flex items-center justify-between gap-2">
                    <span className="text-[18px] font-semibold tracking-[-0.01em]">{t.short}</span>
                    <span className="mono rounded-full bg-[rgb(30_50_100/6%)] px-2 py-[3px] text-[11px] text-ink-2">{t.use}</span>
                  </span>
                  <span className="text-[13.5px] leading-[1.45] text-ink-2">{part(builds[t.slug], 'cpu')} · {t.ramGb}GB {t.amd.ramType}</span>
                  <span className="mt-auto flex items-baseline justify-between gap-2 border-t border-[var(--hairline)] pt-2.5">
                    <span className="eyebrow text-[11px]">Tonight</span>
                    <span className="mono text-[16px] font-medium text-accent">{total(t)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <div className="flex flex-wrap items-start gap-5">
          <article aria-labelledby="choose" className="glass flex min-w-0 flex-[999_1_600px] flex-col gap-3.5 p-6 text-[15px] leading-[1.6] text-ink-2">
            <h2 id="choose" className="text-[20px] font-semibold tracking-[-0.015em] text-ink">How much should a PC cost in Sri Lanka?</h2>
            <p className="m-0">
              It depends on what the PC is for. A PC for documents, browsing and school work needs no graphics
              card{cheapestOffice ? `, and starts around ${rupees(cheapestOffice)} tonight` : ''}. Gaming needs a
              graphics card, and that one part decides most of the price.
            </p>
            {gpuShare !== null && ramShare !== null && (
              <>
                <h3 className="text-[16px] font-semibold text-ink">Where the money goes in a gaming PC</h3>
                <p className="m-0">
                  In tonight’s Rs 400,000 build the graphics card is about {gpuShare}% of the total and memory
                  another {ramShare}%. The processor, board, storage, power supply and case share the rest.
                  Spending more mostly buys a faster graphics card.
                </p>
              </>
            )}
            <h3 className="text-[16px] font-semibold text-ink">1080p, 1440p or 4K?</h3>
            <p className="m-0">
              Match the build to your monitor. The Rs 300,000 and Rs 400,000 builds suit a 1080p screen. From
              Rs 500,000 the graphics card has 16GB of memory, the comfortable minimum for 1440p. 4K needs the
              Rs 1.4M build.
            </p>
            <h3 className="text-[16px] font-semibold text-ink">Why memory costs so much right now</h3>
            <p className="m-0">
              Memory prices are very high, so the cheaper builds use 16GB, and the Rs 300,000 build uses DDR4,
              which costs about half as much as DDR5.
            </p>
            <h3 className="text-[16px] font-semibold text-ink">AMD or Intel?</h3>
            <p className="m-0">
              Both work. Each build page shows an Intel version beside the AMD one, with its total. AMD’s current
              socket takes future Ryzen processors, which makes later upgrades cheaper.
            </p>
          </article>

          <aside aria-label="Build your own" className="flex min-w-0 flex-[1_1_300px] flex-col gap-4 lg:max-w-[380px]">
            <section className="flex flex-col gap-3 rounded-[var(--radius)] border border-[var(--accent-soft-border)] bg-white/95 p-[22px] shadow-[0_14px_34px_-18px_rgb(35_55_110/35%)]">
              <h2 className="text-[16px] font-semibold">Want different parts?</h2>
              <p className="m-0 text-[14px] leading-[1.5] text-ink-2">
                Open any build in the PC builder and swap a part. It re-checks the fit and the total as you go.
              </p>
              <Link
                href="/build"
                className="flex min-h-12 items-center justify-center rounded-[14px] bg-[var(--accent)] text-[15px] font-semibold text-white transition hover:bg-[var(--accent-strong)]"
              >
                Open the PC builder
              </Link>
            </section>
            <p className="m-0 px-1 text-[12.5px] leading-[1.5] text-ink-3">
              Part picks follow the leading international build guides at each price, priced in Sri Lanka.
              Prices and stock change nightly; confirm with the shop before you buy.
            </p>
          </aside>
        </div>
      </main>

      <SiteFooter />
      <AdSense />
    </>
  )
}
