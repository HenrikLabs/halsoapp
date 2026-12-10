/**
 * Försiktiga progressionsförslag för passen i träningsprogrammet. Förslaget räknas fram här och
 * sparas först när användaren godkänner det (som en ändrad passmall). Belastningen ökas aldrig
 * automatiskt och aldrig för att ett viktmål närmar sig.
 */
import type { Datum } from '../lib/datum'
import type { Ovning, Pass, Passmall, Traningsprogram } from '../db/typer'

/** Antal genomförda pass i rad som ska ha känts lätta eller måttliga. */
export const PROGRESSION_ANTAL = 3
/** Högsta ansträngning (1–5) som räknas som ”det gick bra”. */
export const PROGRESSION_ANSTRANGNING = 3
export const PROGRESSION_MINUTER = 5
export const PROGRESSION_TAK_MINUTER = 90
export const PROGRESSION_SEKUNDER = 5

export interface Progressionsforslag {
  mallId: string
  fore: Passmall
  efter: Passmall
  /** En rad per ändring, t.ex. ”Knäböj mot stol: 10 → 11 reps”. */
  andringar: string[]
}

function okaOvning(o: Ovning): { ovning: Ovning; text: string | null } {
  if (o.reps !== null) return { ovning: { ...o, reps: o.reps + 1 }, text: `${o.namn}: ${o.reps} → ${o.reps + 1} reps` }
  if (o.sekunder !== null) {
    const nya = o.sekunder + PROGRESSION_SEKUNDER
    return { ovning: { ...o, sekunder: nya }, text: `${o.namn}: ${o.sekunder} → ${nya} sekunder` }
  }
  return { ovning: o, text: null }
}

/** Mallen efter ett steg av progression, eller null om det inte finns något att öka. */
export function nastaSteg(mall: Passmall): { efter: Passmall; andringar: string[] } | null {
  if (mall.typ === 'kroppsvikt' || mall.typ === 'styrka' || mall.ovningar.length > 0) {
    const okade = mall.ovningar.map(okaOvning)
    const andringar = okade.flatMap((o) => (o.text ? [o.text] : []))
    if (andringar.length === 0) return null
    return { efter: { ...mall, ovningar: okade.map((o) => o.ovning) }, andringar }
  }
  if (mall.varaktighetMin === null || mall.varaktighetMin >= PROGRESSION_TAK_MINUTER) return null
  const nya = Math.min(mall.varaktighetMin + PROGRESSION_MINUTER, PROGRESSION_TAK_MINUTER)
  return { efter: { ...mall, varaktighetMin: nya }, andringar: [`${mall.namn}: ${mall.varaktighetMin} → ${nya} min`] }
}

/**
 * Förslag för en passmall, eller null. Kräver att de tre senaste genomförda passen av mallen,
 * efter det senaste beslutet (godkänt eller Inte nu), alla har ansträngning 3 eller lägre.
 * Ett pass utan angiven ansträngning räknas inte – okänt är inte detsamma som lätt.
 */
export function progressionsforslag(mall: Passmall, pass: readonly Pass[], senasteBeslut: Datum | null): Progressionsforslag | null {
  const aktuella = pass
    .filter((p) => p.passmallId === mall.id && p.status === 'genomford' && (senasteBeslut === null || p.datum > senasteBeslut))
    .sort((a, b) => b.datum.localeCompare(a.datum))
    .slice(0, PROGRESSION_ANTAL)
  if (aktuella.length < PROGRESSION_ANTAL) return null
  if (!aktuella.every((p) => p.anstrangning !== null && p.anstrangning <= PROGRESSION_ANSTRANGNING)) return null
  const steg = nastaSteg(mall)
  if (!steg) return null
  return { mallId: mall.id, fore: mall, efter: steg.efter, andringar: steg.andringar }
}

/** Programmet med en godkänd ändring av en passmall. Returnerar ett nytt program. */
export function tillampaProgression(program: Traningsprogram, efter: Passmall, nu: string): Traningsprogram {
  return { ...program, pass: program.pass.map((m) => (m.id === efter.id ? efter : m)), andrad: nu }
}
