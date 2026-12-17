/**
 * Matchning av bildfiler mot recept via filnamnet. Först mot receptets bildfil
 * (”kycklinggratang.jpg”), sedan mot receptets namn som reserv (”Kycklinggratäng”).
 * Ren funktion. Resultatet visas alltid för användaren innan något sparas. Se docs/BILDER.md.
 */
import { andelse, stam, utanMapp } from './bildfil'
import { kompakt, sokform } from './sok'

/** Det som matchningen behöver veta om ett recept. */
export interface Matchningsrecept {
  id: string
  namn: string
  bildfil?: string | null
}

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
  /** Hur receptet hittades: via bildfil eller via receptets namn. null = ingen träff. */
  via: 'bildfil' | 'namn' | null
  /** Notis när bildfilen nästan stämde, t.ex. annan filändelse. */
  notis: string | null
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

/** Filnamnets stam för jämförelse med bildfil: gemener, utan mapp, ändelse och ”(1)”/” 1” från dubbletter i telefonen. */
function bildfilsstam(filnamn: string): string {
  return stam(filnamn)
    .toLowerCase()
    .replace(/\s*\(\d+\)$/, '')
    .trim()
}

/**
 * Steg 1: bildfil. Exakt samma filnamn (versaler spelar ingen roll) → säker träff.
 * Samma namn med annan ändelse (”.jpeg”, ”.png”) eller med ”(1)” efter → också säker, med en notis.
 */
function matchaBildfil(filnamn: string, recept: readonly Matchningsrecept[]): { id: string; notis: string | null }[] {
  const fil = utanMapp(filnamn).toLowerCase()
  const exakta = recept.filter((r) => r.bildfil && r.bildfil.trim().toLowerCase() === fil)
  if (exakta.length > 0) return exakta.map((r) => ({ id: r.id, notis: null }))
  const filStam = bildfilsstam(filnamn)
  if (filStam === '') return []
  return recept
    .filter((r) => r.bildfil && bildfilsstam(r.bildfil.trim()) === filStam)
    .map((r) => {
      const vantad = andelse(r.bildfil as string)
      const faktisk = andelse(filnamn)
      const notis = vantad !== faktisk ? `Receptets bildfil är ${r.bildfil} – filen heter ${utanMapp(filnamn)}.` : `Receptets bildfil är ${r.bildfil}.`
      return { id: r.id, notis }
    })
}

/** Matchar ett filnamn mot recepten: först bildfil, sedan receptets namn. */
export function matchaFilnamn(filnamn: string, recept: readonly Matchningsrecept[]): Omit<Bildmatchning, 'sammaReceptSom'> {
  const ingen = { filnamn, status: 'ingen' as const, receptId: null, kandidater: [], via: null, notis: null }
  const viaBildfil = matchaBildfil(filnamn, recept)
  if (viaBildfil.length === 1) {
    const [t] = viaBildfil as [{ id: string; notis: string | null }]
    return { filnamn, status: 'saker', receptId: t.id, kandidater: [t.id], via: 'bildfil', notis: t.notis }
  }
  if (viaBildfil.length > 1) {
    return { filnamn, status: 'flera', receptId: null, kandidater: viaBildfil.map((t) => t.id).slice(0, 5), via: 'bildfil', notis: 'Flera recept har samma bildfil.' }
  }
  const fil = rensaFilnamn(filnamn)
  if (fil === '') return ingen
  const poang = poangsatt(fil, recept)
  const [forsta, andra] = poang
  if (!forsta) return ingen
  const kandidater = poang.slice(0, 5).map((p) => p.id)
  if (andra && andra.poang >= forsta.poang - 0.05) return { filnamn, status: 'flera', receptId: null, kandidater, via: 'namn', notis: null }
  return { filnamn, status: forsta.poang === 1 ? 'saker' : 'forslag', receptId: forsta.id, kandidater, via: 'namn', notis: null }
}

/** Matchar alla filnamn. Två bilder till samma recept markeras – bara den första väljs. */
export function matchaBilder(filnamn: readonly string[], recept: readonly Matchningsrecept[]): Bildmatchning[] {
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

/**
 * E1 · S3: är bilden förvald när matchningen visas? Bara en säker träff till ett recept utan foto,
 * och bara den första filen till samma recept. Ett förslag, flera möjliga, en namnkonflikt eller
 * ersättning av ett befintligt foto kräver att användaren själv bockar i.
 */
export function forvaltBildval(m: Pick<Bildmatchning, 'status' | 'receptId' | 'sammaReceptSom'>, harBild: (receptId: string) => boolean): boolean {
  return m.status === 'saker' && m.receptId !== null && m.sammaReceptSom === null && !harBild(m.receptId)
}
