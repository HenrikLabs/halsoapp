/**
 * Veckoremsan i Vecka (designrunda 2): tre markörer per dag för frukost, lunch och middag, och kcal
 * för dagar som varit och i dag. All näring är en uppskattning och visas med ≈ (S3). Rena funktioner.
 */
import type { Maltid } from '../db/typer'
import type { Datum } from '../lib/datum'
import type { Planlage } from './andringar'
import { maltidPa } from './maltider'
import { atetSumma, dagsnaring } from './naring'

/** Formen bär informationen: fylld = äten, ring = planerad, streckad = okänd, streck = inget planerat. */
export type Remsmarkor = 'aten' | 'planerad' | 'okand' | 'tom'

export function markorFor(maltid: Pick<Maltid, 'status' | 'innehall'> | undefined): Remsmarkor {
  if (!maltid || maltid.status === 'ej_aten') return 'tom'
  if (maltid.innehall.sort === 'okant') return 'okand'
  return maltid.status === 'genomford' ? 'aten' : 'planerad'
}

export interface Remsdag {
  datum: Datum
  /** Frukost, lunch och middag. */
  markorer: Remsmarkor[]
  /** Ätet plus planerat för dagar som varit och i dag. null för kommande dagar och dagar utan något. */
  kcal: number | null
  /** Något av dagens kcal är planerat, inte bekräftat (visas dämpat). */
  medPlanerat: boolean
}

export function remsdag(lage: Planlage, datum: Datum, idag: Datum): Remsdag {
  const markorer = (['frukost', 'lunch', 'middag'] as const).map((typ) => markorFor(maltidPa(lage, { datum, typ })))
  if (datum > idag) return { datum, markorer, kcal: null, medPlanerat: false }
  const s = dagsnaring(lage, datum)
  const atet = atetSumma(s)
  const har = atet.antal + s.planerat.antal > 0
  return { datum, markorer, kcal: har ? atet.kcal + s.planerat.kcal : null, medPlanerat: s.planerat.antal > 0 }
}

/** Snitt per dag över kompletta dagar. Protein bara från dagar där det är känt. null utan kompletta dagar. */
export function veckosnitt(dagar: readonly { kcal: number | null; protein: number | null; komplett: boolean }[]): {
  kcal: number | null
  protein: number | null
  antal: number
} {
  const kompletta = dagar.filter((d) => d.komplett && d.kcal !== null)
  const medProtein = kompletta.filter((d) => d.protein !== null)
  const snitt = (v: number[]) => (v.length === 0 ? null : v.reduce((a, b) => a + b, 0) / v.length)
  return {
    kcal: snitt(kompletta.map((d) => d.kcal!)),
    protein: snitt(medProtein.map((d) => d.protein!)),
    antal: kompletta.length,
  }
}
