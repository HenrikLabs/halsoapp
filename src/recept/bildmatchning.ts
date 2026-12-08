/**
 * Matchning av bildfiler mot recept via filnamnet: ”kycklinggratang.jpg” → ”Kycklinggratäng”.
 * Ren funktion. Resultatet visas alltid för användaren innan något sparas.
 */
import { kompakt, sokform } from './sok'

export type Matchningsstatus = 'saker' | 'forslag' | 'flera' | 'ingen'

export interface Bildmatchning {
  filnamn: string
  status: Matchningsstatus
  /** Föreslaget recept. null om inget eller flera är lika troliga. */
  receptId: string | null
  /** Möjliga recept, troligast först. */
  kandidater: string[]
  /** Om ett tidigare filnamn redan matchar samma recept: dess index. */
  sammaReceptSom: number | null
}

/** Filnamnet utan ändelse och brus som ”IMG_”, ”(1)” och ”kopia”, i sökform. */
export function rensaFilnamn(filnamn: string): string {
  const utan = filnamn
    .replace(/^.*[\\/]/, '')
    .replace(/\.[a-z0-9]{2,5}$/i, '')
    .replace(/\(\d+\)/g, ' ')
    .replace(/^(img|image|bild|foto|photo|pxl|screenshot|skarmbild|skärmbild)(?=[-_ \d]|$)/i, ' ')
    .replace(/(^|[-_ ])(kopia|copy)(?=$|[-_ ])/gi, ' ')
  return sokform(utan)
    .split(' ')
    .filter((o) => !/^\d+$/.test(o))
    .join(' ')
}

function ord(text: string): Set<string> {
  return new Set(text.split(' ').filter((o) => o.length >= 3))
}

/** Dice-koefficient på ord: 1 = samma ord. */
function ordlikhet(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0
  let gemensamma = 0
  for (const o of a) if (b.has(o)) gemensamma++
  return (2 * gemensamma) / (a.size + b.size)
}

interface Poang {
  id: string
  poang: number
}

function poangsatt(fil: string, recept: readonly { id: string; namn: string }[]): Poang[] {
  const filKompakt = fil.replace(/ /g, '')
  const filOrd = ord(fil)
  const resultat: Poang[] = []
  for (const r of recept) {
    const namnSok = sokform(r.namn)
    const namn = kompakt(r.namn)
    let poang = 0
    if (namn === filKompakt) poang = 1
    else if (filKompakt.length >= 4 && namn.startsWith(filKompakt)) poang = 0.9
    else if (namn.length >= 5 && filKompakt.includes(namn)) poang = 0.85
    else if (filKompakt.length >= 5 && namn.includes(filKompakt)) poang = 0.8
    else {
      const likhet = ordlikhet(filOrd, ord(namnSok))
      if (likhet >= 0.5) poang = 0.75 * likhet
    }
    if (poang > 0) resultat.push({ id: r.id, poang })
  }
  return resultat.sort((a, b) => b.poang - a.poang)
}

/** Matchar ett filnamn mot recepten. */
export function matchaFilnamn(filnamn: string, recept: readonly { id: string; namn: string }[]): Omit<Bildmatchning, 'sammaReceptSom'> {
  const fil = rensaFilnamn(filnamn)
  const ingen = { filnamn, status: 'ingen' as const, receptId: null, kandidater: [] }
  if (fil === '') return ingen
  const poang = poangsatt(fil, recept)
  const [forsta, andra] = poang
  if (!forsta) return ingen
  const kandidater = poang.slice(0, 5).map((p) => p.id)
  if (andra && andra.poang >= forsta.poang - 0.05) return { filnamn, status: 'flera', receptId: null, kandidater }
  return { filnamn, status: forsta.poang === 1 ? 'saker' : 'forslag', receptId: forsta.id, kandidater }
}

/** Matchar alla filnamn. Två bilder till samma recept markeras – bara den första väljs. */
export function matchaBilder(filnamn: readonly string[], recept: readonly { id: string; namn: string }[]): Bildmatchning[] {
  const forstaFor = new Map<string, number>()
  return filnamn.map((f, index) => {
    const m = matchaFilnamn(f, recept)
    let sammaReceptSom: number | null = null
    if (m.receptId !== null) {
      const tidigare = forstaFor.get(m.receptId)
      if (tidigare === undefined) forstaFor.set(m.receptId, index)
      else sammaReceptSom = tidigare
    }
    return { ...m, sammaReceptSom }
  })
}
