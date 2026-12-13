import type { BuildPart } from '@/compat/build'
import type { Category } from '@/lib/site'

/**
 * Human-readable specs for a part, in the order a buyer reads them.
 *
 * Shared by the browse rows, the part page and the meta description, so the
 * three never disagree about what a part is. Missing values are omitted rather
 * than rendered as blanks — a spec we do not have is not a spec worth a row.
 */

export type SpecLine = { label: string; value: string }

/**
 * Shops list the brand in the model as often as not; don't say it twice.
 *
 * A laptop's maker code goes on the end, or its config when it has none: one
 * series ships in several configurations, which would otherwise share a page
 * title ("Apple Macbook Pro" was twelve different machines).
 */
export function displayName(
  part: Pick<BuildPart, 'brand' | 'model'> & {
    category?: string
    makerCode?: string | null
    cpuModel?: string | null
    gpuModel?: string | null
    memoryGb?: number | null
    storageGb?: number | null
  },
): string {
  const model = part.model.trim()
  const name = model.toLowerCase().includes(part.brand.toLowerCase())
    ? model
    : `${part.brand} ${model}`
  if (part.category !== 'laptops') return name
  if (part.makerCode) return name.includes(part.makerCode) ? name : `${name} ${part.makerCode}`
  const config = [
    part.cpuModel,
    part.gpuModel !== 'Integrated' && part.gpuModel,
    part.memoryGb && `${part.memoryGb}GB`,
    sizeLabel(part.storageGb)?.replace(' ', ''),
  ].filter(Boolean)
  return config.length ? `${name} (${config.join(', ')})` : name
}

type SpecSource = Omit<BuildPart, 'category'> & {
  category: Category
  vramGb?: number | null
  efficiencyRating?: string | null
  peripheralType?: 'keyboard' | 'mouse' | 'gamepad' | null
  wireless?: boolean | null
  cpuModel?: string | null
  gpuModel?: string | null
  memoryGb?: number | null
  storageGb?: number | null
  screenInches?: number | null
  makerCode?: string | null
  consoleType?: 'console' | 'handheld' | null
  platform?: string | null
  coolingType?: CoolingType | null
  radiatorMm?: number | null
}

export type CoolingType = 'air' | 'aio' | 'fan' | 'paste' | 'lighting'

const COOLING_LABEL: Record<CoolingType, string> = {
  air: 'Air cooler',
  aio: 'Liquid (AIO)',
  fan: 'Case fan',
  paste: 'Thermal paste',
  lighting: 'RGB lighting',
}

/** The cooling Type filter and spec row share these labels, in this order. */
export const COOLING_TYPE_ORDER = Object.values(COOLING_LABEL)

export function coolingLabel(t: CoolingType | null | undefined): string | null {
  return t ? COOLING_LABEL[t] : null
}

/** Only CPU coolers go in a build; fans, paste and lighting are browse-only. */
export const isCpuCooler = (t: CoolingType | null | undefined) => t === 'air' || t === 'aio'

export function specLines(part: SpecSource): SpecLine[] {
  const out: SpecLine[] = []
  const push = (label: string, value: string | number | null | undefined) => {
    if (value !== null && value !== undefined && value !== '') {
      out.push({ label, value: String(value) })
    }
  }

  switch (part.category) {
    case 'gpu':
      push('Memory', part.vramGb ? `${part.vramGb} GB` : null)
      push('Board power', part.tdpWatts ? `${part.tdpWatts} W` : null)
      push('Recommended PSU', part.recommendedPsuWatts ? `${part.recommendedPsuWatts} W` : null)
      push('Power connector', connectorLabel(part.powerConnector))
      break
    case 'cpu':
      push('Socket', part.socket)
      push('Memory', part.ramType)
      push('TDP', part.tdpWatts ? `${part.tdpWatts} W` : null)
      break
    case 'motherboard':
      push('Socket', part.socket)
      push('Memory', part.ramType)
      push('Size', part.formFactor)
      push('Memory slots', part.ramSlots)
      push('Max memory', part.maxRamGb ? `${part.maxRamGb} GB` : null)
      break
    case 'ram':
      push('Type', part.ramType)
      push('Capacity', part.capacityGb ? `${part.capacityGb} GB` : null)
      push('Speed', part.speedMhz ? `${part.speedMhz} MHz` : null)
      push('Modules', part.modules)
      break
    case 'storage':
      push('Type', driveLabel(part.driveType))
      push('Capacity', part.capacityGb ? `${part.capacityGb} GB` : null)
      push('Interface', storageLabel(part.storageInterface))
      break
    case 'psu':
      push('Rated output', part.ratedWatts ? `${part.ratedWatts} W` : null)
      push('Efficiency', part.efficiencyRating ? `80+ ${part.efficiencyRating}` : null)
      push(
        'PCIe connectors',
        part.connectors?.length
          ? part.connectors.map((c) => connectorLabel(c)).join(', ')
          : null,
      )
      break
    case 'case':
      push('Largest board', part.formFactor)
      break
    case 'peripherals':
      push('Type', peripheralLabel(part.peripheralType))
      push('Connection', part.wireless == null ? null : part.wireless ? 'Wireless' : 'Wired')
      break
    case 'laptops':
      push('Processor', part.cpuModel)
      push('Graphics', part.gpuModel)
      push('Memory', part.memoryGb ? `${part.memoryGb} GB` : null)
      push('Storage', sizeLabel(part.storageGb))
      push('Screen', part.screenInches ? `${part.screenInches}"` : null)
      push('Maker code', part.makerCode)
      break
    case 'consoles':
      push('Type', consoleTypeLabel(part.consoleType))
      push('Platform', part.platform)
      break
    case 'cooling':
      push('Type', coolingLabel(part.coolingType))
      push('Sockets', part.coolerSockets?.length ? part.coolerSockets.join(', ') : null)
      push('Radiator', part.radiatorMm ? `${part.radiatorMm} mm` : null)
      break
  }

  return out
}

