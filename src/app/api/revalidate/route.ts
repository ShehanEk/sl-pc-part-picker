import { revalidateTag } from 'next/cache'

import { authorized } from '@/lib/pipeline-auth'

/**
 * Lets the nightly pipeline clear the read caches when it finishes.
 *
 * The cached reads share the tag `catalog` and otherwise keep for a day, so
 * this nightly call is what puts new prices on the site.
 *
 * This is the repo's first route handler — everything else in the app is a page
 * or a Server Action. It exists because GitHub Actions has no other way in.
 */

export async function POST(request: Request) {
  if (!authorized(request)) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }

  // 'max' marks entries stale; the pipeline then calls /api/warm, which
  // refreshes them all in one burst. Not { expire: 0 }: that made the
  // prerendered category pages (dynamicParams = false) 404 until the next
  // build (seen locally 2026-12-08).
  revalidateTag('catalog', 'max')

  return Response.json({ revalidated: 'catalog' })
}
