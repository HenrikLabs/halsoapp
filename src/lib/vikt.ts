/**
 * Viktberäkningar: trendvikt, medelvärden och förändring. Rena funktioner.
 * Se docs/DATAMODELL.md, avsnitt 5. Saknade dagar hittas aldrig på – de hoppas över.
 */
import { dagarMellan, laggTillDagar, type Datum } from './datum'
import { formateraVikt } from './tal'

export interface Viktmatning {
  datum: Datum
  vikt: number
}

export interface Trendpunkt extends Viktmatning {
  trend: number
}

export interface Medel {
  /** null när det inte finns någon mätning i perioden. */
  medel: number | null
  antal: number
}

/** Faktor per dag i det tidsviktade medelvärdet (beslut 2026-12-07). */
export const TRENDFAKTOR = 0.9

/** Plockar ut uppmätta vikter, sorterade efter datum. Saknade och ogiltiga värden hoppas över. */
export function viktmatningar(dagar: readonly { datum: Datum; vikt: number | null }[]): Viktmatning[] {
  return dagar
    .filter((d): d is Viktmatning => typeof d.vikt === 'number' && Number.isFinite(d.vikt) && d.vikt > 0)
    .map((d) => ({ datum: d.datum, vikt: d.vikt }))
    .sort((a, b) => (a.datum < b.datum ? -1 : a.datum > b.datum ? 1 : 0))
}

/**
 * Tidsviktat exponentiellt medelvärde:
 * `trend = föregående + (1 − 0,9^d) × (vikt − föregående)`, där d är antal dagar sedan förra mätningen.
 * En lucka gör att nästa mätning väger tyngre, men inga värden skapas för dagarna som saknas.
 */
export function trendserie(matningar: readonly Viktmatning[]): Trendpunkt[] {
  const serie: Trendpunkt[] = []
  for (const m of viktmatningar(matningar)) {
    const forra = serie.at(-1)
    if (!forra) {
      serie.push({ ...m, trend: m.vikt })
      continue
    }
    const d = dagarMellan(forra.datum, m.datum)
    if (d <= 0) continue // samma datum två gånger: den första gäller
    const vikt = 1 - TRENDFAKTOR ** d
    serie.push({ ...m, trend: forra.trend + vikt * (m.vikt - forra.trend) })
  }
  return serie
}

/** Trendvärdet som gällde ett visst datum (senaste mätningen på eller före datumet). */
export function trendVid(serie: readonly Trendpunkt[], datum: Datum): number | null {
  let resultat: number | null = null
  for (const p of serie) {
    if (p.datum > datum) break
    resultat = p.trend
  }
  return resultat
}

/** Medel av uppmätta vikter från och med `fran` till och med `till`, med antal mätningar. */
export function medelvikt(matningar: readonly Viktmatning[], fran: Datum, till: Datum): Medel {
  const i = matningar.filter((m) => m.datum >= fran && m.datum <= till && Number.isFinite(m.vikt))
  if (i.length === 0) return { medel: null, antal: 0 }
  return { medel: i.reduce((s, m) => s + m.vikt, 0) / i.length, antal: i.length }
}

/** Medel för de sju dagarna som slutar med `datum`. */
export function sjudagarsmedel(matningar: readonly Viktmatning[], datum: Datum): Medel {
  return medelvikt(matningar, laggTillDagar(datum, -6), datum)
}

/** Medel för ISO-veckan som börjar med måndagen `mandag`. */
export function veckomedel(matningar: readonly Viktmatning[], mandag: Datum): Medel {
  return medelvikt(matningar, mandag, laggTillDagar(mandag, 6))
}

/**
 * Trendens förändring från `fran` till `till`.
 * Finns ingen mätning före `fran` används första mätningen efter `fran` som start.
 * null när det inte går att räkna (för få mätningar i perioden).
 */
export function trendforandring(serie: readonly Trendpunkt[], fran: Datum, till: Datum): number | null {
  const slut = serie.filter((p) => p.datum <= till).at(-1)
  if (!slut) return null
  const startpunkt = serie.filter((p) => p.datum <= fran).at(-1) ?? serie.find((p) => p.datum >= fran)
  if (!startpunkt || startpunkt.datum >= slut.datum) return null
  return slut.trend - startpunkt.trend
}

/** ”−0,3 kg”, ”+0,2 kg” eller ”±0,0 kg”. */
export function forandringstext(kg: number): string {
  const avrundat = Math.round(kg * 10) / 10
  if (avrundat === 0) return '±0,0 kg'
  return `${avrundat > 0 ? '+' : ''}${formateraVikt(avrundat)} kg`
}

/** Medel av kända steg från och med `fran` till och med `till`, med antal dagar som har steg. */
export function stegmedel(
  dagar: readonly { datum: Datum; steg: number | null }[],
  fran: Datum,
  till: Datum,
): Medel {
  const i = dagar.filter((d) => d.datum >= fran && d.datum <= till && typeof d.steg === 'number')
  if (i.length === 0) return { medel: null, antal: 0 }
  return { medel: i.reduce((s, d) => s + (d.steg ?? 0), 0) / i.length, antal: i.length }
}

export interface Veckorad {
  mandag: Datum
  medel: number | null
  /** Ändring mot veckan före. null när någon av veckorna saknar vägning. */
  andring: number | null
  /** Vägningar i veckan. */
  antal: number
  /** Dagar i veckan som har varit (7 för hela veckor, färre för den pågående). */
  av: number
}

/**
 * Tabellen Vecka för vecka i Vikt: medel, ändring mot veckan före och vägningar (”5 av 7”).
 * Veckorna anges med sina måndagar, i den ordning de ska visas.
 */
export function veckotabell(matningar: readonly Viktmatning[], mandagar: readonly Datum[], idag: Datum): Veckorad[] {
  return mandagar.map((mandag) => {
    const v = veckomedel(matningar, mandag)
    const fore = veckomedel(matningar, laggTillDagar(mandag, -7))
    const dagar = dagarMellan(mandag, idag) + 1
    return {
      mandag,
      medel: v.medel,
      andring: v.medel !== null && fore.medel !== null ? v.medel - fore.medel : null,
      antal: v.antal,
      av: Math.max(0, Math.min(7, dagar)),
    }
  })
}
