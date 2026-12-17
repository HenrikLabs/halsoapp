/**
 * Förbränning – adaptiv uppskattning av energiförbrukningen (INSIKTER 4.3). Rena funktioner.
 *
 * förbränning ≈ snittintag − viktförändring per dag × 7 700
 *
 * - Intaget: bara dagar med komplett intag som inte räknas bort, i ett fönster på 28 dagar.
 * - Viktförändringen: regression på vägningarna i samma fönster (utan bortraknade dagar).
 * - De första 14 dagarna efter programstart, eller efter en stor ändring av energimålet, räknas bort.
 * - Startvärde: Mifflin–St Jeor × aktivitetsfaktor från stegsnittet, om kön, födelseår och längd finns.
 * - Start och data vägs ihop efter sin osäkerhet, så att datan tar över i takt med att den blir fler.
 * - Uppskattningen räknas vecka för vecka och får ändras högst ±150 kcal per vecka.
 * - Ett systematiskt fel i intaget följer med: siffran är förbränningen enligt användarens egen bokföring.
 */
import type { Kon, Program } from '../db/typer'
import { somIntervall } from '../db/program'
import { dagarMellan, laggTillDagar, veckodag, type Datum } from '../lib/datum'
import { trendVid, type Trendpunkt } from '../lib/vikt'
import { dagarI, type Dagsdata } from './dagdata'
import {
  AKTIVITETSFAKTORER,
  ENERGITATHET_KCAL_PER_KG,
  FORBRANNING_DATA_MIN_SD,
  FORBRANNING_FONSTER_DAGAR,
  FORBRANNING_HISTORIK_VECKOR,
  FORBRANNING_MAX_ANDRING_VECKA,
  FORBRANNING_MIN_DAGAR,
  FORBRANNING_STARTOSAKERHET,
  STOR_ANDRING_KCAL,
  TAKT_MIN_SPANN_DAGAR,
  TAKT_MIN_VAGNINGAR,
  UPPSTART_DAGAR,
  Z80,
} from './konstanter'
import { linjarRegression, medel, standardavvikelse } from './statistik'

/* ---------- Startvärde ---------- */

export interface Kroppsuppgifter {
  kon: Kon | null
  fodelsear: number | null
  langdCm: number | null
}

/** Mifflin–St Jeor: vilomämnesomsättning i kcal/dag. */
export function mifflin(kon: Kon, alderAr: number, langdCm: number, viktKg: number): number {
  return 10 * viktKg + 6.25 * langdCm - 5 * alderAr + (kon === 'man' ? 5 : -161)
}

/** Aktivitetsfaktorn från stegsnittet. Utan steg används den lägsta. */
export function aktivitetsfaktor(stegsnitt: number | null): number {
  let faktor = AKTIVITETSFAKTORER[0]?.faktor ?? 1.2
  if (stegsnitt === null) return faktor
  for (const a of AKTIVITETSFAKTORER) if (stegsnitt >= a.minSteg) faktor = a.faktor
  return faktor
}

/** Formelns startvärde, eller null när kön, födelseår eller längd saknas. Åldern räknas på året. */
export function startvarde(k: Kroppsuppgifter | null, viktKg: number, stegsnitt: number | null, datum: Datum): number | null {
  if (!k || k.kon === null || k.fodelsear === null || k.langdCm === null) return null
  const alder = Number(datum.slice(0, 4)) - k.fodelsear
  return mifflin(k.kon, alder, k.langdCm, viktKg) * aktivitetsfaktor(stegsnitt)
}

/* ---------- Perioder som räknas bort ---------- */

export interface Period {
  fran: Datum
  till: Datum
}

const mitt = (i: { min: number | null; max: number | null } | null): number | null =>
  !i ? null : i.min !== null && i.max !== null ? (i.min + i.max) / 2 : (i.min ?? i.max)

/**
 * De första 14 dagarna efter varje huvudprograms start och efter varje ändring av energimålets mitt
 * med minst 300 kcal. Viktförändringen är då till stor del vatten och glykogen.
 */
