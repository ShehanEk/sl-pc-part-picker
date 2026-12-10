'use client'

import Link from 'next/link'

import type { BuildSlot } from '@/compat/build'
import { setStoredBuild, type StoredBuild } from '@/lib/build-store'

/**
 * "Open in the PC builder" on a ready-made build: replaces the builder's
 * current build with this one, so any part can be swapped and re-checked.
 *
 * A link, like AddToBuild: without JavaScript it still opens the builder.
 * Shops are left to track the cheapest (null), so tomorrow's visit shows
 * tomorrow's prices.
 */
export function OpenInBuilder({
  parts,
  className,
  children,
}: {
  parts: { slot: BuildSlot; partId: string }[]
  className?: string
  children: React.ReactNode
}) {
  return (
    <Link
      href="/build"
      onClick={() => {
        const build: StoredBuild = {}
        for (const p of parts) build[p.slot] = { partId: p.partId, shop: null }
        setStoredBuild(build)
      }}
      className={className}
    >
      {children}
    </Link>
  )
}
