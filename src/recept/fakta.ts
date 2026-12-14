/**
 * Fakta om ett recept i listor och på kort (designrunda 4, del 2): ”≈ 520 kcal · ≈ 48 g protein · 1 tim · ★ 5”.
 * Näringen har alltid ≈, eftersom all näring i recept är en uppskattning. Ett saknat värde visas som ”–”,
 * aldrig som 0. Rena funktioner.
 */
import type { Recept } from '../db/typer'
import { SAKNAS, formateraKcal, formateraProtein } from '../lib/tal'
import { receptTid } from './lista'

/** ”45 min”, ”1 tim 15 min”. */
export function tidText(minuter: number | null): string | null {
  if (minuter === null) return null
  const m = Math.round(minuter)
  if (m < 60) return `${m} min`
  const tim = Math.floor(m / 60)
  const rest = m % 60
  return rest === 0 ? `${tim} tim` : `${tim} tim ${rest} min`
}

/** Delarna i ordning: kcal, protein, tid och (om det finns och efterfrågas) betyg. */
export function receptfaktadelar(
  r: Pick<Recept, 'naringPerPortion' | 'totalTidMin' | 'aktivTidMin' | 'betyg'>,
  { betyg = true }: { betyg?: boolean } = {},
): string[] {
  const { kcal, protein } = r.naringPerPortion
  const tid = tidText(receptTid(r))
  const delar = [
    kcal === null ? `${SAKNAS} kcal` : `≈ ${formateraKcal(kcal)} kcal`,
    protein === null ? `${SAKNAS} protein` : `≈ ${formateraProtein(protein)} g protein`,
    tid ?? `${SAKNAS} tid`,
  ]
  if (betyg && r.betyg !== null) delar.push(`★ ${r.betyg}`)
  return delar
}

export function receptfakta(r: Pick<Recept, 'naringPerPortion' | 'totalTidMin' | 'aktivTidMin' | 'betyg'>, val: { betyg?: boolean } = {}): string {
  return receptfaktadelar(r, val).join(' · ')
}
