/**
 * Taggar för recept. Den fasta listan är densamma som i docs/IMPORTFORMAT.md och docs/AI-INSTRUKTION.md
 * (designrunda 4). Taggar sparas med gemener och visas med listans stavning och stor första bokstav.
 * Egna taggar tas emot, men importen varnar för dem. Rena funktioner.
 */
import { normaliseraNamn } from './sok'

/** Den fasta listan, med exakt stavning. Frysvänligt behövs: receptets ”Frysvänlig” räknas fram ur taggen. */
export const TAGGLISTA: readonly string[] = ['Vardag', 'Helg', 'Meal prep', 'Frysvänligt']

/** Listan i sparad form (gemener). */
export const FORESLAGNA_TAGGAR: readonly string[] = TAGGLISTA.map(normaliseraNamn)

/** Taggen som den visas: listans stavning, annars med stor första bokstav. ”meal prep” → ”Meal prep”. */
export function taggnamn(tagg: string): string {
  const n = normaliseraNamn(tagg)
  const iListan = TAGGLISTA.find((t) => normaliseraNamn(t) === n)
  if (iListan) return iListan
  return n.charAt(0).toLocaleUpperCase('sv') + n.slice(1)
}

/** Taggarna som inte står i den fasta listan, i den form de skrevs. Dubbletter tas bort. */
export function taggarUtanforListan(taggar: readonly string[]): string[] {
  const sett = new Set<string>()
  return taggar.filter((t) => {
    const n = normaliseraNamn(t)
    if (n === '' || FORESLAGNA_TAGGAR.includes(n) || sett.has(n)) return false
    sett.add(n)
    return true
  })
}

/** Delar taggfältets text på kommatecken. Gemener, utan tomma och dubbletter. */
export function tolkaTaggtext(text: string): string[] {
  const sett = new Set<string>()
  return text
    .split(',')
    .map((t) => normaliseraNamn(t))
    .filter((t) => t !== '' && !sett.has(t) && sett.add(t))
}

/** Lägger till eller tar bort en tagg i taggfältets text. Ordningen bevaras. */
export function vaxlaTaggIText(text: string, tagg: string): string {
  const taggar = tolkaTaggtext(text)
  const t = normaliseraNamn(tagg)
  const ny = taggar.includes(t) ? taggar.filter((x) => x !== t) : [...taggar, t]
  return ny.join(', ')
}

/**
 * Alla taggar att välja bland: förslagen i fast ordning, sedan egna taggar i bokstavsordning.
 * Antal = antal recept med taggen (0 för förslag som ingen använder än).
 */
export function allaTaggar(ibiblioteket: readonly { tagg: string; antal: number }[]): { tagg: string; antal: number; forslag: boolean }[] {
  const antal = new Map(ibiblioteket.map((t) => [t.tagg, t.antal]))
  const forslag = FORESLAGNA_TAGGAR.map((tagg) => ({ tagg, antal: antal.get(tagg) ?? 0, forslag: true }))
  const svenska = new Intl.Collator('sv', { sensitivity: 'base', numeric: true })
  const egna = ibiblioteket
    .filter((t) => !FORESLAGNA_TAGGAR.includes(t.tagg))
    .map((t) => ({ ...t, forslag: false }))
    .sort((a, b) => svenska.compare(a.tagg, b.tagg))
  return [...forslag, ...egna]
}
