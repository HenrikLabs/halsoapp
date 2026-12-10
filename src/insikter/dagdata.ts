/**
 * Dagserien för insikterna: allt algoritmerna behöver per dag, räknat en gång och indexerat per
 * datum. Samma regler som datakvaliteten (src/plan/datakvalitet.ts) och rapporten. Rena funktioner.
 */
import type { Dagslogg, Dagstagg, Extra, Maltid } from '../db/typer'
import { laggTillDagar, type Datum } from '../lib/datum'
import type { Planlage } from '../plan/andringar'
import { kontrolleraIntag, type Dagstatus } from '../plan/datakvalitet'
import type { Extrasumma } from '../plan/extra'
import { atetSumma, summera } from '../plan/naring'
import { arBortraknad, type Taggregler } from '../plan/taggar'

export interface Dagsdata {
  datum: Datum
  vikt: number | null
  steg: number | null
  /** null = dagen har inte kommit. */
  status: Dagstatus | null
  bortraknad: boolean
  intagKomplett: boolean
  /** Energi för dagen, bara när intaget är komplett. Annars null – aldrig 0. */
  kcal: number | null
  foljsamhet: Dagslogg['foljsamhet']
  sovnTimmar: number | null
  energi: number | null
  hunger: number | null
  extra: Extrasumma
  alkohol: Extrasumma
}

export interface Dagunderlag {
  lage: Planlage
  dagsloggar: readonly Dagslogg[]
  taggar: readonly Dagstagg[]
  regler: Taggregler
}

function grupperaPaDatum<T extends { datum: Datum }>(poster: readonly T[]): Map<Datum, T[]> {
  const karta = new Map<Datum, T[]>()
  for (const p of poster) {
    const lista = karta.get(p.datum)
    if (lista) lista.push(p)
    else karta.set(p.datum, [p])
  }
  return karta
}

/** Dagarna från och med `fran` till och med `till`. Framtida dagar (efter `idag`) får ingen status. */
export function byggDagdata(u: Dagunderlag, fran: Datum, till: Datum, idag: Datum): Map<Datum, Dagsdata> {
  const maltider = grupperaPaDatum<Maltid>(u.lage.maltider.filter((m) => m.datum >= fran && m.datum <= till))
  const extra = grupperaPaDatum<Extra>(u.lage.extra.filter((e) => e.datum >= fran && e.datum <= till))
  const loggar = new Map(u.dagsloggar.map((d) => [d.datum, d]))
  const resultat = new Map<Datum, Dagsdata>()
  for (let datum = fran; datum <= till; datum = laggTillDagar(datum, 1)) {
    const logg = loggar.get(datum) ?? null
    const dagensMaltider = maltider.get(datum) ?? []
    const dagensExtra = extra.get(datum) ?? []
    const intag = kontrolleraIntag(dagensMaltider, u.lage)
    const summa = summera(dagensMaltider, u.lage, dagensExtra)
    const vikt = logg?.vikt ?? null
    const bortraknad = arBortraknad(u.taggar, datum, u.regler)
    let status: Dagstatus | null = null
    if (datum <= idag) status = bortraknad ? 'bortraknad' : vikt !== null && intag.komplett ? 'komplett' : 'delvis'
    resultat.set(datum, {
      datum,
      vikt,
      steg: logg?.steg ?? null,
      status,
      bortraknad,
      intagKomplett: intag.komplett,
      kcal: intag.komplett ? atetSumma(summa).kcal : null,
      foljsamhet: logg?.foljsamhet ?? null,
      sovnTimmar: logg?.sovnTimmar ?? null,
      energi: logg?.energi ?? null,
      hunger: logg?.hunger ?? null,
      extra: summa.extra,
      alkohol: summa.alkohol,
    })
  }
  return resultat
}

/** Dagarna i perioden, i ordning. Saknade dagar i kartan hoppas över. */
export function dagarI(karta: ReadonlyMap<Datum, Dagsdata>, fran: Datum, till: Datum): Dagsdata[] {
  const lista: Dagsdata[] = []
  for (let datum = fran; datum <= till; datum = laggTillDagar(datum, 1)) {
    const d = karta.get(datum)
    if (d) lista.push(d)
  }
  return lista
}
