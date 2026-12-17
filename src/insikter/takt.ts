/**
 * Takt (INSIKTER 4.2): linjär regression på trendvikten de senaste 21 dagarna.
 *
 * Lutningen räknas på trendvärdena vid vägningsdagarna. Trendvärden hänger ihop från dag till dag,
 * så deras spridning runt linjen ger ett för smalt intervall. Intervallets bredd räknas därför på de
 * råa vägningarna (samma dagar), som visar den verkliga osäkerheten. Rena funktioner.
 */
import { dagarMellan, laggTillDagar, type Datum } from '../lib/datum'
import type { Trendpunkt } from '../lib/vikt'
import { TAKT_FONSTER_DAGAR, TAKT_MIN_SD_KG, TAKT_MIN_SPANN_DAGAR, TAKT_MIN_VAGNINGAR } from './konstanter'
import { linjarRegression, robustRegression, t80, t95 } from './statistik'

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

interface Fonster {
  fran: Datum
  punkter: readonly Trendpunkt[]
  saknas: TaktSaknas | null
}

/** Vägningarna i fönstret som slutar `datum`, och om de räcker (minst 10 vägningar under minst 14 dagar). */
function fonsterFor(serie: readonly Trendpunkt[], datum: Datum, fonster: number): Fonster {
  const fran = laggTillDagar(datum, -(fonster - 1))
  const punkter = serie.filter((p) => p.datum >= fran && p.datum <= datum)
  const saknas = otillrackligt(punkter)
  const racker = punkter.length >= TAKT_MIN_VAGNINGAR && saknas.spannDagar >= TAKT_MIN_SPANN_DAGAR
  return { fran, punkter, saknas: racker ? null : saknas }
}

function otillrackligt(punkter: readonly Trendpunkt[]): TaktSaknas {
  const forsta = punkter[0]?.datum ?? null
  const sista = punkter.at(-1)?.datum ?? null
  return { ok: false, vagningar: punkter.length, spannDagar: forsta && sista ? dagarMellan(forsta, sista) + 1 : 0, forsta }
}

/**
 * Lutningens standardfel med golv (D2): spridningen kring linjen räknas som minst `TAKT_MIN_SD_KG`,
 * alltså standardfelet minst golvet / √Sxx. Helt likadana vägningar ger då ett intervall med bredd.
 */
export function seMedGolv(seLutning: number, x: readonly number[]): number {
  const mx = x.reduce((a, b) => a + b, 0) / x.length
  const sxx = x.reduce((s, v) => s + (v - mx) ** 2, 0)
  return sxx > 0 ? Math.max(seLutning, TAKT_MIN_SD_KG / Math.sqrt(sxx)) : seLutning
}

/** Takten som gällde `datum`, räknad på fönstret som slutar då. `serie` ska vara utan bortraknade dagar. */
export function beraknaTakt(serie: readonly Trendpunkt[], datum: Datum, fonster: number = TAKT_FONSTER_DAGAR): Taktresultat {
  const { fran, punkter, saknas } = fonsterFor(serie, datum, fonster)
  if (saknas) return saknas
  const x = (p: Trendpunkt) => dagarMellan(fran, p.datum)
  const trend = linjarRegression(punkter.map((p) => ({ x: x(p), y: p.trend })))
  const raa = linjarRegression(punkter.map((p) => ({ x: x(p), y: p.vikt })))
  if (!trend || !raa || raa.seLutning === null) return otillrackligt(punkter)
  const kgPerVecka = trend.lutning * 7
  const halv = t80(punkter.length - 2) * seMedGolv(raa.seLutning, punkter.map(x)) * 7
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

export type RaTakt =
  | { ok: true; kgPerVecka: number; lag: number; hog: number; vagningar: number; uteslutna: number }
  | TaktSaknas

/**
 * Takten räknad direkt på de enskilda vägningarna (inte på trendvikten), med skydd mot enstaka
 * avvikande vägningar. Används för platån: trendvikten släpar efter, så en platå syns tidigare här.
 * Samma fönster och krav som beraknaTakt.
 */
export function beraknaRaTakt(serie: readonly Trendpunkt[], datum: Datum, fonster: number = TAKT_FONSTER_DAGAR, t: (df: number) => number = t95): RaTakt {
  const { fran, punkter, saknas } = fonsterFor(serie, datum, fonster)
  if (saknas) return saknas
  const xy = punkter.map((p) => ({ x: dagarMellan(fran, p.datum), y: p.vikt }))
  const r = robustRegression(xy)
  if (!r || r.seLutning === null || r.n < 3) return otillrackligt(punkter)
  const kgPerVecka = r.lutning * 7
  const halv = t(r.n - 2) * seMedGolv(r.seLutning, xy.map((p) => p.x)) * 7
  return { ok: true, kgPerVecka, lag: kgPerVecka - halv, hog: kgPerVecka + halv, vagningar: punkter.length, uteslutna: r.uteslutna }
}

/** Innehåller intervallet 0 – går det inte att säga åt vilket håll vikten rör sig? */
export function innehallerNoll(t: Pick<Takt, 'lag' | 'hog'>): boolean {
  return t.lag <= 0 && t.hog >= 0
}