export function uppstartsperioder(program: readonly Program[]): Period[] {
  const perioder: Period[] = []
  const period = (fran: Datum): Period => ({ fran, till: laggTillDagar(fran, UPPSTART_DAGAR - 1) })
  for (const p of program) {
    if (p.sort !== 'huvud' || p.arkiverad) continue
    if (p.startdatum) perioder.push(period(p.startdatum))
    const kcal = p.mal.filter((m) => m.typ === 'kcal').sort((a, b) => (a.fran ?? '').localeCompare(b.fran ?? ''))
    let forra: number | null = null
    for (const m of kcal) {
      const nu = mitt(somIntervall(m))
      if (m.fran !== null && forra !== null && nu !== null && Math.abs(nu - forra) >= STOR_ANDRING_KCAL) perioder.push(period(m.fran))
      if (nu !== null) forra = nu
    }
  }
  return perioder
}

export function iPeriod(perioder: readonly Period[], datum: Datum): boolean {
  return perioder.some((p) => datum >= p.fran && datum <= p.till)
}

/* ---------- Uppskattning från data ---------- */

export interface Dataskattning {
  kcal: number
  /** En standardavvikelse. */
  sd: number
  /** Dagar med komplett intag som ingår. */
  dagar: number
  vagningar: number
}

/** Antal dagar med komplett intag som kan användas i fönstret som slutar `slut`. */
export function intagsdagar(dagdata: ReadonlyMap<Datum, Dagsdata>, slut: Datum, uteslutna: readonly Period[]): Dagsdata[] {
  return dagarI(dagdata, laggTillDagar(slut, -(FORBRANNING_FONSTER_DAGAR - 1)), slut).filter(
    (d) => d.kcal !== null && !d.bortraknad && !iPeriod(uteslutna, d.datum),
  )
}

/** Förbränningen enligt datan i fönstret som slutar `slut`, eller null när datan inte räcker. */
export function dataskattning(
  dagdata: ReadonlyMap<Datum, Dagsdata>,
  serie: readonly Trendpunkt[],
  slut: Datum,
  uteslutna: readonly Period[],
): Dataskattning | null {
  const fran = laggTillDagar(slut, -(FORBRANNING_FONSTER_DAGAR - 1))
  const intag = intagsdagar(dagdata, slut, uteslutna).map((d) => d.kcal as number)
  if (intag.length < FORBRANNING_MIN_DAGAR) return null
  const vagningar = serie.filter((p) => p.datum >= fran && p.datum <= slut && !iPeriod(uteslutna, p.datum))
  if (vagningar.length < TAKT_MIN_VAGNINGAR) return null
  const forsta = vagningar[0]
  const sista = vagningar.at(-1)
  if (!forsta || !sista || dagarMellan(forsta.datum, sista.datum) + 1 < TAKT_MIN_SPANN_DAGAR) return null
  const r = linjarRegression(vagningar.map((p) => ({ x: dagarMellan(fran, p.datum), y: p.vikt })))
  const sdIntag = standardavvikelse(intag)
  const snitt = medel(intag)
  if (!r || r.seLutning === null || sdIntag === null || snitt === null) return null
  const kcal = snitt - r.lutning * ENERGITATHET_KCAL_PER_KG
  // Golvet (D2): likadana observationer ger spridningen 0, men bevisar inte perfekt precision.
  const sd = Math.max(FORBRANNING_DATA_MIN_SD, Math.sqrt((sdIntag / Math.sqrt(intag.length)) ** 2 + (r.seLutning * ENERGITATHET_KCAL_PER_KG) ** 2))
  if (!Number.isFinite(kcal) || !Number.isFinite(sd)) return null
  return { kcal, sd, dagar: intag.length, vagningar: vagningar.length }
}

/* ---------- Serien vecka för vecka ---------- */

export interface Forbranningspunkt {
  datum: Datum
  kcal: number
  sd: number
  kalla: 'start' | 'data' | 'blandad'
  dataDagar: number
}

export interface Forbranningsunderlag {
  dagdata: ReadonlyMap<Datum, Dagsdata>
  /** Trendserien utan bortraknade dagar. */
  serie: readonly Trendpunkt[]
  kropp: Kroppsuppgifter | null
  uteslutna: readonly Period[]
}

