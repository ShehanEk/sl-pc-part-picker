import type { Metadata } from 'next'
import Link from 'next/link'
import { Suspense } from 'react'

import { SiteFooter, SiteHeader } from '@/app/components/SiteChrome'
import type { Choice } from '@/builds/choose'
import { driveGb } from '@/builds/pick'
import { TIERS, tierTitle } from '@/builds/tiers'
import type { BuildSlot } from '@/compat/build'
import { canonical } from '@/lib/site'
import { loadBuilds } from '@/queries/seo'

import { ChooseQuiz } from './ChooseQuiz'

/**
 * /builds/choose: three questions, then the ready-made builds that match.
 *
 * Static like the build pages: tonight's builds are summarised into the page,
 * and the answers live in the link, read and matched in the browser. Not
 * indexed: it has no content of its own beyond the build pages.
 */

export const revalidate = 172800

export const metadata: Metadata = {
  title: 'Help me choose a PC',
  description: 'Answer two or three quick questions and get a complete PC build that fits your use and budget, priced at Sri Lankan shops tonight.',
  alternates: { canonical: canonical('/builds/choose') },
  robots: { index: false, follow: true },
}

export type QuizBuild = Choice & { builder: { slot: BuildSlot; partId: string }[] }

const short = (name: string) => name.replace(/^(AMD|Intel|Nvidia|ASUS|MSI|Gigabyte|Sapphire|Zotac|PNY) /i, '')

export default async function ChoosePage() {
  const builds = await loadBuilds()
  const quizBuilds: QuizBuild[] = TIERS.flatMap((t) => {
    const b = builds[t.slug]
    if (!b) return []
    const line = (slot: BuildSlot) => b.build.lines.find((l) => l.slot === slot)
    const cpu = line('cpu')
    const gpu = line('gpu')
    const drive = line('storage')
    const gb = drive ? driveGb(drive.name) : null
    const parts = [
      cpu && short(cpu.name),
      gpu ? short(gpu.name) : null,
      `${t.ramGb}GB ${t.amd.ramType}`,
      gb ? (gb >= 1000 ? `${gb / 1000}TB` : `${gb}GB`) : null,
      gpu ? null : 'no graphics card',
    ]
      .filter(Boolean)
      .join(' · ')
    return [
      {
        slug: t.slug,
        family: t.family,
        title: tierTitle(t),
        parts,
        total: b.build.total,
        ramGb: t.ramGb,
        use: t.use,
        builder: b.build.lines.map((l) => ({ slot: l.slot, partId: l.partId })),
      },
    ]
  })

  return (
    <>
      <SiteHeader />

      <main className="mx-auto max-w-[1000px] px-5 pb-12 sm:px-8">
        <nav aria-label="Breadcrumb" className="pt-7 text-[13px] text-ink-3">
          <Link href="/" className="text-ink-2 underline-offset-2 hover:underline">Home</Link>
          <span aria-hidden className="mx-2">/</span>
          <Link href="/builds" className="text-ink-2 underline-offset-2 hover:underline">PC builds</Link>
          <span aria-hidden className="mx-2">/</span>
          <span aria-current="page">Help me choose</span>
        </nav>

        <div className="flex flex-col gap-2.5 pb-6 pt-3.5">
          <h1 className="m-0 text-[clamp(30px,3.6vw,42px)] font-semibold leading-[1.05] tracking-[-0.035em]">
            Help me choose a PC
          </h1>
          <p className="m-0 max-w-[620px] text-[16px] leading-[1.5] text-ink-2">
            Two or three quick taps. We match you to a complete build that fits together, priced at tonight’s
            cheapest shops.
          </p>
        </div>

        <Suspense fallback={<div className="glass min-h-[420px]" aria-busy="true" />}>
          <ChooseQuiz builds={quizBuilds} />
        </Suspense>
      </main>

      <SiteFooter />
    </>
  )
}
