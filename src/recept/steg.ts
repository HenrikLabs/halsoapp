/** Kokläget: vilka ingredienser som nämns i ett steg. Ren funktion. */
import type { Ingrediens } from '../db/typer'
import { sokform } from './sok'

function gemensamtPrefix(a: string, b: string): number {
  let i = 0
  while (i < a.length && i < b.length && a[i] === b[i]) i++
  return i
}

/** Bestämd form och plural tas bort: ”grädden” → ”grädde”, ”löken” → ”lök”. */
const ANDELSER = ['arna', 'erna', 'orna', 'na', 'en', 'et', 'n', 't']

function stammar(ord: string): string[] {
  return [ord, ...ANDELSER.filter((a) => ord.endsWith(a)).map((a) => ord.slice(0, -a.length))]
}

/** Sant om ett ord i steget pekar på ingrediensordet (”potatisen” → potatis, ”grädden” → grädde, ”osten” → ost). */
function ordMatchar(ingrediensord: string, stegord: string): boolean {
  if (stegord.length < 3) return false
  if (stegord.startsWith(ingrediensord)) return stegord.length <= ingrediensord.length + 4 || ingrediensord.length >= 5
  if (ingrediensord.startsWith(stegord)) return stegord.length >= 5
  if (gemensamtPrefix(ingrediensord, stegord) >= 6) return true
  // Sammansatta ord: ”matlagningsgrädde” nämns som ”grädden”.
  return stammar(stegord).some((s) => s.length >= 4 && ingrediensord.endsWith(s))
}

/** Ingredienserna som nämns i steget, i receptets ordning. */
export function ingredienserISteg<T extends Pick<Ingrediens, 'namn'>>(steg: string, ingredienser: readonly T[]): T[] {
  const stegord = sokform(steg).split(' ')
  return ingredienser.filter((i) => {
    const ord = sokform(i.namn)
      .split(' ')
      .filter((o) => o.length >= 3 && !/^\d+$/.test(o))
    return ord.some((o) => stegord.some((s) => ordMatchar(o, s)))
  })
}
