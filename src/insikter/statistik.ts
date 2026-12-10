/** Enkel statistik för insikterna: medel, standardavvikelse och linjär regression. Rena funktioner. */

export function medel(varden: readonly number[]): number | null {
  if (varden.length === 0) return null
  return varden.reduce((s, v) => s + v, 0) / varden.length
}

/** Standardavvikelse för ett stickprov (n − 1). null med färre än två värden. */
export function standardavvikelse(varden: readonly number[]): number | null {
  const m = medel(varden)
  if (m === null || varden.length < 2) return null
  return Math.sqrt(varden.reduce((s, v) => s + (v - m) ** 2, 0) / (varden.length - 1))
}

export interface Punkt {
  x: number
  y: number
}

export interface Regression {
  lutning: number
  skarning: number
  n: number
  /** Standardfelet för lutningen. null med färre än tre punkter. */
  seLutning: number | null
}

/** Minsta kvadratmetoden. null med färre än två punkter eller när alla x är lika. */
export function linjarRegression(punkter: readonly Punkt[]): Regression | null {
  const n = punkter.length
  if (n < 2) return null
  const mx = punkter.reduce((s, p) => s + p.x, 0) / n
  const my = punkter.reduce((s, p) => s + p.y, 0) / n
  let sxx = 0
  let sxy = 0
  for (const p of punkter) {
    sxx += (p.x - mx) ** 2
    sxy += (p.x - mx) * (p.y - my)
  }
  if (sxx === 0) return null
  const lutning = sxy / sxx
  const skarning = my - lutning * mx
  let seLutning: number | null = null
  if (n >= 3) {
    const sse = punkter.reduce((s, p) => s + (p.y - (skarning + lutning * p.x)) ** 2, 0)
    seLutning = Math.sqrt(sse / (n - 2) / sxx)
  }
  return { lutning, skarning, n, seLutning }
}

/** t-värden för ett tvåsidigt 80-procentigt intervall (t 0,90) per frihetsgrad. */
const T80: readonly [number, number][] = [
  [1, 3.078], [2, 1.886], [3, 1.638], [4, 1.533], [5, 1.476], [6, 1.44], [7, 1.415], [8, 1.397],
  [9, 1.383], [10, 1.372], [12, 1.356], [15, 1.341], [20, 1.325], [25, 1.316], [30, 1.31], [60, 1.296], [120, 1.289],
]

/** t-värdet för 80 % med `df` frihetsgrader. Mellan tabellvärdena används det närmast lägre df (lite bredare). */
export function t80(df: number): number {
  if (df < 1) return Infinity
  let t = 1.2816
  for (const [d, v] of T80) {
    if (d <= df) t = v
    else break
  }
  return df > 120 ? 1.2816 : t
}

/** t-värden för ett tvåsidigt 95-procentigt intervall (t 0,975) per frihetsgrad. */
const T95: readonly [number, number][] = [
  [1, 12.706], [2, 4.303], [3, 3.182], [4, 2.776], [5, 2.571], [6, 2.447], [7, 2.365], [8, 2.306],
  [9, 2.262], [10, 2.228], [12, 2.179], [15, 2.131], [20, 2.086], [25, 2.06], [30, 2.042], [60, 2.0], [120, 1.98],
]

/** t-värdet för 95 % med `df` frihetsgrader, på samma sätt som t80. */
export function t95(df: number): number {
  if (df < 1) return Infinity
  let t = 1.96
  for (const [d, v] of T95) {
    if (d <= df) t = v
    else break
  }
  return df > 120 ? 1.96 : t
}

/** Median. null för en tom lista. */
export function median(varden: readonly number[]): number | null {
  if (varden.length === 0) return null
  const s = [...varden].sort((a, b) => a - b)
  const mitt = Math.floor(s.length / 2)
  return s.length % 2 === 1 ? (s[mitt] as number) : ((s[mitt - 1] as number) + (s[mitt] as number)) / 2
}

/** Avvikelser som är större än så här många robusta standardavvikelser räknas som avvikare. */
export const AVVIKARE_GRANS = 3
/** Men aldrig mindre än så här många enheter (kg), så att inget tas bort när bruset nästan saknas. */
export const AVVIKARE_MIN = 0.5

export interface RobustRegression extends Regression {
  /** Antal punkter som togs bort som avvikare. */
  uteslutna: number
}

/**
 * Regression med skydd mot enstaka avvikare: en vanlig regression, sedan tas punkter bort som
 * ligger mer än 3 × robust spridning (1,4826 × medianen av avvikelserna) från linjen, minst 0,5.
 * Därefter räknas regressionen om en gång.
 */
export function robustRegression(punkter: readonly Punkt[]): RobustRegression | null {
  const forsta = linjarRegression(punkter)
  if (!forsta) return null
  const avvikelser = punkter.map((p) => Math.abs(p.y - (forsta.skarning + forsta.lutning * p.x)))
  const spridning = 1.4826 * (median(avvikelser) ?? 0)
  const grans = Math.max(AVVIKARE_GRANS * spridning, AVVIKARE_MIN)
  const kvar = punkter.filter((_, i) => (avvikelser[i] ?? 0) <= grans)
  if (kvar.length === punkter.length) return { ...forsta, uteslutna: 0 }
  const andra = linjarRegression(kvar)
  return andra ? { ...andra, uteslutna: punkter.length - kvar.length } : { ...forsta, uteslutna: 0 }
}
