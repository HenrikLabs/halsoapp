/**
 * Följsamhet till kostplanen i procent (beslut fas 7c). Rena funktioner.
 *
 * I första hand från egna svar i morgonregistreringen: ja = 1, delvis = ½, nej = 0. Finns för få
 * svar används andelen dagar med komplett intag som ligger inom eller under energimålet.
 * Dagar som räknas bort ingår inte. För lite underlag ger null – aldrig en gissning.
 */
import type { Malintervall } from '../db/program'
import { jamforMal } from '../db/program'
import type { Datum } from '../lib/datum'
import type { Dagsdata } from './dagdata'
import { FOLJSAMHET_MIN_INTAGSDAGAR, FOLJSAMHET_MIN_SVAR } from './konstanter'

export interface Foljsamhet {
  /** 0–1, eller null när underlaget inte räcker. */
  andel: number | null
  kalla: 'registrering' | 'energimal' | null
  /** Antal dagar andelen bygger på. */
  antal: number
}

const POANG: Record<'ja' | 'delvis' | 'nej', number> = { ja: 1, delvis: 0.5, nej: 0 }

/**
 * `minSvar` skalas med periodens längd (7 av 14 dagar). `kcalMal` ger energimålet för en dag.
 */
export function beraknaFoljsamhet(dagar: readonly Dagsdata[], kcalMal: (datum: Datum) => Malintervall | null): Foljsamhet {
  const iAnalys = dagar.filter((d) => !d.bortraknad)
  const skala = Math.max(1, dagar.length) / 14
  const svar = iAnalys.flatMap((d) => (d.foljsamhet === null ? [] : [POANG[d.foljsamhet]]))
  if (svar.length >= Math.ceil(FOLJSAMHET_MIN_SVAR * skala)) {
    return { andel: svar.reduce((s, v) => s + v, 0) / svar.length, kalla: 'registrering', antal: svar.length }
  }
  const lagen = iAnalys.flatMap((d) => {
    const mal = kcalMal(d.datum)
    if (d.kcal === null || !mal) return []
    return [jamforMal('kcal', d.kcal, mal) !== 'over']
  })
  if (lagen.length >= Math.ceil(FOLJSAMHET_MIN_INTAGSDAGAR * skala)) {
    return { andel: lagen.filter(Boolean).length / lagen.length, kalla: 'energimal', antal: lagen.length }
  }
  return { andel: null, kalla: null, antal: 0 }
}
