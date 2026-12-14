/**
 * Receptlistan: sökning, filter och sortering i minnet. Rena funktioner.
 * Hundratals recept ryms gott i minnet och filtreras på några millisekunder.
 * Ett okänt värde (null) uppfyller aldrig ett filter och sorteras alltid sist – det räknas aldrig som 0.
 */
import type { Naringsstatus, Recept, Receptkategori } from '../db/typer'
import { KATEGORINAMN, visadKategori } from './kategori'
import { proteintathet } from './naring'
import { NARINGSSTATUSNAMN } from './status'
import { taggnamn } from './taggar'
import { matcharSok, normaliseraNamn, sokform } from './sok'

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
  /** Receptet ska ha en av de valda kategorierna (vald eller framräknad, se visadKategori). */
  kategorier: Receptkategori[]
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
  kategorier: [],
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

/** Antal valda filter utöver sökningen – visas på knappen ”Filter”. Varje kategori och tagg räknas. */
export function antalFilter(f: Receptfilter): number {
  return aktivaFilter(f).length
}

/** Valen under ”Mer” i filterarket, som är hopfällt från början. Räknas för att ett dolt val ska synas. */
export function antalMerFilter(f: Receptfilter): number {
  return [f.maxKolhydrater, f.naringsstatus].filter((v) => v !== null).length + (f.bild !== 'alla' ? 1 : 0) + (f.provlagade ? 1 : 0) + (f.arkiverade ? 1 : 0)
}

/** Ett valt filter som chip: texten och filtret utan just det valet (designrunda 4, avsnitt 4.3). */
export interface Filterchip {
  nyckel: string
  text: string
  utan: Receptfilter
}

/** Alla valda filter som chips, i filterarkets ordning. Sökningen räknas inte – den syns i sökfältet. */
export function aktivaFilter(f: Receptfilter): Filterchip[] {
  const chips: Filterchip[] = []
  if (f.favoriter) chips.push({ nyckel: 'favoriter', text: 'Favoriter', utan: { ...f, favoriter: false } })
  for (const k of f.kategorier) chips.push({ nyckel: `kategori-${k}`, text: KATEGORINAMN[k], utan: { ...f, kategorier: f.kategorier.filter((x) => x !== k) } })
  if (f.maxTid !== null) chips.push({ nyckel: 'tid', text: `Högst ${f.maxTid} min`, utan: { ...f, maxTid: null } })
  if (f.minProtein !== null) chips.push({ nyckel: 'protein', text: `Minst ${f.minProtein} g protein`, utan: { ...f, minProtein: null } })
  if (f.maxKcal !== null) chips.push({ nyckel: 'kcal', text: `Högst ${f.maxKcal} kcal`, utan: { ...f, maxKcal: null } })
  if (f.minBetyg !== null) chips.push({ nyckel: 'betyg', text: `Minst ${f.minBetyg} ★`, utan: { ...f, minBetyg: null } })
  for (const t of f.taggar) chips.push({ nyckel: `tagg-${t}`, text: taggnamn(t), utan: { ...f, taggar: f.taggar.filter((x) => x !== t) } })
  if (f.naringsstatus !== null) chips.push({ nyckel: 'naringsstatus', text: NARINGSSTATUSNAMN[f.naringsstatus], utan: { ...f, naringsstatus: null } })
  if (f.provlagade) chips.push({ nyckel: 'provlagade', text: 'Provlagade', utan: { ...f, provlagade: false } })
  if (f.maxKolhydrater !== null) chips.push({ nyckel: 'kolhydrater', text: `Högst ${f.maxKolhydrater} g kolhydrater`, utan: { ...f, maxKolhydrater: null } })
  if (f.bild !== 'alla') chips.push({ nyckel: 'bild', text: f.bild === 'med' ? 'Med bild' : 'Utan bild', utan: { ...f, bild: 'alla' } })
  if (f.arkiverade) chips.push({ nyckel: 'arkiverade', text: 'Arkiverade', utan: { ...f, arkiverade: false } })
  return chips
}

/** Tid för sortering och filter: total tid, annars aktiv tid. null = okänd. */
export function receptTid(r: Pick<Recept, 'totalTidMin' | 'aktivTidMin'>): number | null {
  return r.totalTidMin ?? r.aktivTidMin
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
    if (f.kategorier.length > 0 && !f.kategorier.includes(visadKategori(r))) return false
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
