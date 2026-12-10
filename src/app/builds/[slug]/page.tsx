import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { AdSense } from '@/app/components/AdSense'
import { OpenInBuilder } from '@/app/components/OpenInBuilder'
import { PriceChart } from '@/app/components/PriceChart'
import { SiteFooter, SiteHeader } from '@/app/components/SiteChrome'
import { TIER_COPY } from '@/builds/copy'
import { TIERS, tierBySlug, tierTitle, type Tier } from '@/builds/tiers'
import { SLOT_LABEL } from '@/compat/build'
import { SITE_NAME, canonical, rupees, sentenceCase } from '@/lib/site'
import { loadBuilds } from '@/queries/seo'

/**
 * One ready-made build: /builds/gaming-pc-under-400000.
 *
 * The parts are re-picked every night by src/builds/pick.ts and cached with the
 * catalogue, so this page only reads one small cache entry.
 */

export const revalidate = 172800
export const dynamicParams = false

export function generateStaticParams() {
  return TIERS.map((t) => ({ slug: t.slug }))
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

/** "2026-12-10" → "10 Dec 2026" and "December 2026". */
const dayLabel = (iso: string) => {
  const d = new Date(`${iso}T00:00:00Z`)
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()].slice(0, 3)} ${d.getUTCFullYear()}`
}
const monthLabel = (iso: string) => {
  const d = new Date(`${iso}T00:00:00Z`)
  return `${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`
}

/** "Best gaming PC build under Rs 400,000". */
const headline = (t: Tier) => `Best ${t.family} PC build under Rs ${t.budget.toLocaleString('en-LK')}`

async function find(slug: string) {
  const tier = tierBySlug(slug)
  if (!tier) return null
  const built = (await loadBuilds())[slug] ?? null
  return { tier, built }
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const found = await find(slug)
  if (!found) return {}
  const { tier, built } = found
  const title = `${headline(tier)} in Sri Lanka${built ? ` (${monthLabel(built.updatedOn)})` : ''}`
  const description = built
    ? `Full parts list for a ${tier.family} PC under Rs ${tier.budget.toLocaleString('en-LK')}, from ${rupees(built.build.total)} tonight across ${built.shopCount} Sri Lankan shops. Every part in stock and checked to fit together.`
    : `A ${tier.family} PC under Rs ${tier.budget.toLocaleString('en-LK')} from Sri Lankan shops, re-picked every night from what is in stock.`
  return {
    title,
    description,
    alternates: { canonical: canonical(`/builds/${slug}`) },
    openGraph: { title: `${title} | ${SITE_NAME}`, description, url: canonical(`/builds/${slug}`), type: 'article' },
  }
}

function ExternalIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
    </svg>
  )
}

const VISIT =
  'inline-flex min-h-9 items-center gap-1.5 whitespace-nowrap rounded-[10px] border border-[rgb(30_50_100/12%)] bg-white px-3 text-[13px] font-semibold text-[var(--accent-strong)] transition hover:border-[var(--accent-soft-border)]'

export default async function BuildPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const found = await find(slug)
  if (!found) notFound()
  const { tier, built } = found
  const copy = TIER_COPY[slug]
  const title = headline(tier)
  const path = `/builds/${slug}`
  const family = TIERS.filter((t) => t.family === tier.family)
  const firstOf = (f: Tier['family']) => TIERS.find((t) => t.family === f)!.slug

  const lines = built?.build.lines ?? []
  const label = (slot: (typeof lines)[number]['slot']) => sentenceCase(SLOT_LABEL[slot] === 'drive' ? 'storage' : SLOT_LABEL[slot])
  const chips = lines.filter((l) => ['cpu', 'gpu', 'ram', 'storage', 'psu'].includes(l.slot)).map((l) => l.name)

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: canonical('/') },
          { '@type': 'ListItem', position: 2, name: 'PC builds', item: canonical('/builds') },
          { '@type': 'ListItem', position: 3, name: tierTitle(tier), item: canonical(path) },
        ],
      },
      {
        '@type': 'Article',
        headline: `${title} in Sri Lanka`,
        url: canonical(path),
        ...(built ? { dateModified: built.updatedOn } : {}),
        publisher: { '@type': 'Organization', name: SITE_NAME, url: canonical('/') },
      },
      ...(built
        ? [
            {
              '@type': 'ItemList',
              name: `Parts in the ${tierTitle(tier).toLowerCase()} build`,
              itemListElement: lines.map((l, i) => ({
                '@type': 'ListItem',
                position: i + 1,
                name: l.name,
                url: canonical(`/${l.slot}/${l.partId}`),
              })),
            },
          ]
        : []),
    ],
  }

  const totalBox = built ? (
    <>
      <h2 className="eyebrow text-[11px]">Build total tonight</h2>
      <p className="m-0 flex flex-col gap-1">
        <span className="mono text-[36px] font-medium leading-none tracking-[-0.03em] text-accent">
          {rupees(built.build.total)}
        </span>
        <span className="text-[14px] text-ink-2">
          cheapest mix · {lines.length} parts · {built.shopCount} {built.shopCount === 1 ? 'shop' : 'shops'}
        </span>
      </p>
      <OpenInBuilder
        parts={lines.map((l) => ({ slot: l.slot, partId: l.partId }))}
        className="flex min-h-[50px] items-center justify-center gap-2 rounded-[14px] bg-[var(--accent)] text-[15px] font-semibold text-white transition hover:bg-[var(--accent-strong)]"
      >
        Open in the PC builder
      </OpenInBuilder>
      <p className="m-0 text-[13px] leading-[1.45] text-ink-2">Swap any part and the builder re-checks the fit.</p>
      {built.checks.length > 0 && (
        <ul className="m-0 flex list-none flex-col gap-2 border-t border-[var(--hairline)] p-0 pt-3 text-[13.5px] text-ink-2">
          {built.checks.map((c) => (
            <li key={c} className="flex items-start gap-2">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="oklch(0.55 0.15 152)" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden className="mt-px flex-none">
                <path d="m5 12 4.5 4.5L19 7" />
              </svg>
              <span>{c}</span>
            </li>
          ))}
        </ul>
      )}
    </>
  ) : null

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
          <Link href="/builds" className="text-ink-2 underline-offset-2 hover:underline">PC builds</Link>
          <span aria-hidden className="mx-2">/</span>
          <span aria-current="page">{tierTitle(tier)}</span>
        </nav>

        <div className="flex flex-col gap-3 pb-5 pt-3.5">
          <span className="eyebrow text-[11.5px] text-accent">
            {tier.family === 'gaming' ? 'Gaming build' : 'Office build'}
            {built ? ` · Updated ${dayLabel(built.updatedOn)}` : ''}
          </span>
          <h1 className="m-0 text-[clamp(28px,3.6vw,44px)] font-semibold leading-[1.05] tracking-[-0.035em] [text-wrap:balance]">
            {title} <span className="font-normal text-ink-3">in Sri&nbsp;Lanka</span>
          </h1>
          <p className="m-0 max-w-[68ch] text-[16px] leading-[1.5] text-ink-2 [text-wrap:pretty]">
            {copy.lead} Built only from parts that local shops have in stock tonight, each at its cheapest
            price, and checked to fit together.
          </p>
          {chips.length > 0 && (
            <ul className="mono mt-1 flex flex-wrap gap-2 text-[12px] text-ink-2">
              {chips.map((c) => (
                <li key={c} className="rounded-full border border-[var(--glass-border)] bg-white/90 px-3 py-1.5">{c}</li>
              ))}
            </ul>
          )}
        </div>

        <nav aria-label="Other builds" className="glass mb-5 flex flex-wrap items-center gap-x-4 gap-y-2.5 rounded-2xl px-4 py-3.5">
          <span className="inline-flex gap-1 rounded-xl bg-[rgb(30_50_100/6%)] p-1">
            {(['gaming', 'office'] as const).map((f) => (
              <Link
                key={f}
                href={`/builds/${f === tier.family ? slug : firstOf(f)}`}
                aria-current={f === tier.family ? 'page' : undefined}
                className={`inline-flex min-h-9 items-center rounded-[9px] px-3.5 text-[13.5px] font-semibold ${f === tier.family ? 'bg-white text-ink shadow-[0_1px_3px_rgb(35_55_110/15%)]' : 'text-ink-2 hover:text-ink'}`}
              >
                {f === 'gaming' ? 'Gaming' : 'Office'}
              </Link>
            ))}
          </span>
          <span className="flex flex-wrap gap-1.5">
            {family.map((t) => (
              <Link
                key={t.slug}
                href={`/builds/${t.slug}`}
                aria-current={t.slug === slug ? 'page' : undefined}
                className={`mono inline-flex min-h-9 items-center rounded-full border px-3 text-[12.5px] font-medium ${t.slug === slug ? 'border-[var(--accent)] bg-[var(--accent)] text-white' : 'border-[rgb(30_50_100/12%)] bg-white/90 text-ink-2 hover:text-ink'}`}
              >
                {t.short}
              </Link>
            ))}
          </span>
        </nav>

        {!built ? (
          <section className="glass p-6 text-[15px] text-ink-2">
            Not enough parts are in stock tonight to put this build together. It is re-picked after every
            nightly price check, so try again tomorrow, or <Link href="/build" className="text-accent underline">pick parts in the PC builder</Link>.
          </section>
        ) : (
          <div className="flex flex-wrap items-start gap-5">
            <section aria-label="Build total" className="flex w-full flex-col gap-3.5 rounded-[var(--radius)] border border-[var(--accent-soft-border)] bg-white/95 p-[22px] shadow-[0_14px_34px_-18px_rgb(35_55_110/35%)] lg:hidden">
              {totalBox}
            </section>

            <div className="flex min-w-0 flex-[999_1_600px] flex-col gap-5">
              <section aria-labelledby="parts" className="glass overflow-hidden">
                <div className="hairline-b flex flex-wrap items-baseline justify-between gap-2 px-5 py-4">
                  <h2 id="parts" className="text-[16px] font-semibold tracking-[-0.015em]">The parts, at tonight’s cheapest shop</h2>
                  <span className="text-[12.5px] text-ink-3">In stock only · checked {dayLabel(built.updatedOn)}</span>
                </div>
                <div className="price-table-wrap">
                  <table className="price-table text-[14px]">
                    <thead>
                      <tr className="eyebrow text-left text-[11px]">
                        <th scope="col">Part</th>
                        <th scope="col">Model</th>
                        <th scope="col">Cheapest at</th>
                        <th scope="col" className="text-right">Price</th>
                        <th scope="col"><span className="sr-only">Link</span></th>
                      </tr>
                    </thead>
                    <tbody>
                      {lines.map((l) => (
                        <tr key={l.slot}>
                          <th scope="row" className="eyebrow whitespace-nowrap text-left text-[12px]">{label(l.slot)}</th>
                          <td data-label="Model">
                            <Link href={`/${l.slot}/${l.partId}`} className="font-semibold hover:text-accent hover:underline">{l.name}</Link>
                          </td>
                          <td data-label="Cheapest at" className="mono text-[13px] text-ink-2">{l.shop}</td>
                          <td data-label="Price" className="mono whitespace-nowrap text-right text-[14.5px] font-medium">{rupees(l.priceLkr)}</td>
                          <td className="text-right">
                            <a href={l.url} target="_blank" rel="noopener nofollow" className={VISIT}>
                              Visit shop <ExternalIcon />
                              <span className="sr-only">(opens {l.shop} in a new tab)</span>
                            </a>
                          </td>
                        </tr>
                      ))}
                      {built.build.boxCooler && (
                        <tr>
                          <th scope="row" className="eyebrow whitespace-nowrap text-left text-[12px]">Cooler</th>
                          <td colSpan={4} className="text-[13.5px] text-ink-2">Not needed: the processor comes with one in the box.</td>
                        </tr>
                      )}
                      {tier.family === 'office' && (
                        <tr>
                          <th scope="row" className="eyebrow whitespace-nowrap text-left text-[12px]">Graphics</th>
                          <td colSpan={4} className="text-[13.5px] text-ink-2">Built into the processor. No separate card needed.</td>
                        </tr>
                      )}
                      <tr className="bg-[rgb(120_160_255/7%)]">
                        <th scope="row" colSpan={3} className="text-left text-[14px] font-semibold">
                          Total, cheapest mix across {built.shopCount} {built.shopCount === 1 ? 'shop' : 'shops'}
                        </th>
                        <td className="mono whitespace-nowrap text-right text-[17px] font-medium text-accent">{rupees(built.build.total)}</td>
                        <td />
                      </tr>
                    </tbody>
                  </table>
                </div>
                {built.overBudget && (
                  <p className="m-0 bg-[var(--sunken)] px-5 py-3 text-[12.5px] text-ink-2">
                    Tonight nothing in stock fits under Rs {tier.budget.toLocaleString('en-LK')}, so this is the cheapest version of the build. It is re-picked after every price check.
                  </p>
                )}
              </section>

              {built.oneShop.length > 0 && (
                <section aria-labelledby="one-shop" className="glass flex flex-col gap-3.5 p-5">
                  <div className="flex flex-col gap-1">
                    <h2 id="one-shop" className="text-[16px] font-semibold tracking-[-0.015em]">Rather buy everything from one shop?</h2>
                    <p className="m-0 text-[13.5px] leading-[1.5] text-ink-2">
                      One order, one warranty desk. These shops have a part in stock for every slot, at their own cheapest price for the same spec.
                    </p>
                  </div>
                  <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-[repeat(auto-fill,minmax(220px,1fr))]">
                    {built.oneShop.map((s, i) => (
                      <li key={s.shop} className={`flex flex-col gap-1.5 rounded-2xl border p-4 ${i === 0 ? 'border-[var(--accent-soft-border)] bg-[rgb(120_160_255/8%)]' : 'border-[var(--glass-border)] bg-white/70'}`}>
                        <span className="mono flex items-center justify-between gap-2 text-[13.5px] font-medium">
                          {s.shop}
                          {i === 0 && <span className="rounded-full bg-[var(--accent)] px-2 py-[3px] font-sans text-[11px] font-semibold text-white">Cheapest one-shop</span>}
                        </span>
                        <span className="mono text-[18px] font-medium">{rupees(s.total)}</span>
                        <span className="text-[12.5px] text-ink-3">
                          {s.total > built.build.total ? `${rupees(s.total - built.build.total)} more than the mix` : 'Same as the mix'}
                        </span>
                      </li>
                    ))}
                  </ul>
                  {built.partialShops.length > 0 && (
                    <p className="m-0 text-[12.5px] text-ink-3">
                      {built.partialShops.join(', ')} {built.partialShops.length === 1 ? 'is' : 'are'} missing at least one part tonight, so {built.partialShops.length === 1 ? 'it is' : 'they are'} left out.
                    </p>
                  )}
                </section>
              )}

              {built.intel && built.intel.lines.length > 0 && (
                <section aria-labelledby="intel" className="glass overflow-hidden">
                  <div className="hairline-b flex flex-col gap-1 px-5 py-4">
                    <h2 id="intel" className="text-[16px] font-semibold tracking-[-0.015em]">Prefer Intel? The same build on an Intel processor</h2>
                    <p className="m-0 text-[13.5px] leading-[1.5] text-ink-2">
                      {built.intel.lines.length} {built.intel.lines.length === 1 ? 'part changes' : 'parts change'}; the rest stay the same.
                      {built.intel.boxCooler && !built.build.boxCooler ? ' The Intel processor comes with a cooler in the box, so the separate cooler goes.' : ''}
                    </p>
                  </div>
                  <div className="price-table-wrap">
                    <table className="price-table text-[14px]">
                      <thead>
                        <tr className="eyebrow text-left text-[11px]">
                          <th scope="col">Part</th>
                          <th scope="col">Intel version</th>
                          <th scope="col">Cheapest at</th>
                          <th scope="col" className="text-right">Price</th>
                        </tr>
                      </thead>
                      <tbody>
                        {built.intel.lines.map((l) => (
                          <tr key={l.slot}>
                            <th scope="row" className="eyebrow whitespace-nowrap text-left text-[12px]">{label(l.slot)}</th>
                            <td data-label="Intel version">
                              <Link href={`/${l.slot}/${l.partId}`} className="font-semibold hover:text-accent hover:underline">{l.name}</Link>
                            </td>
                            <td data-label="Cheapest at" className="mono text-[13px] text-ink-2">{l.shop}</td>
                            <td data-label="Price" className="mono whitespace-nowrap text-right text-[14.5px] font-medium">{rupees(l.priceLkr)}</td>
                          </tr>
                        ))}
                        <tr className="bg-[rgb(120_160_255/7%)]">
                          <th scope="row" colSpan={3} className="text-left text-[14px] font-semibold">Intel build total</th>
                          <td className="whitespace-nowrap text-right">
                            <span className="mono block text-[17px] font-medium text-accent">{rupees(built.intel.total)}</span>
                            <span className="text-[12.5px] text-ink-3">
                              {built.intel.total === built.build.total
                                ? 'Same as AMD'
                                : `${rupees(Math.abs(built.intel.total - built.build.total))} ${built.intel.total < built.build.total ? 'less' : 'more'} than AMD`}
                            </span>
                            {built.intel.overBudget && (
                              <span className="block text-[12.5px] font-semibold text-[oklch(0.5_0.15_45)]">
                                Over the Rs {tier.budget.toLocaleString('en-LK')} budget tonight
                              </span>
                            )}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </section>
              )}

              {built.trend.length >= 7 && (
                <section aria-labelledby="trend" className="glass flex flex-col gap-3.5 p-5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h2 id="trend" className="text-[16px] font-semibold tracking-[-0.015em]">What these parts cost, last 90 days</h2>
                    <span className="mono text-[12.5px] text-ink-2">
                      {rupees(Math.min(...built.trend.map((p) => p.lowestLkr)))} – {rupees(Math.max(...built.trend.map((p) => p.lowestLkr)))}
                    </span>
                  </div>
                  <PriceChart points={built.trend} />
                  <p className="m-0 text-[12.5px] text-ink-3">
                    The total of these exact parts at their cheapest in-stock price, on days when every one of them was in stock.
                  </p>
                </section>
              )}

              {built.swaps.length > 0 && (
                <section aria-labelledby="swaps" className="flex flex-col gap-3">
                  <h2 id="swaps" className="text-[16px] font-semibold tracking-[-0.015em]">Change one part</h2>
                  <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-[repeat(auto-fill,minmax(220px,1fr))]">
                    {built.swaps.map((s) => (
                      <li key={s.partId}>
                        <Link href={`/${s.slot}/${s.partId}`} className="glass flex h-full flex-col gap-1.5 rounded-2xl p-4 transition hover:-translate-y-0.5">
                          <span className="eyebrow text-[11px]">{s.kind === 'less' ? 'Spend less' : 'Spend more'}</span>
                          <span className="text-[14.5px] font-semibold tracking-[-0.01em]">{s.name}</span>
                          <span className={`mono text-[14px] font-medium ${s.deltaLkr <= 0 ? 'text-ok' : 'text-[oklch(0.5_0.15_45)]'}`}>
                            {s.deltaLkr <= 0 ? '−' : '+'} {rupees(Math.abs(s.deltaLkr))}
                          </span>
                          <span className="text-[12.5px] leading-[1.45] text-ink-3">{s.note}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              <article aria-labelledby="about" className="glass flex flex-col gap-3.5 p-6 text-[15px] leading-[1.6] text-ink-2">
                <h2 id="about" className="text-[18px] font-semibold tracking-[-0.015em] text-ink">About this build</h2>
                {copy.sections.map((s) => (
                  <div key={s.heading} className="flex flex-col gap-1">
                    <h3 className="text-[15px] font-semibold text-ink">{s.heading}</h3>
                    <p className="m-0">{s.body}</p>
                  </div>
                ))}
                <p className="m-0 text-[13px] text-ink-3">
                  Part picks follow the leading international build guides at this price, priced in Sri Lanka. Prices and stock change nightly; confirm with the shop before you buy.
                </p>
              </article>
            </div>

            <aside aria-label="Build total" className="flex min-w-0 flex-[1_1_300px] flex-col gap-4 lg:max-w-[380px]">
              <section className="hidden flex-col gap-3.5 rounded-[var(--radius)] border border-[var(--accent-soft-border)] bg-white/95 p-[22px] shadow-[0_14px_34px_-18px_rgb(35_55_110/35%)] lg:flex">
                {totalBox}
              </section>
              <p className="m-0 px-1 text-[12.5px] leading-[1.5] text-ink-3">
                Parts are re-picked every night from what is in stock, so this list can change from day to day.
              </p>
            </aside>
          </div>
        )}
      </main>

      <SiteFooter />
      <AdSense />
    </>
  )
}
