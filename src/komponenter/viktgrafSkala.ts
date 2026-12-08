/** Skalor för viktgrafen. Rena funktioner, testade. */
import { dagarMellan, type Datum } from '../lib/datum'
import type { Trendpunkt } from '../lib/vikt'

export interface Yskala {
  min: number
  max: number
  steg: number
}

/** Jämn y-skala med minst `minSpann` kg, så att små variationer inte ser dramatiska ut. */
export function yskala(varden: readonly number[], minSpann = 2): Yskala | null {
  if (varden.length === 0) return null
  let lag = Math.min(...varden)
  let hog = Math.max(...varden)
  if (hog - lag < minSpann) {
    const mitt = (hog + lag) / 2
    lag = mitt - minSpann / 2
    hog = mitt + minSpann / 2
  }
  const spann = hog - lag
  const steg = spann <= 3 ? 0.5 : spann <= 6 ? 1 : spann <= 15 ? 2 : spann <= 30 ? 5 : 10
  return { min: Math.floor(lag / steg) * steg, max: Math.ceil(hog / steg) * steg, steg }
}

/**
 * Delar trendlinjen där det saknas mätningar längre än `maxLucka` dagar,
 * så att grafen inte ser ut att ha data där den saknas.
 */
export function trendsegment(serie: readonly Trendpunkt[], maxLucka = 7): Trendpunkt[][] {
  const segment: Trendpunkt[][] = []
  for (const p of serie) {
    const sista = segment.at(-1)
    const forra = sista?.at(-1)
    if (sista && forra && dagarMellan(forra.datum, p.datum) <= maxLucka) sista.push(p)
    else segment.push([p])
  }
  return segment
}

export function xposition(datum: Datum, fran: Datum, till: Datum): number {
  const spann = Math.max(1, dagarMellan(fran, till))
  return dagarMellan(fran, datum) / spann
}
