/**
 * Näring per dag och vecka, uppdelad i känt / uppskattat / saknas / planerat (BESLUT.md, ”Indelning av näring”).
 * - Känt: portion eller standardmåltid med näringsvärden (receptets uppskattning).
 * - Uppskattat: matsal med värden, eller äts ute med kcal.
 * - Saknas: okänt innehåll eller näring saknas.
 * - Planerat: måltider som inte är bekräftade. Räknas aldrig in i det som ätits.
 * Måltider som inte åts räknas inte alls. Rena funktioner.
 */
import { laggTillDagar, type Datum } from '../lib/datum'
import type { Maltid, Naring } from '../db/typer'
import type { Planlage } from './andringar'

export type Naringsgrupp = 'kant' | 'uppskattat' | 'saknas'

export interface Maltidsnaring {
  /** Vilken grupp måltiden hör till om den äts. */
  grupp: Naringsgrupp
  kcal: number | null
  protein: number | null
  /** Namn att visa: receptets, standardmåltidens eller en beskrivning. */
  namn: string
}

export interface Naringsdel {
  /** Antal måltider. */
  antal: number
  kcal: number
  protein: number
  /** Måltider i gruppen där protein är okänt – proteinsumman är då ofullständig. */
  proteinOkant: number
}

export interface Naringssumma {
  kant: Naringsdel
  uppskattat: Naringsdel
  /** Måltider där näringen saknas. */
  saknas: number
  /** Planerat men inte bekräftat. `saknas` = planerade måltider utan värden. */
  planerat: Naringsdel & { saknas: number }
}

const tomDel = (): Naringsdel => ({ antal: 0, kcal: 0, protein: 0, proteinOkant: 0 })

export function tomSumma(): Naringssumma {
  return { kant: tomDel(), uppskattat: tomDel(), saknas: 0, planerat: { ...tomDel(), saknas: 0 } }
}

const STORLEK: Record<string, string> = { latt: 'lätt', normal: 'normal', stor: 'stor' }

/** Vad en måltid ger, oavsett om den är planerad eller genomförd. */
export function maltidsnaring(maltid: Pick<Maltid, 'innehall'>, lage: Planlage): Maltidsnaring {
  const i = maltid.innehall
  const franNaring = (n: Naring | undefined, namn: string): Maltidsnaring =>
    n && n.kcal !== null ? { grupp: 'kant', kcal: n.kcal, protein: n.protein, namn } : { grupp: 'saknas', kcal: null, protein: null, namn }
  switch (i.sort) {
    case 'portion': {
      const p = lage.portioner.find((x) => x.id === i.portionId)
      const t = p && lage.tillagningar.find((x) => x.id === p.tillagningId)
      return franNaring(t?.naringPerPortion, t?.receptNamn ?? 'Okänd portion')
    }
    case 'standard': {
      const s = lage.standardmaltider.find((x) => x.id === i.standardmaltidId)
      return franNaring(s?.naring, s?.namn ?? 'Okänd standardmåltid')
    }
    case 'matsal': {
      const namn = `Matsal, ${STORLEK[i.storlek] ?? i.storlek}${i.beskrivning ? ` – ${i.beskrivning}` : ''}`
      return i.kcal !== null ? { grupp: 'uppskattat', kcal: i.kcal, protein: i.protein, namn } : { grupp: 'saknas', kcal: null, protein: null, namn }
    }
    case 'ute': {
      const namn = i.beskrivning ? `Äts ute – ${i.beskrivning}` : 'Äts ute'
      return i.kcal !== null ? { grupp: 'uppskattat', kcal: i.kcal, protein: null, namn } : { grupp: 'saknas', kcal: null, protein: null, namn }
    }
    case 'okant':
      return { grupp: 'saknas', kcal: null, protein: null, namn: 'Okänt' }
  }
}

function lagg(del: Naringsdel, n: Maltidsnaring) {
  del.antal++
  del.kcal += n.kcal ?? 0
  if (n.protein === null) del.proteinOkant++
  else del.protein += n.protein
}

/** Summerar måltider. */
export function summera(maltider: readonly Maltid[], lage: Planlage): Naringssumma {
  const s = tomSumma()
  for (const m of maltider) {
    if (m.status === 'ej_aten') continue
    const n = maltidsnaring(m, lage)
    if (m.status === 'planerad') {
      if (n.grupp === 'saknas') s.planerat.saknas++
      else lagg(s.planerat, n)
      continue
    }
    if (n.grupp === 'saknas') s.saknas++
    else lagg(s[n.grupp], n)
  }
  return s
}

export function dagsnaring(lage: Planlage, datum: Datum): Naringssumma {
  return summera(
    lage.maltider.filter((m) => m.datum === datum),
    lage,
  )
}

export function veckonaring(lage: Planlage, mandag: Datum): Naringssumma {
  const sondag = laggTillDagar(mandag, 6)
  return summera(
    lage.maltider.filter((m) => m.datum >= mandag && m.datum <= sondag),
    lage,
  )
}

/** Allt som ätits och har värden (känt + uppskattat). Saknade måltider räknas aldrig som 0 – se `saknas`. */
export function atetSumma(s: Naringssumma): { kcal: number; protein: number; antal: number } {
  return { kcal: s.kant.kcal + s.uppskattat.kcal, protein: s.kant.protein + s.uppskattat.protein, antal: s.kant.antal + s.uppskattat.antal }
}

/** Näringen räknas som saknad när energin är okänd – samma regel som i dags- och veckosumman. */
export function saknarNaring(n: Pick<Naring, 'kcal'> | null | undefined): boolean {
  return !n || n.kcal === null
}
