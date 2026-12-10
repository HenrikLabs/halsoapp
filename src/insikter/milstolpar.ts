/**
 * Milstolpar (INSIKTER 4.9). Stillsamma och sakliga. Allt härleds ur historiken – inget sparas.
 * Kontinuiteten är kumulativ, aldrig i följd, så det finns inga streaks som bryts. Rena funktioner.
 */
import type { Dagslogg, FysisktTest, Pass } from '../db/typer'
import { isoVecka, laggTillDagar, veckansMandag, type Datum } from '../lib/datum'
import { formateraDecimal, formateraHeltal, formateraVikt } from '../lib/tal'
import type { Trendpunkt } from '../lib/vikt'
import { TESTTYPER } from '../traning/statistik'
import { KONTINUITET_MILSTOLPAR, MILSTOLPE_MIN_TIDIGARE, MILSTOLPE_VIKT_STEG_KG, STEGVECKA_MIN_DAGAR } from './konstanter'
import { medel } from './statistik'

export type Milstolpssort = 'vikt' | 'kontinuitet' | 'kapacitet'

export interface Milstolpe {
  id: string
  datum: Datum
  sort: Milstolpssort
  text: string
}

export interface Milstolpsunderlag {
  /** Trendserien med alla vägningar. */
  serie: readonly Trendpunkt[]
  /** Målvikten som gäller nu, eller null. */
  malvikt: number | null
  dagsloggar: readonly Pick<Dagslogg, 'datum' | 'vikt' | 'steg'>[]
  pass: readonly Pass[]
  tester: readonly FysisktTest[]
}

const PASSNAMN: Record<Pass['typ'], string> = {
  promenad: 'promenad',
  kroppsvikt: 'kroppsviktspass',
  styrka: 'styrkepass',
  kondition: 'konditionspass',
  simning: 'simning',
  annat: 'pass',
}

/** Alla milstolpar till och med `idag`, senaste först. */
export function milstolpar(u: Milstolpsunderlag, idag: Datum): Milstolpe[] {
  const ut: Milstolpe[] = []
  const serie = u.serie.filter((p) => p.datum <= idag)

  // Vikt: trenden under en ny hel 5 kg (lägre än där den började), och målvikten nådd.
  const forsta = serie[0]
  if (forsta) {
    let niva = Math.floor(forsta.trend / MILSTOLPE_VIKT_STEG_KG) * MILSTOLPE_VIKT_STEG_KG
    if (niva === forsta.trend) niva -= MILSTOLPE_VIKT_STEG_KG
    let malNatt = u.malvikt !== null && forsta.trend <= u.malvikt
    for (const p of serie) {
      while (p.trend < niva) {
        ut.push({ id: `vikt:${niva}`, datum: p.datum, sort: 'vikt', text: `Trenden är under ${formateraHeltal(niva)} kg för första gången.` })
        niva -= MILSTOLPE_VIKT_STEG_KG
      }
      if (!malNatt && u.malvikt !== null && p.trend <= u.malvikt) {
        malNatt = true
        ut.push({ id: `malvikt:${u.malvikt}`, datum: p.datum, sort: 'vikt', text: `Trenden har nått målvikten ${formateraVikt(u.malvikt)} kg.` })
      }
    }
  }

  // Kontinuitet: totalt antal dagar med vikt.
  const vagningsdagar = [...new Set(u.dagsloggar.filter((d) => d.vikt !== null && d.datum <= idag).map((d) => d.datum))].sort()
  for (const antal of KONTINUITET_MILSTOLPAR) {
    const datum = vagningsdagar[antal - 1]
    if (datum) ut.push({ id: `kontinuitet:${antal}`, datum, sort: 'kontinuitet', text: `Vikt registrerad ${formateraHeltal(antal)} dagar totalt.` })
  }

  // Kapacitet: bästa stegvecka (hela veckor med minst 4 dagar med steg).
  const veckor = new Map<Datum, number[]>()
  for (const d of u.dagsloggar) {
    if (d.steg === null || d.datum > idag) continue
    const m = veckansMandag(d.datum)
    if (laggTillDagar(m, 6) > idag) continue
    veckor.set(m, [...(veckor.get(m) ?? []), d.steg])
  }
  let basta: number | null = null
  let tidigare = 0
  for (const [mandag, steg] of [...veckor.entries()].sort(([a], [b]) => a.localeCompare(b))) {
    if (steg.length < STEGVECKA_MIN_DAGAR) continue
    const snitt = medel(steg) as number
    if (basta !== null && snitt > basta && tidigare >= MILSTOLPE_MIN_TIDIGARE) {
      ut.push({
        id: `stegvecka:${mandag}`,
        datum: laggTillDagar(mandag, 6),
        sort: 'kapacitet',
        text: `Nytt bästa stegsnitt för en vecka: ${formateraHeltal(Math.round(snitt / 100) * 100)} steg per dag (vecka ${isoVecka(mandag).vecka}).`,
      })
    }
    basta = basta === null ? snitt : Math.max(basta, snitt)
    tidigare++
  }

  // Kapacitet: förbättrat fysiskt test (bara testtyper med känd riktning).
  for (const [typ, beskrivning] of Object.entries(TESTTYPER) as [keyof typeof TESTTYPER, (typeof TESTTYPER)[keyof typeof TESTTYPER]][]) {
    const serieTest = u.tester.filter((t) => t.typ === typ && t.datum <= idag).sort((a, b) => a.datum.localeCompare(b.datum) || a.skapad.localeCompare(b.skapad))
    let bast: number | null = null
    for (const t of serieTest) {
      const battre = bast !== null && (beskrivning.hogreArBattre ? t.varde > bast : t.varde < bast)
      if (battre && bast !== null) {
        ut.push({
          id: `test:${t.id}`,
          datum: t.datum,
          sort: 'kapacitet',
          text: `Nytt bästa resultat: ${beskrivning.namn} ${formateraDecimal(t.varde, Number.isInteger(t.varde) ? 0 : 1)} ${beskrivning.enhet} (tidigare ${formateraDecimal(bast, Number.isInteger(bast) ? 0 : 1)}).`,
        })
      }
      bast = bast === null ? t.varde : beskrivning.hogreArBattre ? Math.max(bast, t.varde) : Math.min(bast, t.varde)
    }
  }

  // Kapacitet: nytt längsta pass.
  const pass = u.pass
    .filter((p) => p.status === 'genomford' && p.varaktighetMin !== null && p.datum <= idag)
    .sort((a, b) => a.datum.localeCompare(b.datum) || a.skapad.localeCompare(b.skapad))
  let langst: number | null = null
  let antalPass = 0
  for (const p of pass) {
    const min = p.varaktighetMin as number
    if (langst !== null && min > langst && antalPass >= MILSTOLPE_MIN_TIDIGARE) {
      ut.push({ id: `pass:${p.id}`, datum: p.datum, sort: 'kapacitet', text: `Nytt längsta pass: ${formateraHeltal(min)} min ${PASSNAMN[p.typ]}.` })
    }
    langst = langst === null ? min : Math.max(langst, min)
    antalPass++
  }

  return ut.sort((a, b) => b.datum.localeCompare(a.datum) || a.id.localeCompare(b.id))
}

/** Milstolpar med datum i perioden. */
export function milstolparI(lista: readonly Milstolpe[], fran: Datum, till: Datum): Milstolpe[] {
  return lista.filter((m) => m.datum >= fran && m.datum <= till)
}
