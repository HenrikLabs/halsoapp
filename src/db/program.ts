/** Rena funktioner kring program. */
import { dagarMellan, type Datum } from '../lib/datum'
import type { Program } from './typer'

export function arAktivt(program: Program, datum: Datum): boolean {
  if (program.arkiverad) return false
  if (program.startdatum !== null && program.startdatum > datum) return false
  if (program.slutdatum !== null && program.slutdatum < datum) return false
  return true
}

/** Det huvudprogram som gäller ett visst datum, eller null. Senast startade vinner vid överlapp. */
export function aktivtHuvudprogram(program: Program[], datum: Datum): Program | null {
  const aktiva = program
    .filter((p) => p.sort === 'huvud' && arAktivt(p, datum))
    .sort((a, b) => (b.startdatum ?? '').localeCompare(a.startdatum ?? ''))
  return aktiva[0] ?? null
}

/** Vilken vecka i programmet ett datum är (1 = första veckan), eller null utan startdag. */
export function programvecka(program: Program, datum: Datum): number | null {
  if (program.startdatum === null) return null
  const dagar = dagarMellan(program.startdatum, datum)
  return dagar < 0 ? null : Math.floor(dagar / 7) + 1
}
