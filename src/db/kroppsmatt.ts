/** Kroppsmått: sammanställning per typ. Rena funktioner. */
import { tolkaDecimal } from '../lib/tal'
import type { Kroppsmatt } from './typer'

/** Tolkar ett mått i cm (5–300, en decimal). Ger talet eller ett felmeddelande. */
export function tolkaCm(text: string): { ok: true; cm: number } | { ok: false; fel: string } {
  const t = tolkaDecimal(text)
  if (!t.ok || t.varde === null || t.varde < 5 || t.varde > 300) return { ok: false, fel: 'Skriv måttet i centimeter, t.ex. 92,5.' }
  return { ok: true, cm: Math.round(t.varde * 10) / 10 }
}

export type Matttyp = Kroppsmatt['typ']

export const MATTTYPER: { typ: Matttyp; namn: string }[] = [
  { typ: 'midja', namn: 'Midja' },
  { typ: 'hoft', namn: 'Höft' },
  { typ: 'brost', namn: 'Bröst' },
  { typ: 'lar', namn: 'Lår' },
  { typ: 'overarm', namn: 'Överarm' },
  { typ: 'annat', namn: 'Annat' },
]

export function mattnamn(matt: Pick<Kroppsmatt, 'typ' | 'namn'>): string {
  if (matt.typ === 'annat' && matt.namn?.trim()) return matt.namn.trim()
  return MATTTYPER.find((t) => t.typ === matt.typ)?.namn ?? matt.typ
}

export interface Mattserie {
  namn: string
  /** Äldst först. */
  matningar: Kroppsmatt[]
  senaste: Kroppsmatt
  /** Förändring sedan föregående mätning, null om det bara finns en. */
  forandring: number | null
  /** Förändring sedan första mätningen, null om det bara finns en. */
  sedanForsta: number | null
}

/** Grupperar mått per typ (”annat” per namn), i fast ordning. */
export function mattserier(matt: readonly Kroppsmatt[]): Mattserie[] {
  const grupper = new Map<string, Kroppsmatt[]>()
  for (const m of matt) {
    const nyckel = mattnamn(m).toLowerCase()
    grupper.set(nyckel, [...(grupper.get(nyckel) ?? []), m])
  }
  const ordning = (m: Kroppsmatt) => MATTTYPER.findIndex((t) => t.typ === m.typ)
  return [...grupper.values()]
    .map((lista) => {
      const matningar = [...lista].sort((a, b) => a.datum.localeCompare(b.datum) || a.skapad.localeCompare(b.skapad))
      const senaste = matningar.at(-1)!
      const foregaende = matningar.at(-2)
      return {
        namn: mattnamn(senaste),
        matningar,
        senaste,
        forandring: foregaende ? senaste.cm - foregaende.cm : null,
        sedanForsta: matningar.length > 1 ? senaste.cm - matningar[0]!.cm : null,
      }
    })
    .sort((a, b) => ordning(a.senaste) - ordning(b.senaste) || a.namn.localeCompare(b.namn, 'sv'))
}
