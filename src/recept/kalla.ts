/**
 * Receptets källa och näringens källa. Före schemaversion 8 fanns bara fältet kalla, och det
 * användes mest för var näringen kom ifrån (”AI-coach, näring från Livsmedelsverket”).
 * Migreringen till version 8 delar upp texten. Ren funktion. Se docs/BESLUT.md.
 */
import { sokform } from './sok'

/** Näringsdatabaser som känns igen när de står ensamma (i sökform). */
const NARINGSDATABASER = ['livsmedelsverket', 'livsmedelsverkets livsmedelsdatabas', 'livsmedelsdatabasen', 'matvaretabellen', 'fineli', 'usda', 'frida']

export interface Kalldelning {
  kalla: string | null
  naringskalla: string | null
}

const rensa = (t: string): string | null => {
  const r = t.trim().replace(/^[,;:–—-]+|[,;:–—-]+$/g, '').trim()
  return r === '' ? null : r
}

/** ”Livsmedelsverket”, ”Matvaretabellen 2024”, ”Livsmedelsverkets livsmedelsdatabas” … */
export function arNaringsdatabas(text: string): boolean {
  const s = sokform(text).replace(/ \d{4}$/, '')
  return NARINGSDATABASER.includes(s)
}

/**
 * Delar en gammal källtext i receptets källa och näringens källa.
 * - ”X, näring från Y” / ”X – näringsvärden från Y” / ”X (näring: Y)” → X och Y.
 * - ”Näring från Y” eller bara en näringsdatabas → bara näringskälla.
 * - Allt annat (”AI-coach”, ”Egen”, ”Exempel”, ”RecipeTin Eats”) → bara källa.
 */
export function delaKalla(text: string | null | undefined): Kalldelning {
  if (typeof text !== 'string' || text.trim() === '') return { kalla: null, naringskalla: null }
  const original = text.trim()
  const parentes = original.match(/^(.*?)\(\s*näring(?:svärden|svärde)?\s*(?:från|:)\s*(.+?)\s*\)\s*$/i)
  if (parentes) return { kalla: rensa(parentes[1] ?? ''), naringskalla: rensa(parentes[2] ?? '') }
  const match = original.match(/^(.*?)(?:^|[,;–—-]\s*|\s)näring(?:svärden|svärde)?\s*(?:från|:)\s*(.+)$/i)
  if (match) return { kalla: rensa(match[1] ?? ''), naringskalla: rensa(match[2] ?? '') }
  if (arNaringsdatabas(original)) return { kalla: null, naringskalla: original }
  return { kalla: original, naringskalla: null }
}
