/** Portionsskalning och visning av mängder. Rena funktioner. */
import type { Enhet, Ingrediens } from '../db/typer'
import { formateraDecimal } from '../lib/tal'

/** Räknar om mängderna från receptets portioner till önskat antal. Okänd mängd förblir okänd. */
export function skalaIngredienser(ingredienser: readonly Ingrediens[], fran: number, till: number): Ingrediens[] {
  const faktor = fran > 0 ? till / fran : 1
  return ingredienser.map((i) => ({ ...i, mangd: i.mangd === null ? null : i.mangd * faktor }))
}

const BRAK: Record<number, string> = { 0.25: '¼', 0.5: '½', 0.75: '¾' }

/** 1,5 → ”1 ½”, 0,25 → ”¼”. Bara för kvartar. */
function medBrak(varde: number): string {
  const hel = Math.floor(varde)
  const rest = Math.round((varde - hel) * 4) / 4
  if (rest === 1) return String(hel + 1)
  const brak = BRAK[rest]
  if (!brak) return String(hel)
  return hel === 0 ? brak : `${hel} ${brak}`
}

/** Avrundar till närmaste kvart (under 1) eller halva (1 och mer). */
export function avrundaSked(varde: number): number {
  return varde < 1 ? Math.round(varde * 4) / 4 : Math.round(varde * 2) / 2
}

/** Ett tal utan onödiga decimaler: 2,0 → ”2”, 1,25 → ”1,3” (en decimal). */
function kort(varde: number, decimaler: number): string {
  const text = formateraDecimal(varde, decimaler)
  return decimaler > 0 ? text.replace(/,0+$/, '') : text
}

/**
 * Mängd i läsbar form, utan falsk precision:
 * g och ml i hela tal (under 10 med en decimal), kg, l och dl med en decimal,
 * st, msk, tsk och krm i halvor och kvartar.
 */
export function formateraMangd(mangd: number | null, enhet: Enhet | null): string {
  if (mangd === null || !Number.isFinite(mangd)) return ''
  let tal: string
  switch (enhet) {
    case 'g':
    case 'ml':
      tal = mangd < 10 ? kort(mangd, 1) : kort(Math.round(mangd), 0)
      break
    case 'kg':
    case 'l':
    case 'dl':
      tal = mangd < 0.1 ? kort(mangd, 2) : kort(mangd, 1)
      break
    default: {
      const avrundat = avrundaSked(mangd)
      tal = avrundat === 0 ? kort(mangd, 2) : medBrak(avrundat)
    }
  }
  return enhet ? `${tal} ${enhet}` : tal
}
