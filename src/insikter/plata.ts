/**
 * Platå (INSIKTER 4.5, justerat fas 7c). Rena funktioner.
 *
 * Platå: taktintervallet för de senaste 21 dagarna innehåller 0, och har gjort det varje dag de
 * senaste 7 dagarna. Takten för platån räknas på de enskilda vägningarna med skydd mot avvikare
 * (beraknaRaTakt) – trendvikten släpar efter och skulle visa platån flera veckor för sent. Datakvaliteten i 21-dagarsfönstret ska vara god: minst 5 vägningar varje vecka,
 * minst 70 % kompletta dagar och följsamhet minst 80 %. Annars är underlaget osäkert, och det sägs
 * vad som saknas. Har midjan minskat under perioden nämns det.
 */
import type { Kroppsmatt } from '../db/typer'
import { laggTillDagar, type Datum } from '../lib/datum'
import { formateraDecimal } from '../lib/tal'
import type { Trendpunkt } from '../lib/vikt'
import { dagarI, type Dagsdata } from './dagdata'
import type { Foljsamhet } from './foljsamhet'
import {
  MIDJA_MINSKNING_CM,
  PLATA_DAGAR,
  PLATA_MIN_FOLJSAMHET,
  PLATA_MIN_KOMPLETTA,
  PLATA_MIN_VAGNINGAR_VECKA,
  TAKT_FONSTER_DAGAR,
} from './konstanter'
import { beraknaRaTakt, innehallerNoll } from './takt'

export type Plata =
  | { sort: 'ingen'; dagarMedNoll: number }
  | { sort: 'plata'; dagarMedNoll: number; midjaMinskadCm: number | null }
  | { sort: 'osakert'; dagarMedNoll: number; saknas: string[]; midjaMinskadCm: number | null }

/** Hur många dagar i följd (bakåt från `idag`) intervallet för takten på enskilda vägningar har innehållit 0. Högst `max`. */
export function dagarMedNoll(serie: readonly Trendpunkt[], idag: Datum, max = 60): number {
  let n = 0
  for (; n < max; n++) {
    const t = beraknaRaTakt(serie, laggTillDagar(idag, -n))
    if (!t.ok || !innehallerNoll(t)) break
  }
  return n
}

/** Hur mycket midjan minskat från början till slutet av perioden, i cm (positivt = minskat), eller null. */
export function midjeforandring(matt: readonly Kroppsmatt[], fran: Datum, till: Datum): number | null {
  const midja = matt.filter((m) => m.typ === 'midja' && m.datum <= till).sort((a, b) => a.datum.localeCompare(b.datum))
  const sista = midja.at(-1)
  const forsta = midja.filter((m) => m.datum <= fran).at(-1) ?? midja.find((m) => m.datum >= fran)
  if (!forsta || !sista || sista.datum <= forsta.datum || sista.datum < fran) return null
  return forsta.cm - sista.cm
}

export interface Plataunderlag {
  serie: readonly Trendpunkt[]
  dagdata: ReadonlyMap<Datum, Dagsdata>
  foljsamhet: Foljsamhet
  kroppsmatt: readonly Kroppsmatt[]
}

export function bedomPlata(u: Plataunderlag, idag: Datum): Plata {
  const n = dagarMedNoll(u.serie, idag)
  if (n < PLATA_DAGAR) return { sort: 'ingen', dagarMedNoll: n }
  const fran = laggTillDagar(idag, -(TAKT_FONSTER_DAGAR - 1))
  const saknas: string[] = []
  for (let v = 0; v < 3; v++) {
    const start = laggTillDagar(fran, 7 * v)
    const vagningar = u.serie.filter((p) => p.datum >= start && p.datum <= laggTillDagar(start, 6)).length
    if (vagningar < PLATA_MIN_VAGNINGAR_VECKA) {
      saknas.push(`färre än ${PLATA_MIN_VAGNINGAR_VECKA} vägningar någon vecka`)
      break
    }
  }
  const dagar = dagarI(u.dagdata, fran, idag).filter((d) => !d.bortraknad)
  const kompletta = dagar.filter((d) => d.status === 'komplett').length
  if (dagar.length === 0 || kompletta / dagar.length < PLATA_MIN_KOMPLETTA) {
    saknas.push(`${kompletta} av ${dagar.length} dagar kompletta (minst ${Math.round(PLATA_MIN_KOMPLETTA * 100)} % behövs)`)
  }
  if (u.foljsamhet.andel === null) saknas.push('följsamheten är inte känd')
  else if (u.foljsamhet.andel < PLATA_MIN_FOLJSAMHET) {
    saknas.push(`följsamheten ${Math.round(u.foljsamhet.andel * 100)} % (minst ${Math.round(PLATA_MIN_FOLJSAMHET * 100)} % behövs)`)
  }
  const midja = midjeforandring(u.kroppsmatt, laggTillDagar(idag, -(TAKT_FONSTER_DAGAR - 1 + n)), idag)
  const midjaMinskadCm = midja !== null && midja >= MIDJA_MINSKNING_CM ? midja : null
  return saknas.length === 0 ? { sort: 'plata', dagarMedNoll: n, midjaMinskadCm } : { sort: 'osakert', dagarMedNoll: n, saknas, midjaMinskadCm }
}

/** Raden om midjan: ”Midjan har minskat 2,0 cm under perioden …”. */
export function midjatext(cm: number): string {
  return `Midjan har minskat ${formateraDecimal(cm, 1)} cm under perioden. Det kan betyda att fett minskar samtidigt som muskler byggs upp.`
}
