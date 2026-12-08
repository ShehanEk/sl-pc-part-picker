import { warmCatalogue } from '@/queries/seo'
import { authorized } from '@/lib/pipeline-auth'

/**
 * Lets the nightly pipeline refill the catalogue caches right after
 * /api/revalidate empties them, so Neon is read in one burst instead of once
 * per part page as crawlers reach each one. See warmCatalogue().
 */

export const maxDuration = 300

export async function POST(request: Request) {
  if (!authorized(request)) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const started = Date.now()
  const { parts } = await warmCatalogue()
  return Response.json({ warmed: parts, ms: Date.now() - started })
}
