/** Kokläget: vilka ingredienser som nämns i ett steg, och vilka mängder som kan visas där. Rena funktioner. */
import type { Ingrediens, Recept } from '../db/typer'
import { tolkaEnhet } from './enhet'
import { skalaIngredienser } from './skalning'
import { sokform } from './sok'

function gemensamtPrefix(a: string, b: string): number {
  let i = 0
  while (i < a.length && i < b.length && a[i] === b[i]) i++
  return i
}

/** Böjningsändelser: bestämd form, plural och -a (”salta”). ”löken” = lök + en, ”tomaterna” = tomater + na. */
const ANDELSER = ['arna', 'erna', 'orna', 'na', 'en', 'et', 'er', 'ar', 'or', 'n', 't', 'a']

function stammar(ord: string): string[] {
  return [ord, ...ANDELSER.filter((a) => ord.endsWith(a)).map((a) => ord.slice(0, -a.length))]
}

/** Ett ord är det andra med en böjningsändelse: ”tomaten” och ”tomat”, ”tomat” och ”tomater”. */
function bojning(a: string, b: string): boolean {
  const [kort, lang] = a.length <= b.length ? [a, b] : [b, a]
  return lang.startsWith(kort) && ANDELSER.includes(lang.slice(kort.length))
}

/** Del av ett ord (sammansättning): ”kycklingen” → kycklingfilé, ”grädden” → matlagningsgrädde. */
function delAvOrd(ingrediensord: string, stegord: string): boolean {
  if (stegord.startsWith(ingrediensord)) return stegord.length <= ingrediensord.length + 4 || ingrediensord.length >= 5
  if (ingrediensord.startsWith(stegord)) return stegord.length >= 5
  if (gemensamtPrefix(ingrediensord, stegord) >= 6) return true
  return stammar(stegord).some((s) => s.length >= 4 && ingrediensord.endsWith(s))
}

/** Hur väl ordet i steget pekar på ingrediensordet: 1 samma ord, 2 böjt, 3 del av ord, null inte alls. */
function niva(ingrediensord: string, stegord: string): 1 | 2 | 3 | null {
  if (stegord.length < 3) return null
  if (stegord === ingrediensord) return 1
  if (bojning(ingrediensord, stegord)) return 2
  if (delAvOrd(ingrediensord, stegord)) return 3
  return null
}

function ingrediensord(namn: string): string[] {
  return sokform(namn)
    .split(' ')
    .filter((o) => o.length >= 3 && !/^\d+$/.test(o))
}

/**
 * Index för ingredienserna som nämns i steget, i receptets ordning.
 * 1. Ett namn med flera ord som står i följd i steget (”de krossade tomaterna”) tar de orden.
 * 2. Varje annat ord i steget kopplas till ingredienserna med samma ord, annars samma ord böjt.
 * 3. Bara om inget helt ord passar får en del av ett ord kopplas, och bara om en enda ingrediens passar.
 * Så kopplar ”tomat” aldrig in både tomatpuré och krossade tomater.
 */
function kopplingar(steg: string, namn: readonly string[]): number[] {
  const stegord = sokform(steg).split(' ')
  const ord = namn.map(ingrediensord)
  const valda = new Set<number>()
  const tagna = new Set<number>()

  ord.forEach((io, index) => {
    if (io.length < 2) return
    for (let start = 0; start + io.length <= stegord.length; start++) {
      const traff = io.every((o, j) => {
        const n = niva(o, stegord[start + j] ?? '')
        return n !== null && n <= 2
      })
      if (traff) {
        valda.add(index)
        for (let j = 0; j < io.length; j++) tagna.add(start + j)
      }
    }
  })

  stegord.forEach((s, plats) => {
    if (tagna.has(plats)) return
    const basta = ord.map((io) => Math.min(...io.map((o) => niva(o, s) ?? 9)))
    const lagst = Math.min(...basta)
    const kandidater = basta.flatMap((n, index) => (n === lagst ? [index] : []))
    if (lagst <= 2 || (lagst === 3 && kandidater.length === 1)) for (const index of kandidater) valda.add(index)
  })

  return [...valda].sort((a, b) => a - b)
}

/** Ingredienserna som nämns i steget, i receptets ordning. */
export function ingredienserISteg<T extends Pick<Ingrediens, 'namn'>>(steg: string, ingredienser: readonly T[]): T[] {
  return kopplingar(
    steg,
    ingredienser.map((i) => i.namn),
  ).flatMap((index) => {
    const i = ingredienser[index]
    return i ? [i] : []
  })
}

/** Ett tal följt av en måttenhet (”17 g”, ”1,5 dl”, ”½ tsk”). Temperatur och tid räknas inte. */
const MANGD_I_TEXT = /(\d+(?:[.,]\d+)?|[¼½¾⅓⅔])\s*([a-zA-ZåäöÅÄÖ]+\.?)/g

/** Sant om texten anger en mängd med enhet, som bara gäller grundreceptet när antalet ändras. */
export function harMangdITexten(text: string): boolean {
  return [...text.matchAll(MANGD_I_TEXT)].some((m) => tolkaEnhet(m[2] ?? '') !== null)
}

export interface Stegrad {
  /** Ingrediensen med mängden skalad till valt antal portioner. */
  ingrediens: Ingrediens
  /**
   * Ingrediensen nämns i flera steg. Hur mängden fördelas på stegen är okänt, så mängden visas som
   * ”Totalt i receptet” och inte som stegets.
   */
  totalt: boolean
}

export interface Steginfo {
  /** Instruktionen exakt som i receptet. Siffror i den ändras aldrig. */
  text: string
  ingredienser: Stegrad[]
  /** Antalet är ändrat och texten anger mängder: de gäller grundreceptet. */
  gallerGrundrecept: boolean
}

/** Stegen i kokläget med ingredienser och mängder för valt antal portioner (K2). */
export function stegetsIngredienser(recept: Pick<Recept, 'ingredienser' | 'instruktioner' | 'portioner'>, portioner: number): Steginfo[] {
  const skalade = skalaIngredienser(recept.ingredienser, recept.portioner, portioner)
  const namn = recept.ingredienser.map((i) => i.namn)
  const perSteg = recept.instruktioner.map((text) => kopplingar(text, namn))
  const antalSteg = new Map<number, number>()
  for (const index of perSteg.flat()) antalSteg.set(index, (antalSteg.get(index) ?? 0) + 1)
  const skalat = portioner !== recept.portioner
  return recept.instruktioner.map((text, s) => ({
    text,
    ingredienser: (perSteg[s] ?? []).flatMap((index) => {
      const ingrediens = skalade[index]
      return ingrediens ? [{ ingrediens, totalt: (antalSteg.get(index) ?? 0) > 1 }] : []
    }),
    gallerGrundrecept: skalat && harMangdITexten(text),
  }))
}
