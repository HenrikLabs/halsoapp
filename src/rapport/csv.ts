/**
 * Export av historik som CSV för svenska kalkylprogram (Excel, Google Kalkylark):
 * semikolon mellan fälten, decimalkomma, UTF-8 med BOM och CRLF-radslut.
 * Saknat värde = tom cell, aldrig 0. Rena funktioner.
 */
import { mattnamn } from '../db/kroppsmatt'
import type { Dagslogg, Dagstagg, Kroppsmatt, Pass } from '../db/typer'
import { isoVecka, laggTillDagar, type Datum } from '../lib/datum'
import { trendserie, trendVid, viktmatningar } from '../lib/vikt'
import type { Planlage } from '../plan/andringar'
import { dagkvalitet } from '../plan/datakvalitet'
import { dagsnaring } from '../plan/naring'
import { STANDARD_TAGGREGLER, taggarPa, taggtext, type Taggregler } from '../plan/taggar'
import { sorteraPass } from '../traning/pass'

const BOM = '\uFEFF'
const RADSLUT = '\r\n'

export type Cell = string | number | null

/** Ett tal med decimalkomma och utan tusentalsavgränsning. */
function tal(v: number | null, decimaler: number): string {
  if (v === null || !Number.isFinite(v)) return ''
  return v.toFixed(decimaler).replace('.', ',')
}

/** Citerar en cell vid behov och skyddar mot formler (= + - @ först i texten). */
export function csvCell(v: Cell): string {
  if (v === null) return ''
  let text = String(v)
  if (typeof v === 'string' && /^[=+\-@\t\r]/.test(text)) text = `'${text}`
  return /[;"\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

export function csvText(rubriker: readonly string[], rader: readonly (readonly Cell[])[]): string {
  return BOM + [rubriker, ...rader].map((r) => r.map(csvCell).join(';')).join(RADSLUT) + RADSLUT
}

export const DAGKOLUMNER = [
  'datum',
  'vecka',
  'vikt_kg',
  'trendvikt_kg',
  'steg',
  'steg_status',
  'somn_timmar',
  'somn_kvalitet_1_5',
  'energi_1_5',
  'hunger_1_5',
  'mattnad_1_5',
  'foljde_kostplan',
  'kcal_kant',
  'kcal_uppskattat',
  'protein_kant_g',
  'protein_uppskattat_g',
  'maltider_utan_naring',
  'maltider_ej_bekraftade',
  'extra_kcal',
  'alkohol_drycker',
  'alkohol_standardglas',
  'alkohol_kcal',
  'taggar',
  'datakvalitet',
  'kommentar',
] as const

/**
 * En rad per dag från första till sista dagen med registrering (dagslogg, ätna måltider eller extra),
 * dock längst till och med i dag. Dagar utan något blir rader med tomma celler – luckan syns.
 * Extra och alkohol är tomma när inget registrerats. Datakvalitet: komplett, delvis eller bortraknad.
 */
export function historikCsv(
  dagsloggar: readonly Dagslogg[],
  lage: Planlage,
  idag: Datum,
  taggar: readonly Dagstagg[] = [],
  regler: Taggregler = STANDARD_TAGGREGLER,
): string {
  const registrerade = [
    ...dagsloggar.map((l) => l.datum),
    ...lage.maltider.filter((m) => m.status !== 'planerad').map((m) => m.datum),
    ...lage.extra.map((e) => e.datum),
  ].filter((d) => d <= idag)
  if (registrerade.length === 0) return csvText(DAGKOLUMNER, [])
  registrerade.sort()
  const forsta = registrerade[0] as Datum
  const sista = registrerade.at(-1) as Datum

  const serie = trendserie(viktmatningar(dagsloggar))
  const forstaVagning = serie[0]?.datum ?? null
  const loggar = new Map(dagsloggar.map((l) => [l.datum, l]))

  const rader: Cell[][] = []
  for (let dag = forsta; dag <= sista; dag = laggTillDagar(dag, 1)) {
    const l = loggar.get(dag)
    const n = dagsnaring(lage, dag)
    const v = isoVecka(dag)
    const harMaltider = n.kant.antal + n.uppskattat.antal + n.saknas + n.planerat.antal + n.planerat.saknas > 0
    rader.push([
      dag,
      `${v.ar}-V${String(v.vecka).padStart(2, '0')}`,
      tal(l?.vikt ?? null, 1),
      tal(forstaVagning !== null && dag >= forstaVagning ? trendVid(serie, dag) : null, 1),
      l?.steg ?? null,
      l?.steg != null ? l.stegStatus : null,
      tal(l?.sovnTimmar ?? null, 1),
      l?.sovnKvalitet ?? null,
      l?.energi ?? null,
      l?.hunger ?? null,
      l?.mattnad ?? null,
      l?.foljsamhet ?? null,
      n.kant.antal > 0 ? Math.round(n.kant.kcal) : null,
      n.uppskattat.antal > 0 ? Math.round(n.uppskattat.kcal) : null,
      n.kant.antal > n.kant.proteinOkant ? Math.round(n.kant.protein) : null,
      n.uppskattat.antal > n.uppskattat.proteinOkant ? Math.round(n.uppskattat.protein) : null,
      harMaltider ? n.saknas : null,
      harMaltider ? n.planerat.antal + n.planerat.saknas : null,
      n.extra.antal > 0 ? Math.round(n.extra.kcal) : null,
      n.alkohol.antal > 0 ? n.alkohol.antal : null,
      n.alkohol.antal > 0 ? tal(n.alkohol.standardglas, 1) : null,
      n.alkohol.antal > 0 ? Math.round(n.alkohol.kcal) : null,
      taggarPa(taggar, dag).map(taggtext).join(', ') || null,
      dagkvalitet({ lage, dagsloggar, taggar, regler }, dag, idag).status,
      l?.kommentar ?? null,
    ])
  }
  return csvText(DAGKOLUMNER, rader)
}

export const MATTKOLUMNER = ['datum', 'matt', 'cm'] as const

export function kroppsmattCsv(matt: readonly Kroppsmatt[]): string {
  const sorterade = [...matt].sort((a, b) => a.datum.localeCompare(b.datum) || mattnamn(a).localeCompare(mattnamn(b), 'sv'))
  return csvText(
    MATTKOLUMNER,
    sorterade.map((m) => [m.datum, mattnamn(m), tal(m.cm, 1)]),
  )
}

export const TRANINGSKOLUMNER = [
  'datum',
  'vecka',
  'typ',
  'namn',
  'status',
  'kalla',
  'minuter',
  'distans_km',
  'langder',
  'bassang_m',
  'anstrangning_1_5',
  'anteckning',
] as const

/**
 * En rad per pass (planerade, genomförda och de som inte blev av), äldst först.
 * Distansen står i km för alla typer – för simning räknad som längder × bassäng.
 */
export function traningCsv(pass: readonly Pass[]): string {
  return csvText(
    TRANINGSKOLUMNER,
    sorteraPass(pass).map((p) => {
      const v = isoVecka(p.datum)
      return [
        p.datum,
        `${v.ar}-V${String(v.vecka).padStart(2, '0')}`,
        p.typ,
        p.namn,
        p.status,
        p.kalla,
        p.varaktighetMin,
        tal(p.distansKm, 3).replace(/,?0+$/, ''),
        p.simning?.langder ?? null,
        p.simning?.bassangM ?? null,
        p.anstrangning,
        p.anteckning,
      ]
    }),
  )
}