function stegsnittFore(dagdata: ReadonlyMap<Datum, Dagsdata>, datum: Datum): number | null {
  const steg = dagarI(dagdata, laggTillDagar(datum, -14), laggTillDagar(datum, -1)).flatMap((d) => (d.steg === null ? [] : [d.steg]))
  return steg.length >= 3 ? medel(steg) : null
}

/** Uppskattningen vid ett datum innan begränsningen per vecka. */
export function ravarde(u: Forbranningsunderlag, datum: Datum): Forbranningspunkt | null {
  const trend = trendVid(u.serie, datum)
  const start = trend === null ? null : startvarde(u.kropp, trend, stegsnittFore(u.dagdata, datum), datum)
  const data = dataskattning(u.dagdata, u.serie, datum, u.uteslutna)
  if (start === null && data === null) return null
  if (data === null) return Number.isFinite(start) ? { datum, kcal: start as number, sd: FORBRANNING_STARTOSAKERHET, kalla: 'start', dataDagar: 0 } : null
  if (start === null) return { datum, kcal: data.kcal, sd: data.sd, kalla: 'data', dataDagar: data.dagar }
  const vStart = 1 / FORBRANNING_STARTOSAKERHET ** 2
  const vData = 1 / data.sd ** 2
  const kcal = (start * vStart + data.kcal * vData) / (vStart + vData)
  const sd = Math.sqrt(1 / (vStart + vData))
  // Extra skydd: ett ogiltigt tal blir aldrig en uppskattning. Då gäller startvärdet ensamt.
  if (!Number.isFinite(kcal) || !Number.isFinite(sd)) return { datum, kcal: start, sd: FORBRANNING_STARTOSAKERHET, kalla: 'start', dataDagar: 0 }
  return { datum, kcal, sd, kalla: 'blandad', dataDagar: data.dagar }
}

/** Datum för serien: varje söndag från starten, och sist `idag`. */
function seriedatum(start: Datum, idag: Datum): Datum[] {
  const datum: Datum[] = []
  let d = laggTillDagar(start, (7 - veckodag(start)) % 7)
  for (; d <= idag; d = laggTillDagar(d, 7)) datum.push(d)
  if (datum.at(-1) !== idag) datum.push(idag)
  return datum
}

/**
 * Förbränningen vecka för vecka, till och med `idag`. Varje värde får ändras högst ±150 kcal från
 * föregående. Serien börjar vid första vägningen, men som tidigast 16 veckor bakåt.
 */
export function forbranningsserie(u: Forbranningsunderlag, idag: Datum): Forbranningspunkt[] {
  const forsta = u.serie[0]?.datum
  if (!forsta || forsta > idag) return []
  const tidigast = laggTillDagar(idag, -7 * FORBRANNING_HISTORIK_VECKOR)
  const resultat: Forbranningspunkt[] = []
  let forra: Forbranningspunkt | null = null
  for (const datum of seriedatum(forsta > tidigast ? forsta : tidigast, idag)) {
    const ra = ravarde(u, datum)
    if (!ra) continue
    let kcal = ra.kcal
    if (forra) {
      const dagar = Math.max(1, dagarMellan(forra.datum, datum))
      const grans = FORBRANNING_MAX_ANDRING_VECKA * Math.min(1, dagar / 7)
      kcal = Math.min(forra.kcal + grans, Math.max(forra.kcal - grans, kcal))
    }
    const punkt = { ...ra, kcal }
    resultat.push(punkt)
    forra = punkt
  }
  return resultat
}

/** Senaste punkten på eller före datumet. */
export function forbranningVid(serie: readonly Forbranningspunkt[], datum: Datum): Forbranningspunkt | null {
  let svar: Forbranningspunkt | null = null
  for (const p of serie) {
    if (p.datum > datum) break
    svar = p
  }
  return svar
}

export interface Forbranningsintervall {
  kcal: number
  lag: number
  hog: number
  kalla: Forbranningspunkt['kalla']
  dataDagar: number
}

/** Ungefärligt 80-procentigt intervall. Visas avrundat till tiotal. */
export function forbranningsintervall(p: Forbranningspunkt): Forbranningsintervall {
  return { kcal: p.kcal, lag: p.kcal - Z80 * p.sd, hog: p.kcal + Z80 * p.sd, kalla: p.kalla, dataDagar: p.dataDagar }
}
