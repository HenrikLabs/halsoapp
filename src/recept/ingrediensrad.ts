/**
 * Ingredienser som textrader i redigeraren: ”600 g kycklingfilé, tärnad”.
 * Rena funktioner. Ingenting gissas tyst – det som inte går att tolka syns i förhandsvisningen.
 */
import type { Enhet, Ingrediens } from '../db/typer'
import { formateraDecimal } from '../lib/tal'
import { tolkaEnhet } from './enhet'
import { normaliseraNamn } from './sok'

export interface Ingrediensrad {
  ingrediens: Ingrediens
  varningar: string[]
}

const BRAKTECKEN: Record<string, number> = { '¼': 0.25, '½': 0.5, '¾': 0.75, '⅓': 1 / 3, '⅔': 2 / 3 }

/** Tolkar ett tal: ”600”, ”1,5”, ”1.5”, ”½”, ”1 ½”, ”1½”, ”1/2”. null om det inte är ett tal. */
export function tolkaMangd(text: string): number | null {
  const t = text.trim()
  let m = t.match(/^(\d+)?\s*([¼½¾⅓⅔])$/)
  if (m) return (m[1] ? Number(m[1]) : 0) + (BRAKTECKEN[m[2] ?? ''] ?? 0)
  m = t.match(/^(\d+)\s+(\d+)\/(\d+)$/)
  if (m) return Number(m[3]) > 0 ? Number(m[1]) + Number(m[2]) / Number(m[3]) : null
  m = t.match(/^(\d+)\/(\d+)$/)
  if (m) return Number(m[2]) > 0 ? Number(m[1]) / Number(m[2]) : null
  if (/^\d+([.,]\d+)?$/.test(t)) return Number(t.replace(',', '.'))
  return null
}

/** Mängden först på raden: tal, eventuellt med bråk (”1 ½”). */
const MANGD_FORST = /^(\d+\s+\d+\/\d+|\d+\s*[¼½¾⅓⅔]|[¼½¾⅓⅔]|\d+\/\d+|\d+(?:[.,]\d+)?)(?=\s|$|[a-zA-ZåäöÅÄÖ])/

function tomIngrediens(namn: string): Ingrediens {
  return { namn, mangd: null, enhet: null, kategori: null, basvara: false, anteckning: null }
}

/**
 * ”600 g kycklingfilé, tärnad” → mängd 600, enhet g, namn kycklingfilé, anteckning tärnad.
 * ”2 ägg” → 2 st ägg. ”salt” → okänd mängd. ”1–2 st chili” → okänd mängd, texten i anteckningen.
 */
export function tolkaIngrediensrad(rad: string): Ingrediensrad | null {
  const text = rad.trim().replace(/^[-•*]\s*/, '')
  if (text === '') return null
  const varningar: string[] = []
  // Första kommatecknet som inte är ett decimalkomma (”1,5 dl”) skiljer namn från anteckning.
  const komma = text.search(/,(?!\d)|(?<!\d),/)
  const huvud = komma >= 0 ? text.slice(0, komma) : text
  const anteckning = komma >= 0 ? text.slice(komma + 1).trim() || null : null

  const intervall = huvud.trim().match(/^(\d+(?:[.,]\d+)?\s*[-–]\s*\d+(?:[.,]\d+)?)\s+(.+)$/)
  if (intervall) {
    // Intervall som ”1–2 st” – mängden gissas inte utan sparas som anteckning.
    let mangdtext = (intervall[1] ?? '').replace(/\s/g, '')
    let namn = intervall[2] ?? ''
    const f = namn.match(/^(\S+)\s+(.+)$/)
    if (f && tolkaEnhet(f[1] ?? '')) {
      mangdtext += ` ${f[1]}`
      namn = f[2] ?? ''
    }
    varningar.push(`Mängden ”${mangdtext}” är ett intervall och sparas som anteckning.`)
    return {
      ingrediens: { ...tomIngrediens(namn.trim()), anteckning: [mangdtext, anteckning].filter(Boolean).join(', ') },
      varningar,
    }
  }

  const m = huvud.trim().match(MANGD_FORST)
  if (!m) return { ingrediens: { ...tomIngrediens(huvud.trim()), anteckning }, varningar }

  let mangd = tolkaMangd(m[1] ?? '')
  let rest = huvud.trim().slice(m[0].length).trim()
  let enhet: Enhet
  const forstaOrd = rest.match(/^(\S+)\s*(.*)$/)
  const tolkad = forstaOrd ? tolkaEnhet(forstaOrd[1] ?? '') : null
  if (tolkad && forstaOrd) {
    enhet = tolkad.enhet
    if (mangd !== null) mangd *= tolkad.faktor
    if (tolkad.faktor !== 1) varningar.push(`${forstaOrd[1]} är omräknat till ml.`)
    rest = forstaOrd[2]?.trim() ?? ''
  } else {
    enhet = 'st'
  }
  if (rest === '') {
    return { ingrediens: { ...tomIngrediens(huvud.trim()), anteckning }, varningar: ['Raden saknar namn på ingrediensen.'] }
  }
  return { ingrediens: { ...tomIngrediens(rest), mangd, enhet, anteckning }, varningar }
}

/** Mängd för redigering: exakt, med decimalkomma och utan onödiga nollor. */
function mangdText(mangd: number): string {
  return formateraDecimal(Math.round(mangd * 1000) / 1000, 3).replace(/,?0+$/, '').replace(/\s/g, '')
}

/** Ingrediens → textrad. Tolkas tillbaka till samma ingrediens av tolkaIngrediensrad. */
export function ingrediensTillRad(i: Ingrediens): string {
  const delar: string[] = []
  if (i.mangd !== null) delar.push(mangdText(i.mangd))
  if (i.mangd !== null && i.enhet) delar.push(i.enhet)
  delar.push(i.namn)
  return delar.join(' ') + (i.anteckning ? `, ${i.anteckning}` : '')
}

/**
 * Tolkar alla rader. Kategori och basvara hämtas från tidigare ingrediens med samma namn,
 * så att redigering inte tappar dem.
 */
export function tolkaIngredienstext(text: string, tidigare: readonly Ingrediens[] = []): Ingrediensrad[] {
  const karta = new Map(tidigare.map((i) => [normaliseraNamn(i.namn), i]))
  return text
    .split(/\r?\n/)
    .map(tolkaIngrediensrad)
    .filter((r): r is Ingrediensrad => r !== null)
    .map((r) => {
      const gammal = karta.get(normaliseraNamn(r.ingrediens.namn))
      return gammal ? { ...r, ingrediens: { ...r.ingrediens, kategori: gammal.kategori, basvara: gammal.basvara } } : r
    })
}
