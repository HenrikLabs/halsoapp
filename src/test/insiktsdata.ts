/**
 * Uppenbart påhittad testdata för insikterna: syntetiska scenarier med fast slumpfrö. Inga verkliga
 * värden. Alla datum ligger i 2027.
 */
import type * as T from '../db/typer'
import type { Insiktsunderlag } from '../insikter/insikter'
import { STANDARD_INSIKTSINSTALLNINGAR } from '../insikter/installningar'
import { laggTillDagar, type Datum } from '../lib/datum'
import { TOMT_PLANLAGE } from '../plan/andringar'
import { STANDARD_TAGGREGLER } from '../plan/taggar'
import { fiktivDagslogg } from './fiktivdata'

const NU = '2027-01-10T19:30:00+01:00'
const spara = { skapad: NU, andrad: NU }

/** Enkel, deterministisk slumpgenerator (mulberry32). */
export function slump(fro: number): () => number {
  let a = fro >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Normalfördelat brus med standardavvikelsen `sd`. */
export function normal(r: () => number, sd: number): number {
  const u = Math.max(r(), 1e-12)
  const v = r()
  return sd * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
}

export interface Scenario {
  start: Datum
  dagar: number
  /** Verklig vikt dag i (0 = start). null = ingen vägning den dagen. */
  vikt: (i: number) => number | null
  /** Daglig variation i vägningen (vatten), kg. */
  brus?: number
  /** Registrerat intag dag i, kcal. null = intaget inte komplett. */
  intag?: (i: number) => number | null
  steg?: (i: number) => number | null
  foljsamhet?: (i: number) => T.Dagslogg['foljsamhet']
  fro?: number
  program?: Partial<T.Program>
  kcalMal?: { min: number | null; max: number | null }
  proteinMal?: { min: number | null; max: number | null }
  malvikt?: number | null
  taggar?: T.Dagstagg[]
  kroppsmatt?: T.Kroppsmatt[]
  pass?: T.Pass[]
  tester?: T.FysisktTest[]
  profil?: Pick<T.Profil, 'kon' | 'fodelsear' | 'langdCm'> | null
}

export const TESTPROFIL: Pick<T.Profil, 'kon' | 'fodelsear' | 'langdCm'> = { kon: 'man', fodelsear: 1987, langdCm: 180 }

function maltid(datum: Datum, typ: T.Maltidstyp, kcal: number): T.Maltid {
  return {
    ...spara,
    id: `m-${datum}-${typ}`,
    datum,
    typ,
    innehall: { sort: 'ute', beskrivning: 'Testmåltid', kcal },
    status: 'genomford',
    planerat: null,
    portionsstorlek: 1,
  }
}

export function testprogram(s: Pick<Scenario, 'start' | 'program' | 'kcalMal' | 'proteinMal' | 'malvikt'>): T.Program {
  const mal: T.Mal[] = []
  if (s.kcalMal) mal.push({ id: 'mal-kcal', typ: 'kcal', varde: null, min: s.kcalMal.min, max: s.kcalMal.max, fran: null, enhet: 'kcal/dag', text: 'Energi per dag' })
  if (s.proteinMal) mal.push({ id: 'mal-protein', typ: 'protein', varde: null, min: s.proteinMal.min, max: s.proteinMal.max, fran: null, enhet: 'g protein/dag', text: 'Protein per dag' })
  if (s.malvikt != null) mal.push({ id: 'mal-vikt', typ: 'vikt', varde: s.malvikt, min: null, max: null, fran: null, enhet: 'kg', text: 'Målvikt' })
  return {
    ...spara,
    id: 'program-insikt',
    sort: 'huvud',
    typ: 'viktnedgang',
    stabiliseringsbandKg: null,
    namn: 'Testprogram',
    beskrivning: null,
    startdatum: s.start,
    slutdatum: null,
    mal,
    vanaId: null,
    arkiverad: false,
    ...s.program,
  }
}

/** Bygger insikternas underlag för ett scenario. */
export function byggUnderlag(s: Scenario): Insiktsunderlag {
  const r = slump(s.fro ?? 1)
  const dagsloggar: T.Dagslogg[] = []
  const maltider: T.Maltid[] = []
  for (let i = 0; i < s.dagar; i++) {
    const datum = laggTillDagar(s.start, i)
    const sann = s.vikt(i)
    const brus = normal(r, s.brus ?? 0.4)
    const vikt = sann === null ? null : Math.round((sann + brus) * 10) / 10
    const logg = fiktivDagslogg(datum, vikt, s.steg?.(i) ?? null)
    logg.foljsamhet = s.foljsamhet?.(i) ?? null
    if (vikt !== null || logg.steg !== null || logg.foljsamhet !== null) dagsloggar.push(logg)
    const kcal = s.intag?.(i) ?? null
    if (kcal !== null) {
      maltider.push(maltid(datum, 'frukost', kcal * 0.25), maltid(datum, 'lunch', kcal * 0.35), maltid(datum, 'middag', kcal * 0.4))
    }
  }
  return {
    dagsloggar,
    program: [testprogram(s)],
    lage: { ...TOMT_PLANLAGE, maltider },
    taggar: s.taggar ?? [],
    regler: STANDARD_TAGGREGLER,
    kroppsmatt: s.kroppsmatt ?? [],
    pass: s.pass ?? [],
    tester: s.tester ?? [],
    profil: s.profil === undefined ? TESTPROFIL : s.profil,
    installningar: STANDARD_INSIKTSINSTALLNINGAR,
  }
}

export function testtagg(typ: T.Taggtyp, fran: Datum, till: Datum): T.Dagstagg {
  return { ...spara, id: `tagg-${typ}-${fran}`, typ, fran, till, text: null }
}

export function testmidja(datum: Datum, cm: number): T.Kroppsmatt {
  return { ...spara, id: `midja-${datum}`, datum, typ: 'midja', namn: null, cm }
}

export function testpass(datum: Datum, minuter: number, typ: T.Passtyp = 'promenad'): T.Pass {
  return {
    ...spara,
    id: `pass-${datum}`,
    datum,
    typ,
    namn: 'Testpass',
    status: 'genomford',
    varaktighetMin: minuter,
    distansKm: null,
    anstrangning: null,
    ovningar: [],
    passmallId: null,
    anteckning: null,
    simning: null,
    kalla: 'eget',
  }
}

/** Sann vikt för en jämn nedgång: kg per vecka från startvikten. */
export const jamn = (startvikt: number, kgPerVecka: number) => (i: number) => startvikt + (kgPerVecka / 7) * i
