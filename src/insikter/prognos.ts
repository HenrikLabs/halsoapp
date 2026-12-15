/**
 * Prognos till nästa delmål (INSIKTER 4.6). Delmålen ligger på hela 5 kg mot målvikten (beslut
 * fas 7c), aldrig förbi den. Visas bara med minst 28 dagars data och ett taktintervall som inte
 * innehåller 0 och pekar mot delmålet. Rena funktioner.
 */
import { dagarMellan, formateraManad, isoVecka, laggTillDagar, type Datum } from '../lib/datum'
import { formateraVikt } from '../lib/tal'
import { DELMAL_STEG_KG, PROGNOS_MAX_VECKOR, PROGNOS_MIN_DAGAR } from './konstanter'
import { innehallerNoll, type Taktresultat } from './takt'

/** Nästa hela 5 kg under trenden, men inte under målvikten. null när målvikten redan är nådd. */
export function nastaDelmal(trend: number, malvikt: number | null): number | null {
  if (malvikt !== null && trend <= malvikt) return null
  const steg = Math.ceil(trend / DELMAL_STEG_KG - 1e-9) * DELMAL_STEG_KG - DELMAL_STEG_KG
  return malvikt !== null ? Math.max(steg, malvikt) : steg
}

export type Prognos =
  | { sort: 'visas'; delmal: number; fran: Datum; till: Datum | null; text: string; /** ”vecka 2–4” */ period: string }
  | { sort: 'vantar'; delmal: number | null; text: string }

/** ”vecka 12–16 (mars–april)”, med år när perioden inte ligger i år. */
export function periodtext(fran: Datum, till: Datum | null, idag: Datum): string {
  const iF = isoVecka(fran)
  const vf = iF.vecka
  if (till === null) return `tidigast vecka ${vf} (${formateraManad(fran, fran.slice(0, 4) !== idag.slice(0, 4))})`
  const iT = isoVecka(till)
  const [arF, arT] = [fran.slice(0, 4), till.slice(0, 4)]
  // Samma ISO-vecka (även när den går över ett årsskifte, S1) skrivs en gång.
  const veckor = iF.vecka === iT.vecka && iF.ar === iT.ar ? `vecka ${vf}` : `vecka ${vf}–${iT.vecka}`
  let manader: string
  if (arF !== arT) manader = `${formateraManad(fran, true)}–${formateraManad(till, true)}`
  else {
    const [mf, mt] = [formateraManad(fran), formateraManad(till)]
    manader = (mf === mt ? mt : `${mf}–${mt}`) + (arT !== idag.slice(0, 4) ? ` ${arT}` : '')
  }
  return `${veckor} (${manader})`
}

export interface Prognosunderlag {
  takt: Taktresultat
  /** Senaste trendvikten, eller null. */
  trend: number | null
  malvikt: number | null
  /** Första vägningen som ingår i analysen. */
  forstaVagning: Datum | null
}

export function beraknaPrognos(u: Prognosunderlag, idag: Datum): Prognos {
  const delmal = u.trend === null ? null : nastaDelmal(u.trend, u.malvikt)
  const vantar: Prognos = { sort: 'vantar', delmal, text: 'Prognos visas när det finns mer data.' }
  if (delmal === null || u.trend === null || !u.takt.ok || !u.forstaVagning) return vantar
  if (dagarMellan(u.forstaVagning, idag) + 1 < PROGNOS_MIN_DAGAR) return vantar
  if (innehallerNoll(u.takt) || u.takt.hog >= 0) return vantar
  const avstand = u.trend - delmal
  const snabbast = avstand / -u.takt.lag
  const langsammast = avstand / -u.takt.hog
  const fran = laggTillDagar(idag, Math.round(snabbast * 7))
  const till = langsammast > PROGNOS_MAX_VECKOR ? null : laggTillDagar(idag, Math.round(langsammast * 7))
  return {
    sort: 'visas',
    delmal,
    fran,
    till,
    text: `${formateraVikt(delmal)} kg: troligen ${periodtext(fran, till, idag)}.`,
    period: periodtext(fran, till, idag),
  }
}
