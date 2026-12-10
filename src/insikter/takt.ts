/**
 * Takt (INSIKTER 4.2): linjär regression på trendvikten de senaste 21 dagarna.
 *
 * Lutningen räknas på trendvärdena vid vägningsdagarna. Trendvärden hänger ihop från dag till dag,
 * så deras spridning runt linjen ger ett för smalt intervall. Intervallets bredd räknas därför på de
 * råa vägningarna (samma dagar), som visar den verkliga osäkerheten. Rena funktioner.
 */
import { dagarMellan, laggTillDagar, type Datum } from '../lib/datum'
import type { Trendpunkt } from '../lib/vikt'
import { TAKT_FONSTER_DAGAR, TAKT_MIN_SPANN_DAGAR, TAKT_MIN_VAGNINGAR } from './konstanter'
import { linjarRegression, t80 } from './statistik'

export interface Takt {
  ok: true
  /** kg per vecka, negativt = nedgång. */
  kgPerVecka: number
  /** Ungefärligt 80-procentigt intervall. */
  lag: number
  hog: number
  /** Takten i procent av trendvikten per vecka. */
  procentPerVecka: number
  /** Trendvikten vid senaste vägningen i fönstret. */
  trend: number
  vagningar: number
  fran: Datum
  till: Datum
}

export interface TaktSaknas {
  ok: false
  vagningar: number
  /** Dagar mellan första och sista vägningen i fönstret, inklusive (0 utan vägningar). */
  spannDagar: number
  /** Första vägningen i fönstret. */
  forsta: Datum | null
}

export type Taktresultat = Takt | TaktSaknas

/** Takten som gällde `datum`, räknad på fönstret som slutar då. `serie` ska vara utan bortraknade dagar. */
export function beraknaTakt(serie: readonly Trendpunkt[], datum: Datum, fonster: number = TAKT_FONSTER_DAGAR): Taktresultat {
  const fran = laggTillDagar(datum, -(fonster - 1))
  const punkter = serie.filter((p) => p.datum >= fran && p.datum <= datum)
  const forsta = punkter[0]?.datum ?? null
  const sista = punkter.at(-1)?.datum ?? null
  const spannDagar = forsta && sista ? dagarMellan(forsta, sista) + 1 : 0
  if (punkter.length < TAKT_MIN_VAGNINGAR || spannDagar < TAKT_MIN_SPANN_DAGAR || !sista) {
    return { ok: false, vagningar: punkter.length, spannDagar, forsta }
  }
  const x = (p: Trendpunkt) => dagarMellan(fran, p.datum)
  const trend = linjarRegression(punkter.map((p) => ({ x: x(p), y: p.trend })))
  const raa = linjarRegression(punkter.map((p) => ({ x: x(p), y: p.vikt })))
  if (!trend || !raa || raa.seLutning === null) return { ok: false, vagningar: punkter.length, spannDagar, forsta }
  const kgPerVecka = trend.lutning * 7
  const halv = t80(punkter.length - 2) * raa.seLutning * 7
  const senasteTrend = punkter.at(-1)?.trend ?? 0
  return {
    ok: true,
    kgPerVecka,
    lag: kgPerVecka - halv,
    hog: kgPerVecka + halv,
    procentPerVecka: senasteTrend > 0 ? (kgPerVecka / senasteTrend) * 100 : 0,
    trend: senasteTrend,
    vagningar: punkter.length,
    fran,
    till: datum,
  }
}

/** Innehåller intervallet 0 – går det inte att säga åt vilket håll vikten rör sig? */
export function innehallerNoll(t: Pick<Takt, 'lag' | 'hog'>): boolean {
  return t.lag <= 0 && t.hog >= 0
}
