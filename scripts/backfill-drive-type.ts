import { and, eq, isNull } from 'drizzle-orm'

import { getDb, parts } from '@/db'
import { extractStorage } from '@/normalize/extract'

/**
 * One-off: label the drives already in the catalogue as SSD or hard disk.
 *
 *   npx tsx --env-file-if-exists=.env.local scripts/backfill-drive-type.ts [--dry-run] [--prod]
 *
 * New drives get the label when the normalize run creates them, but it never
 * rewrites an existing part, so these need it once. Each part is re-read with
 * the same title rules, from its stored brand and model. Hard disks also get
 * the cleaned name and the SATA interface. Safe to re-run: only parts with no
 * label yet are touched, and part ids never change.
 */
async function main() {
  const dryRun = process.argv.includes('--dry-run')
  // .env.local points DATABASE_URL at the dev database; production is opt-in.
  if (process.argv.includes('--prod')) process.env.DATABASE_URL = process.env.PROD_DATABASE_URL
  const db = getDb()
  const rows = await db
    .select({
      partId: parts.partId,
      brand: parts.brand,
      model: parts.model,
      storageInterface: parts.storageInterface,
    })
    .from(parts)
    .where(and(eq(parts.category, 'storage'), isNull(parts.driveType)))

  let ssd = 0
  let hdd = 0
  for (const p of rows) {
    const title = p.brand === 'Unbranded' ? p.model : `${p.brand} ${p.model}`
    const id = extractStorage(title)
    const driveType = id?.driveType ?? 'ssd'
    if (driveType === 'ssd') {
      ssd++
      if (!dryRun) await db.update(parts).set({ driveType }).where(eq(parts.partId, p.partId))
      continue
    }
    hdd++
    const next = {
      driveType,
      brand: id!.brand,
      model: id!.model,
      storageInterface: p.storageInterface ?? 'sata',
      updatedAt: new Date(),
    }
    console.log(`hdd  ${p.partId}: "${title}" -> ${next.brand} | ${next.model} | ${next.storageInterface}`)
    if (!dryRun) await db.update(parts).set(next).where(eq(parts.partId, p.partId))
  }
  console.log(`${dryRun ? '[dry run] ' : ''}${rows.length} drives: ${ssd} SSD, ${hdd} hard disk`)
  process.exit(0)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
