/**
 * Dagsloggen: morgonregistrering och import. Rena funktioner först, databasanrop sist.
 * Saknat värde är null – aldrig 0.
 */
import { laggTillDagar, type Datum } from '../lib/datum'
import type { Radformatrad } from '../lib/radformat'
import { angra, tillampa, type Andring } from '../plan/andringar'
import type { StadigDatabas } from './databas'
import type { Dagslogg } from './typer'

export type Dagsloggfalt = Omit<Dagslogg, 'datum' | 'skapad' | 'andrad'>

/**
 * Morgonregistreringens två datum. *I morse* (vikt, sömn) gäller i dag.
 * *I går* (steg, energi, hunger, mättnad, följsamhet, kommentar) gäller gårdagen.
 */
export function morgonDatum(idag: Datum): { imorse: Datum; igar: Datum } {
  return { imorse: idag, igar: laggTillDagar(idag, -1) }
}

export const IMORSE_FALT = ['vikt', 'sovnTimmar', 'sovnKvalitet'] as const
export const IGAR_FALT = ['steg', 'stegStatus', 'energi', 'hunger', 'mattnad', 'foljsamhet', 'kommentar'] as const

export function tomDagslogg(datum: Datum, nu: string): Dagslogg {
  return {
    datum,
    skapad: nu,
    andrad: nu,
    vikt: null,
    steg: null,
    stegStatus: 'uppmatt',
    sovnTimmar: null,
    sovnKvalitet: null,
    energi: null,
    hunger: null,
    mattnad: null,
    foljsamhet: null,
    kommentar: null,
  }
}

/** Sant om dagsloggen inte har något känt värde. */
export function arTom(logg: Dagslogg): boolean {
  return (
    logg.vikt === null &&
    logg.steg === null &&
    logg.sovnTimmar === null &&
    logg.sovnKvalitet === null &&
    logg.energi === null &&
    logg.hunger === null &&
    logg.mattnad === null &&
    logg.foljsamhet === null &&
    (logg.kommentar === null || logg.kommentar.trim() === '')
  )
}

/** Sätter de angivna fälten. Fält som inte anges lämnas orörda. Utan ändring returneras samma objekt. */
export function sammanfogaDagslogg(
  befintlig: Dagslogg | undefined,
  datum: Datum,
  andringar: Partial<Dagsloggfalt>,
  nu: string,
): Dagslogg {
  const bas = befintlig ?? tomDagslogg(datum, nu)
  const resultat: Dagslogg = { ...bas, datum }
  for (const [nyckel, varde] of Object.entries(andringar)) {
    if (varde !== undefined) (resultat as unknown as Record<string, unknown>)[nyckel] = varde
  }
  const andrad = (Object.keys(andringar) as (keyof Dagsloggfalt)[]).some(
    (k) => andringar[k] !== undefined && andringar[k] !== bas[k],
  )
  if (befintlig && !andrad) return befintlig
  return { ...resultat, andrad: nu }
}

export interface Lagringsandring {
  datum: Datum
  /** Posten före ändringen, för ångra. undefined = fanns inte. */
  fore: Dagslogg | undefined
  /** Posten efter ändringen. null = ska tas bort (tom post). */
  efter: Dagslogg | null
}

/** Ändringen för en dag. null om inget ändras. En post som blir helt tom tas bort. */
export function byggDagsandring(
  datum: Datum,
  fore: Dagslogg | undefined,
  falt: Partial<Dagsloggfalt>,
  nu: string,
): Lagringsandring | null {
  const efter = sammanfogaDagslogg(fore, datum, falt, nu)
  if (arTom(efter)) return fore ? { datum, fore, efter: null } : null
  return efter === fore ? null : { datum, fore, efter }
}

/**
 * Bygger ändringarna för en morgonregistrering. Fälten delas på dagens och gårdagens datum.
 * En post som blir helt tom sparas inte.
 */
export function byggMorgonregistrering(
  idag: Datum,
  befintligIdag: Dagslogg | undefined,
  befintligIgar: Dagslogg | undefined,
  falt: Partial<Dagsloggfalt>,
  nu: string,
): Lagringsandring[] {
  const { imorse, igar } = morgonDatum(idag)
  const valj = (nycklar: readonly (keyof Dagsloggfalt)[]) =>
    Object.fromEntries(nycklar.filter((k) => k in falt).map((k) => [k, falt[k]])) as Partial<Dagsloggfalt>
  return [
    byggDagsandring(imorse, befintligIdag, valj(IMORSE_FALT), nu),
    byggDagsandring(igar, befintligIgar, valj(IGAR_FALT), nu),
  ].filter((a): a is Lagringsandring => a !== null)
}

