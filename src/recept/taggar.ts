/**
 * Taggar för recept. Förslagslistan är densamma som i docs/IMPORTFORMAT.md och docs/AI-INSTRUKTION.md.
 * Egna taggar är tillåtna överallt – listan är bara förslag. Rena funktioner.
 */
import { normaliseraNamn } from './sok'

export const FORESLAGNA_TAGGAR: readonly string[] = [
  'vardag',
  'helg',
  'gratäng',
  'ugnsrätt',
  'meal prep',
  'gryta',
  'soppa',
  'sallad',
  'pasta',
  'proteinrikt',
  'lågkolhydrat',
  'keto',
  'snabbt',
  'frysvänligt',
]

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
