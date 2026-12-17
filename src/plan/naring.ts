/**
 * Näring per dag och vecka, uppdelad i känt / uppskattat / saknas / planerat (BESLUT.md, ”Indelning av näring”).
 * - Känt: portion eller standardmåltid med näringsvärden (receptets uppskattning).
 * - Uppskattat: matsal med värden, eller äts ute med kcal.
 * - Saknas: okänt innehåll eller näring saknas.
 * - Planerat: måltider som inte är bekräftade. Räknas aldrig in i det som ätits.
 * - Åts inte: känd, 0 kcal. Räknas som känd för datakvaliteten men bidrar inte till summan.
 * - Extra och alkohol: uppskattade kcal, redovisade separat. Protein räknas bara från måltiderna.
 * Portioner och egna måltider räknas med portionsstorleken. Rena funktioner.
 */
import { laggTillDagar, type Datum } from '../lib/datum'
import type { Extra, Maltid, Maltidstyp, Naring } from '../db/typer'
import type { Planlage } from './andringar'
import { summeraExtra, type Extrasumma } from './extra'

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
  /** Måltider som inte åts – känt: 0 kcal. */
  ejAten: number
  /** Snacks, efterrätt, dryck och annat. */
  extra: Extrasumma
  /** Alkohol. */
  alkohol: Extrasumma
}

const tomDel = (): Naringsdel => ({ antal: 0, kcal: 0, protein: 0, proteinOkant: 0 })

export function tomSumma(): Naringssumma {
  return {
    kant: tomDel(),
    uppskattat: tomDel(),
    saknas: 0,
    planerat: { ...tomDel(), saknas: 0 },
    ejAten: 0,
    extra: { antal: 0, kcal: 0, standardglas: 0 },
    alkohol: { antal: 0, kcal: 0, standardglas: 0 },
  }
}

/** Valbara portionsstorlekar. */
export const PORTIONSSTORLEKAR: readonly number[] = [0.75, 1, 1.25, 1.5]

/** ”¾”, ”1”, ”1¼”, ”1½”. Andra värden med decimalkomma. */
export function portionsstorlekText(storlek: number): string {
  const text: Record<string, string> = { '0.75': '¾', '1': '1', '1.25': '1¼', '1.5': '1½' }
  return text[String(storlek)] ?? String(storlek).replace('.', ',')
}

/** Gäller portionsstorleken den här sortens innehåll? (Portion och egen måltid.) */
export function harPortionsstorlek(innehall: Pick<Maltid, 'innehall'>['innehall']): boolean {
  return innehall.sort === 'portion' || innehall.sort === 'standard'
}

const STORLEK: Record<string, string> = { latt: 'lätt', normal: 'normal', stor: 'stor' }

/**
 * Vad en måltid ger, oavsett om den är planerad eller genomförd. Portioner och egna måltider
 * multipliceras med portionsstorleken (saknas den räknas 1).
 */
export function maltidsnaring(maltid: Pick<Maltid, 'innehall'> & { portionsstorlek?: number }, lage: Pick<Planlage, 'portioner' | 'tillagningar' | 'standardmaltider'>): Maltidsnaring {
  const i = maltid.innehall
  const faktor = maltid.portionsstorlek ?? 1
  const franNaring = (n: Naring | null | undefined, namn: string): Maltidsnaring =>
    n && n.kcal !== null
      ? { grupp: 'kant', kcal: n.kcal * faktor, protein: n.protein === null ? null : n.protein * faktor, namn }
      : { grupp: 'saknas', kcal: null, protein: null, namn }
  switch (i.sort) {
    case 'portion': {
      const p = lage.portioner.find((x) => x.id === i.portionId)
      const t = p && lage.tillagningar.find((x) => x.id === p.tillagningId)
      return franNaring(t?.naringPerPortion, t?.receptNamn ?? 'Okänd portion')
    }
    case 'standard': {
      const s = lage.standardmaltider.find((x) => x.id === i.standardmaltidId)
      // Låsta värden (ändrat ”från i dag”) går före den egna måltidens aktuella.
      return franNaring(i.naring ?? s?.naring, s?.namn ?? 'Okänd måltid')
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

/** Summerar måltider och extra. */
export function summera(maltider: readonly Maltid[], lage: Planlage, extra: readonly Extra[] = []): Naringssumma {
  const s = tomSumma()
  const e = summeraExtra(extra)
  s.extra = e.extra
  s.alkohol = e.alkohol
  for (const m of maltider) {
    if (m.status === 'ej_aten') {
      s.ejAten++
      continue
    }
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
    lage.extra.filter((e) => e.datum === datum),
  )
}

export function veckonaring(lage: Planlage, mandag: Datum): Naringssumma {
  const sondag = laggTillDagar(mandag, 6)
  return summera(
    lage.maltider.filter((m) => m.datum >= mandag && m.datum <= sondag),
    lage,
    lage.extra.filter((e) => e.datum >= mandag && e.datum <= sondag),
  )
}

/**
 * Allt som ätits och druckits och har värden: känt + uppskattat + extra + alkohol. Protein bara från
 * måltiderna. `antal` = måltider med värden plus poster med extra. Saknade måltider räknas aldrig som 0 – se `saknas`.
 */
export function atetSumma(s: Naringssumma): { kcal: number; protein: number; antal: number } {
  return {
    kcal: s.kant.kcal + s.uppskattat.kcal + s.extra.kcal + s.alkohol.kcal,
    protein: s.kant.protein + s.uppskattat.protein,
    antal: s.kant.antal + s.uppskattat.antal + s.extra.antal + s.alkohol.antal,
  }
}

/** Näringen räknas som saknad när energin är okänd – samma regel som i dags- och veckosumman. */
export function saknarNaring(n: Pick<Naring, 'kcal'> | null | undefined): boolean {
  return !n || n.kcal === null
}

/* ---------- D3: registrerat men näringen okänd ---------- */

const TYPORDNING: readonly Maltidstyp[] = ['frukost', 'lunch', 'middag', 'mellanmal']
const TYPNAMN: Record<Maltidstyp, string> = { frukost: 'frukost', lunch: 'lunch', middag: 'middag', mellanmal: 'mellanmål' }

/**
 * Måltidstyper som är bekräftade (äten) en dag men saknar känd energi. De räknas aldrig som 0 i summan,
 * och de får inte heller döljas: en registrerad lunch är inte ”inget ätet”. Åts inte räknas inte hit.
 */
export function registreratUtanNaring(lage: Planlage, datum: Datum): Maltidstyp[] {
  const typer = new Set(
    lage.maltider.filter((m) => m.datum === datum && m.status === 'genomford' && maltidsnaring(m, lage).grupp === 'saknas').map((m) => m.typ),
  )
  return TYPORDNING.filter((t) => typer.has(t))
}

/** ”Lunch registrerad. Näring okänd.”, ”Frukost och lunch registrerade. Näring okänd.” – null när inget saknas. */
export function registreratUtanNaringText(typer: readonly Maltidstyp[]): string | null {
  if (typer.length === 0) return null
  const namn = typer.map((t) => TYPNAMN[t])
  const lista = namn.length === 1 ? namn[0]! : `${namn.slice(0, -1).join(', ')} och ${namn.at(-1)!}`
  const verb = typer.length > 1 ? 'registrerade' : typer[0] === 'mellanmal' ? 'registrerat' : 'registrerad'
  return `${lista.charAt(0).toUpperCase()}${lista.slice(1)} ${verb}. Näring okänd.`
}