/* ---------- Import ---------- */

export type Importgrupp = 'laggsTill' | 'andras' | 'hoppasOver'

export interface Importpost {
  rad: Radformatrad
  grupp: Importgrupp
  /** Fält som är tomma i appen och fylls i. */
  tillagg: Partial<Pick<Dagslogg, 'vikt' | 'steg'>>
  /** Fält som har ett annat värde i appen. Skrivs bara över efter bekräftelse. */
  andringar: { falt: 'vikt' | 'steg'; fran: number; till: number }[]
}

/**
 * Jämför importerade rader med befintliga dagsloggar (IMPORTFORMAT.md, avsnitt 8):
 * tomma fält fylls i, fält med annat värde ändras bara efter bekräftelse, lika värden hoppas över.
 * Ett tomt fält i importen ändrar aldrig något.
 */
export function planeraDagsloggimport(
  befintliga: ReadonlyMap<Datum, Dagslogg>,
  rader: readonly Radformatrad[],
): Importpost[] {
  return rader.map((rad) => {
    const fore = befintliga.get(rad.datum)
    const tillagg: Importpost['tillagg'] = {}
    const andringar: Importpost['andringar'] = []
    for (const falt of ['vikt', 'steg'] as const) {
      const nytt = rad[falt]
      if (nytt === null) continue
      const gammalt = fore?.[falt] ?? null
      if (gammalt === null) tillagg[falt] = nytt
      else if (gammalt !== nytt) andringar.push({ falt, fran: gammalt, till: nytt })
    }
    const grupp: Importgrupp =
      andringar.length > 0 ? 'andras' : Object.keys(tillagg).length > 0 ? 'laggsTill' : 'hoppasOver'
    return { rad, grupp, tillagg, andringar }
  })
}

/** Posterna som ska sparas. Utan `skrivOver` fylls bara tomma fält i. */
export function tillampaDagsloggimport(
  befintliga: ReadonlyMap<Datum, Dagslogg>,
  plan: readonly Importpost[],
  skrivOver: boolean,
  nu: string,
): Dagslogg[] {
  const resultat: Dagslogg[] = []
  for (const post of plan) {
    const falt: Partial<Dagsloggfalt> = { ...post.tillagg }
    if (skrivOver) for (const a of post.andringar) falt[a.falt] = a.till
    if (Object.keys(falt).length === 0) continue
    if (falt.steg !== undefined) falt.stegStatus = 'uppmatt'
    resultat.push(sammanfogaDagslogg(befintliga.get(post.rad.datum), post.rad.datum, falt, nu))
  }
  return resultat
}

/* ---------- Databas ---------- */

/** Dagsloggens ändringar i det gemensamma formatet för ångra (src/plan/andringar.ts). */
export function tillAndringar(andringar: readonly Lagringsandring[]): Andring[] {
  return andringar.map((a) => ({ tabell: 'dagslogg', nyckel: a.datum, fore: a.fore, efter: a.efter ?? undefined }))
}

/** Sparar ändringarna i en transaktion. */
export async function sparaAndringar(db: StadigDatabas, andringar: readonly Lagringsandring[]): Promise<void> {
  await tillampa(db, tillAndringar(andringar))
}

/** Ångrar ändringar: allt återgår till hur det var före. */
export async function angraAndringar(db: StadigDatabas, andringar: readonly Lagringsandring[]): Promise<void> {
  await angra(db, tillAndringar(andringar))
}

export async function importeraDagsloggar(
  db: StadigDatabas,
  plan: readonly Importpost[],
  skrivOver: boolean,
  nu: string,
): Promise<number> {
  return db.transaction('rw', db.dagslogg, async () => {
    const befintliga = new Map((await db.dagslogg.bulkGet(plan.map((p) => p.rad.datum))).flatMap((d) => (d ? [[d.datum, d] as const] : [])))
    const poster = tillampaDagsloggimport(befintliga, plan, skrivOver, nu)
    await db.dagslogg.bulkPut(poster)
    return poster.length
  })
}
