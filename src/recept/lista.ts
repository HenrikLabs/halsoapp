/**
 * Receptlistan: sökning, filter och sortering i minnet. Rena funktioner.
 * Hundratals recept ryms gott i minnet och filtreras på några millisekunder.
 * Ett okänt värde (null) uppfyller aldrig ett filter och sorteras alltid sist – det räknas aldrig som 0.
 */
import type { Naringsstatus, Recept } from '../db/typer'
import { proteintathet } from './naring'
import { matcharSok, normaliseraNamn, sokform } from './sok'

export const SNABBT_MINUTER = 30

export type Sortering = 'namn' | 'betyg' | 'protein' | 'proteintathet' | 'tid' | 'kcal' | 'senast'

export const SORTERINGAR: { varde: Sortering; text: string }[] = [
  { varde: 'namn', text: 'Namn A–Ö' },
  { varde: 'betyg', text: 'Högst betyg' },
  { varde: 'protein', text: 'Mest protein' },
  { varde: 'proteintathet', text: 'Mest protein per kcal' },
  { varde: 'tid', text: 'Kortast tid' },
  { varde: 'kcal', text: 'Minst kcal' },
  { varde: 'senast', text: 'Senast tillagda' },
]

export interface Receptfilter {
  sok: string
  favoriter: boolean
  snabbt: boolean
  /** Normaliserade taggar. Receptet måste ha alla. */
  taggar: string[]
  maxTid: number | null
  minProtein: number | null
  maxKcal: number | null
  maxKolhydrater: number | null
  minBetyg: number | null
  bild: 'alla' | 'med' | 'utan'
  /** null = alla. */
  naringsstatus: Naringsstatus | null
  /** Bara recept som har lagats minst en gång. */
  provlagade: boolean
  arkiverade: boolean
}

export const TOMT_FILTER: Receptfilter = {
  sok: '',
  favoriter: false,
  snabbt: false,
  taggar: [],
  maxTid: null,
  minProtein: null,
  maxKcal: null,
  maxKolhydrater: null,
  minBetyg: null,
  bild: 'alla',
  naringsstatus: null,
  provlagade: false,
  arkiverade: false,
}

/** Antal valda filter utöver sökning och snabbfilter – visas på knappen ”Filter”. Taggar räknas också. */
export function antalFilter(f: Receptfilter): number {
  return (
    [f.maxTid, f.minProtein, f.maxKcal, f.maxKolhydrater, f.minBetyg, f.naringsstatus].filter((v) => v !== null).length +
    (f.bild !== 'alla' ? 1 : 0) +
    (f.provlagade ? 1 : 0) +
    (f.arkiverade ? 1 : 0) +
    f.taggar.length
  )
}

/** Tid för sortering och filter: total tid, annars aktiv tid. null = okänd. */
export function receptTid(r: Pick<Recept, 'totalTidMin' | 'aktivTidMin'>): number | null {
  return r.totalTidMin ?? r.aktivTidMin
}

export function arSnabbt(r: Recept): boolean {
  const tid = receptTid(r)
  return (tid !== null && tid <= SNABBT_MINUTER) || r.taggar.some((t) => normaliseraNamn(t) === 'snabbt')
}

const sokcache = new WeakMap<Recept, string>()

/** Allt som går att söka på, i sökform. Sparas per receptobjekt. */
export function sokbarText(r: Recept): string {
  let text = sokcache.get(r)
  if (text === undefined) {
    text = ` ${sokform([r.namn, r.taggar.join(' '), r.tillagningssatt ?? '', r.ingredienser.map((i) => i.namn).join(' '), r.beskrivning ?? ''].join(' '))} `
    sokcache.set(r, text)
  }
  return text
}

export function filtreraRecept(
  recept: readonly Recept[],
  f: Receptfilter,
  medBild: ReadonlySet<string> = new Set(),
  lagade: ReadonlyMap<string, number> = new Map(),
): Recept[] {
  const taggar = f.taggar.map(normaliseraNamn)
  return recept.filter((r) => {
    if (r.arkiverad !== f.arkiverade) return false
    if (f.favoriter && !r.favorit) return false
    if (f.snabbt && !arSnabbt(r)) return false
    if (taggar.length > 0) {
      const egna = new Set(r.taggar.map(normaliseraNamn))
      if (!taggar.every((t) => egna.has(t))) return false
    }
    const tid = receptTid(r)
    if (f.maxTid !== null && (tid === null || tid > f.maxTid)) return false
    const { protein, kcal, kolhydrater } = r.naringPerPortion
    if (f.minProtein !== null && (protein === null || protein < f.minProtein)) return false
    if (f.maxKcal !== null && (kcal === null || kcal > f.maxKcal)) return false
    if (f.maxKolhydrater !== null && (kolhydrater === null || kolhydrater > f.maxKolhydrater)) return false
    if (f.minBetyg !== null && (r.betyg === null || r.betyg < f.minBetyg)) return false
    if (f.bild === 'med' && !medBild.has(r.id)) return false
    if (f.bild === 'utan' && medBild.has(r.id)) return false
    if (f.naringsstatus !== null && r.naringsstatus !== f.naringsstatus) return false
    if (f.provlagade && !((lagade.get(r.id) ?? 0) > 0)) return false
    if (f.sok.trim() !== '' && !matcharSok(sokbarText(r), f.sok)) return false
    return true
  })
}

const svenska = new Intl.Collator('sv', { sensitivity: 'base', numeric: true })

/** Jämför två värden där null alltid hamnar sist, oavsett riktning. */
function jamforMedNull(a: number | null, b: number | null, fallande: boolean): number {
  if (a === null && b === null) return 0
  if (a === null) return 1
  if (b === null) return -1
  return fallande ? b - a : a - b
}

function sorteringsvarde(r: Recept, s: Sortering): number | null {
  switch (s) {
    case 'betyg':
      return r.betyg
    case 'protein':
      return r.naringPerPortion.protein
    case 'proteintathet':
      return proteintathet(r.naringPerPortion)
    case 'tid':
      return receptTid(r)
    case 'kcal':
      return r.naringPerPortion.kcal
    default:
      return null
  }
}

/** Sorterar en kopia. Lika värden sorteras på namn. */
export function sorteraRecept(recept: readonly Recept[], s: Sortering): Recept[] {
  const namn = (a: Recept, b: Recept) => svenska.compare(a.namn, b.namn)
  const fallande = s === 'betyg' || s === 'protein' || s === 'proteintathet'
  return [...recept].sort((a, b) => {
    if (s === 'namn') return namn(a, b)
    if (s === 'senast') return b.skapad.localeCompare(a.skapad) || namn(a, b)
    return jamforMedNull(sorteringsvarde(a, s), sorteringsvarde(b, s), fallande) || namn(a, b)
  })
}

/** Taggarna i biblioteket, vanligast först. Visas som snabbfilter. */
export function taggarIBiblioteket(recept: readonly Recept[]): { tagg: string; antal: number }[] {
  const antal = new Map<string, { tagg: string; antal: number }>()
  for (const r of recept) {
    if (r.arkiverad) continue
    for (const t of new Set(r.taggar.map(normaliseraNamn))) {
      if (t === '') continue
      const post = antal.get(t) ?? { tagg: t, antal: 0 }
      post.antal++
      antal.set(t, post)
    }
  }
  return [...antal.values()].sort((a, b) => b.antal - a.antal || svenska.compare(a.tagg, b.tagg))
}
