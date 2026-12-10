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