/** One line of specs, for a table cell or a meta description. */
export function specSummary(part: SpecSource, max = 3): string {
  return specLines(part)
    .slice(0, max)
    .map((s) => s.value)
    .join(' · ')
}

function connectorLabel(c: BuildPart['powerConnector'] | undefined): string | null {
  switch (c) {
    case '8pin':
      return '1x 8-pin'
    case '2x8pin':
      return '2x 8-pin'
    case '12vhpwr':
      return '12VHPWR'
    case '12v-2x6':
      return '12V-2x6 (16-pin)'
    default:
      return null
  }
}

/** "512 GB", "1 TB". */
export function sizeLabel(gb: number | null | undefined): string | null {
  if (!gb) return null
  return gb >= 1000 ? `${gb / 1000} TB` : `${gb} GB`
}

/** "RTX 5070 Ti 16GB" → "RTX 5070 Ti", for the GPU chipset filter. */
export function gpuChip(model: string): string {
  return model.replace(/\s*\d+\s*GB$/i, '').trim()
}

/**
 * Chipset filter order: Nvidia, then AMD, then Intel, newest first within
 * each, so "RTX 5070 Ti" comes before "RTX 5070" and GT 730 sits at the end.
 * Nvidia's workstation cards (RTX A4500, RTX 2000 Ada, T1000) follow its
 * gaming cards, since their numbers don't line up with the gaming ones.
 */
export function compareGpuChips(a: string, b: string): number {
  const maker = (c: string) =>
    /^(RTX\s+A\d|T\d)|\bAda\b/i.test(c) ? 1
      : /^(RTX|GTX|GT)\b/i.test(c) ? 0
        : /^RX\b/i.test(c) ? 2
          : /^Arc\b/i.test(c) ? 3
            : 4
  const num = (c: string) => Number(c.match(/\d+/)?.[0] ?? 0)
  return maker(a) - maker(b) || num(b) - num(a) || b.localeCompare(a)
}

/** "Core i7-13620H" → "Core i7", for the laptop Processor filter. */
export function cpuFamily(cpu: string | null | undefined): string | null {
  if (!cpu) return null
  const m = cpu.match(/^(Core Ultra X?\d|Core i\d|Core \d|Ryzen AI \d|Ryzen \d|Apple M\d|Snapdragon X|Celeron|Pentium)/)
  return m ? m[1] : cpu
}

export function consoleTypeLabel(t: SpecSource['consoleType']): string | null {
  return t === 'handheld' ? 'Handheld' : t === 'console' ? 'Console' : null
}

/** Exported for the Type filter, so the filter and the spec row match. */
export function peripheralLabel(t: SpecSource['peripheralType']): string | null {
  return t ? `${t[0].toUpperCase()}${t.slice(1)}` : null
}

/** Exported for the Type filter, so the filter and the spec row match. */
export function driveLabel(t: BuildPart['driveType'] | undefined): string | null {
  return t === 'hdd' ? 'Hard disk' : t === 'ssd' ? 'SSD' : null
}

function storageLabel(s: BuildPart['storageInterface'] | undefined): string | null {
  switch (s) {
    case 'm2-nvme':
      return 'M.2 NVMe'
    case 'm2-sata':
      return 'M.2 SATA'
    case 'sata':
      return 'SATA'
    default:
      return null
  }
}

/**
 * What this part constrains in a build, in plain words.
 *
 * This is the sentence the site can write that a shop's listing cannot, because
 * it comes from the compatibility model rather than the product copy.
 */
export function fitNote(part: SpecSource): string | null {
  switch (part.category) {
    case 'cpu':
      return part.socket
        ? `Needs a ${part.socket} motherboard${part.ramType ? `, and ${part.ramType} memory` : ''}.`
        : null
    case 'motherboard':
      return part.socket
        ? `Takes ${part.socket} processors${part.ramType ? ` and ${part.ramType} memory` : ''}${
            part.formFactor ? `, and needs a case that fits ${part.formFactor}` : ''
          }.`
        : null
    case 'ram':
      return part.ramType ? `Needs a ${part.ramType} motherboard.` : null
    case 'gpu':
      if (part.recommendedPsuWatts) {
        return `The manufacturer recommends at least a ${part.recommendedPsuWatts}W power supply.`
      }
      return part.tdpWatts
        ? `Draws about ${part.tdpWatts}W, so budget for it when sizing a power supply.`
        : null
    case 'psu':
      return part.ratedWatts
        ? `Rated for ${part.ratedWatts}W, which our checker sizes against the card and processor you pick.`
        : null
    case 'case':
      return part.formFactor
        ? `Accepts ${part.formFactor} motherboards and anything smaller.`
        : null
    case 'cooling':
      if (!isCpuCooler(part.coolingType)) return null
      return part.coolerSockets?.length
        ? `Fits ${part.coolerSockets.join(', ')} processors, by the shop's listing. Check it clears your case.`
        : "The shop doesn't list which sockets it fits, so check before you buy."
    default:
      return null
  }
}

/**
 * Specs as a readable phrase for a meta description.
 *
 * `specSummary` is for a table cell, where the column implies the label; a
 * search snippet has no column, and "12 GB · 250 W · 750 W" reads as noise
 * there. This puts the label back: "12 GB memory, 250 W board power".
 */
export function specPhrase(part: SpecSource, max = 2): string {
  return specLines(part)
    .slice(0, max)
    .map((s) => `${s.value} ${s.label.toLowerCase()}`)
    .join(', ')
}
