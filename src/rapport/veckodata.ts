/**
 * Veckorapportens innehåll: en ren sammanställning av en ISO-vecka (måndag–söndag).
 * Saknat är alltid null eller räknas som saknat – aldrig 0. Se PRODUKTBRIEF.md 7.10.
 *
 * Morgonregistreringen sparar vikt och sömn på dagens datum (”i morse”), men steg, energi,
 * hunger, mättnad, kostplan och kommentar på gårdagens (”i går”). En dag är därför inte
 * färdigregistrerad förrän morgonen efter – sådant visas som ”väntar”, inte som saknat.
 */
import { aktivtHuvudprogram, arAktivt, jamforMal, naringsmal, programvecka, type Malage, type Malintervall } from '../db/program'
import type { Dagslogg, FysisktTest, Handelse, Mal, Maltid, Maltidstyp, Pass, Program, Recept, Vana, Vanregistrering } from '../db/typer'
import { datumForTidpunkt, isoVecka, laggTillDagar, veckansMandag, veckodag, type Datum } from '../lib/datum'
import { trendforandring, trendserie, trendVid, veckomedel, viktmatningar, stegmedel, type Medel } from '../lib/vikt'
import type { Planlage } from '../plan/andringar'
import { MALTIDSTYPER } from '../plan/maltider'
import { maltidsnaring, summera, type Naringsgrupp, type Naringssumma } from '../plan/naring'
import { sorteraPass } from '../traning/pass'
import { aktivitetsvecka, type Aktivitetsvecka } from '../traning/statistik'
import { stegmalVid } from '../traning/stegmal'
import { vanvecka } from '../traning/vanor'

export interface Rapportindata {
  dagsloggar: readonly Dagslogg[]
  program: readonly Program[]
  lage: Planlage
  handelser: readonly Handelse[]
  recept: readonly Pick<Recept, 'namn' | 'skapad' | 'arExempel'>[]
  /** Träning och vanor (fas 7). Saknas de räknas veckan som utan pass, tester och vanor. */
  pass?: readonly Pass[]
  tester?: readonly FysisktTest[]
  vanor?: readonly Vana[]
  vanregistreringar?: readonly Vanregistrering[]
}

export interface Rapportvana {
  namn: string
  ja: number
  /** Dagar då vanan var aktiv och som kunnat registreras. */
  dagar: number
  registrerade: number
}

export interface Rapporttraning {
  /** Stegmålet som gällde i slutet av veckan. null = inget stegmål. */
  stegmal: number | null
  aktivitet: Aktivitetsvecka
  /** Veckans pass i datumordning (planerade, genomförda och de som inte blev av). */
  pass: Pass[]
  tester: FysisktTest[]
  vanor: Rapportvana[]
}

export interface Rapportmaltid {
  typ: Maltidstyp
  status: Maltid['status']
  namn: string
  grupp: Naringsgrupp
  kcal: number | null
  protein: number | null
  /** Namnet på det som var planerat, när användaren åt något annat. */
  planeratNamn: string | null
}

export interface Rapportdag {
  datum: Datum
  logg: Dagslogg | null
  /** Dagens ”i morse”-fält (vikt, sömn) kan inte finnas än – dagen har inte kommit. */
  vantarImorse: boolean
  /** Dagens ”i går”-fält (steg, energi, hunger, mättnad, kostplan) registreras morgonen efter. */
  vantarIgar: boolean
  maltider: Rapportmaltid[]
  naring: Naringssumma
  /** Alla måltider är bekräftade och har energi, och minst en måltid finns. */
  komplett: boolean
  /** Ätet (känt + uppskattat). null när dagen inte är komplett. */
  kcal: number | null
  /** Protein när dagen är komplett och proteinet känt för alla måltider. */
  protein: number | null
  kcalLage: Malage | null
  proteinLage: Malage | null
}

export interface Rapportjamforelse {
  kompletta: number
  kcalSnitt: number | null
  kcalLage: Malage | null
  proteinDagar: number
  proteinSnitt: number | null
  proteinLage: Malage | null
}

export interface Datakvalitet {
  /** Antal dagar som kunnat registreras (”i morse”-fält / ”i går”-fält). */
  morgondagar: number
  kvallsdagar: number
  vikt: number
  sovn: number
  steg: number
  energi: number
  hunger: number
  mattnad: number
  foljsamhet: number
  maltider: { registrerade: number; kanda: number; uppskattade: number; saknas: number; obekraftade: number; ejAtna: number }
}

export interface Veckorapport {
  mandag: Datum
  sondag: Datum
  idag: Datum
  vecka: { ar: number; vecka: number }
  program: { namn: string; vecka: number | null; ovrigaMal: Mal[] } | null
  utmaningar: string[]
  mal: { kcal: Malintervall | null; protein: Malintervall | null }
  jamforelse: Rapportjamforelse
  vikt: {
    medel: Medel
    forraMedel: Medel
    trend: number | null
    forandring: number | null
  }
  steg: Medel
  traning: Rapporttraning
  dagar: Rapportdag[]
  naring: Naringssumma
  avvikelser: string[]
  forandringar: { datum: Datum; text: string }[]
  kvalitet: Datakvalitet
}

/** Vilken vecka rapporten gäller: på lördag och söndag innevarande vecka, annars förra. */
export function rapportvecka(idag: Datum): Datum {
  const mandag = veckansMandag(idag)
  return veckodag(idag) >= 6 ? mandag : laggTillDagar(mandag, -7)
}

const typordning = (t: Maltidstyp) => MALTIDSTYPER.indexOf(t)

function rapportmaltid(m: Maltid, lage: Planlage): Rapportmaltid {
  const n = maltidsnaring(m, lage)
  return {
    typ: m.typ,
    status: m.status,
    namn: n.namn,
    grupp: n.grupp,
    kcal: n.kcal,
    protein: n.protein,
    planeratNamn: m.planerat ? maltidsnaring({ innehall: m.planerat }, lage).namn : null,
  }
}

function medel(varden: readonly number[]): number | null {
  return varden.length === 0 ? null : varden.reduce((s, v) => s + v, 0) / varden.length
}

/** Steg och vanor gäller ”i går”: dagen i dag är inte färdigregistrerad. */
function samlaTraning(d: Rapportindata, mandag: Datum, sondag: Datum, idag: Datum): Rapporttraning {
  const igar = laggTillDagar(idag, -1)
  const stegmal = (dag: Datum) => stegmalVid(aktivtHuvudprogram([...d.program], dag) ?? null, dag)
  const slut = sondag < igar ? sondag : igar
  const pass = sorteraPass((d.pass ?? []).filter((p) => p.datum >= mandag && p.datum <= sondag))
  const vanor = [...(d.vanor ?? [])]
    .filter((v) => v.aktivFran <= sondag && (v.aktivTill === null || v.aktivTill >= mandag))
    .sort((a, b) => a.ordning - b.ordning)
    .map((v) => {
      const vv = vanvecka(v, d.vanregistreringar ?? [], mandag, slut)
      return { namn: v.namn, ja: vv.ja, dagar: vv.dagar, registrerade: vv.registrerade }
    })
  return {
    stegmal: stegmal(sondag) ?? stegmal(mandag),
    aktivitet: aktivitetsvecka(d.dagsloggar, pass, mandag, slut, stegmal),
    pass,
    tester: (d.tester ?? []).filter((t) => t.datum >= mandag && t.datum <= sondag).sort((a, b) => a.datum.localeCompare(b.datum)),
    vanor,
  }
}

export function samlaVecka(d: Rapportindata, mandag: Datum, idag: Datum): Veckorapport {
  const sondag = laggTillDagar(mandag, 6)
  const datum = Array.from({ length: 7 }, (_, i) => laggTillDagar(mandag, i))
  const iVeckan = (x: Datum | null) => x !== null && x >= mandag && x <= sondag

  const program = aktivtHuvudprogram([...d.program], sondag) ?? aktivtHuvudprogram([...d.program], mandag)
  const mal = naringsmal(program, sondag)

  const dagar: Rapportdag[] = datum.map((dag) => {
    const logg = d.dagsloggar.find((l) => l.datum === dag) ?? null
    const maltider = d.lage.maltider.filter((m) => m.datum === dag).sort((a, b) => typordning(a.typ) - typordning(b.typ))
    const naring = summera(maltider, d.lage)
    const atna = naring.kant.antal + naring.uppskattat.antal
    const komplett = atna > 0 && naring.saknas === 0 && naring.planerat.antal + naring.planerat.saknas === 0
    const kcal = komplett ? naring.kant.kcal + naring.uppskattat.kcal : null
    const protein = komplett && naring.kant.proteinOkant + naring.uppskattat.proteinOkant === 0 ? naring.kant.protein + naring.uppskattat.protein : null
    return {
      datum: dag,
      logg,
      vantarImorse: dag > idag,
      vantarIgar: dag >= idag,
      maltider: maltider.map((m) => rapportmaltid(m, d.lage)),
      naring,
      komplett,
      kcal,
      protein,
      kcalLage: kcal !== null && mal.kcal ? jamforMal('kcal', kcal, mal.kcal) : null,
      proteinLage: protein !== null && mal.protein ? jamforMal('protein', protein, mal.protein) : null,
    }
  })

  const kcalDagar = dagar.flatMap((x) => (x.kcal === null ? [] : [x.kcal]))
  const proteinDagar = dagar.flatMap((x) => (x.protein === null ? [] : [x.protein]))
  const kcalSnitt = medel(kcalDagar)
  const proteinSnitt = medel(proteinDagar)

  const matningar = viktmatningar(d.dagsloggar)
  const serie = trendserie(matningar)
  const slut = sondag < idag ? sondag : idag

  const veckansMaltider = d.lage.maltider.filter((m) => iVeckan(m.datum))
  const naring = summera(veckansMaltider, d.lage)
  const genomforda = veckansMaltider.filter((m) => m.status === 'genomford')

  const morgondagar = dagar.filter((x) => !x.vantarImorse).length
  const kvallsdagar = dagar.filter((x) => !x.vantarIgar).length
  const rakna = (falt: keyof Dagslogg) => dagar.filter((x) => x.logg !== null && x.logg[falt] !== null).length

  return {
    mandag,
    sondag,
    idag,
    vecka: isoVecka(mandag),
    program: program
      ? { namn: program.namn, vecka: programvecka(program, slut), ovrigaMal: program.mal.filter((m) => m.typ !== 'kcal' && m.typ !== 'protein') }
      : null,
    utmaningar: d.program.filter((p) => p.sort === 'utmaning' && datum.some((x) => arAktivt(p, x))).map((p) => p.namn),
    mal,
    jamforelse: {
      kompletta: dagar.filter((x) => x.komplett).length,
      kcalSnitt,
      kcalLage: kcalSnitt !== null && mal.kcal ? jamforMal('kcal', kcalSnitt, mal.kcal) : null,
      proteinDagar: proteinDagar.length,
      proteinSnitt,
      proteinLage: proteinSnitt !== null && mal.protein ? jamforMal('protein', proteinSnitt, mal.protein) : null,
    },
    vikt: {
      medel: veckomedel(matningar, mandag),
      forraMedel: veckomedel(matningar, laggTillDagar(mandag, -7)),
      trend: trendVid(serie, slut),
      forandring: trendforandring(serie, laggTillDagar(mandag, -1), slut),
    },
    steg: stegmedel(d.dagsloggar, mandag, sondag),
    traning: samlaTraning(d, mandag, sondag, idag),
    dagar,
    naring,
    avvikelser: avvikelser(d, dagar, mandag, sondag),
    forandringar: forandringar(d, mandag, sondag),
    kvalitet: {
      morgondagar,
      kvallsdagar,
      vikt: rakna('vikt'),
      sovn: dagar.filter((x) => x.logg !== null && (x.logg.sovnTimmar !== null || x.logg.sovnKvalitet !== null)).length,
      steg: rakna('steg'),
      energi: rakna('energi'),
      hunger: rakna('hunger'),
      mattnad: rakna('mattnad'),
      foljsamhet: rakna('foljsamhet'),
      maltider: {
        registrerade: genomforda.length + veckansMaltider.filter((m) => m.status === 'ej_aten').length,
        kanda: naring.kant.antal,
        uppskattade: naring.uppskattat.antal,
        saknas: naring.saknas,
        obekraftade: veckansMaltider.filter((m) => m.status === 'planerad' && m.datum < idag).length,
        ejAtna: veckansMaltider.filter((m) => m.status === 'ej_aten').length,
      },
    },
  }
}

const KORT_DAG = ['mån', 'tis', 'ons', 'tor', 'fre', 'lör', 'sön']
export const kortDag = (datum: Datum) => KORT_DAG[veckodag(datum) - 1] ?? datum
const TYPNAMN: Record<Maltidstyp, string> = { frukost: 'frukost', lunch: 'lunch', middag: 'middag', mellanmal: 'mellanmål' }

function avvikelser(d: Rapportindata, dagar: readonly Rapportdag[], mandag: Datum, sondag: Datum): string[] {
  const rader: { datum: Datum; text: string }[] = []
  const lagg = (datum: Datum, text: string) => rader.push({ datum, text: `${kortDag(datum)}: ${text}` })
  for (const dag of dagar) {
    for (const m of dag.maltider) {
      if (m.status === 'ej_aten') lagg(dag.datum, `${TYPNAMN[m.typ]} åts inte (planerat: ${m.namn})`)
      else if (m.planeratNamn) lagg(dag.datum, `åt något annat till ${TYPNAMN[m.typ]} – ${m.namn} (planerat: ${m.planeratNamn})`)
    }
    if (dag.logg?.foljsamhet === 'delvis' || dag.logg?.foljsamhet === 'nej') {
      lagg(dag.datum, `följde kostplanen ${dag.logg.foljsamhet === 'delvis' ? 'delvis' : 'inte'}`)
    }
    if (dag.logg?.kommentar) lagg(dag.datum, `”${dag.logg.kommentar.trim()}”`)
  }
  for (const p of d.lage.portioner) {
    if (p.status !== 'kastad') continue
    const dag = datumForTidpunkt(p.andrad)
    if (dag === null || dag < mandag || dag > sondag) continue
    const t = d.lage.tillagningar.find((x) => x.id === p.tillagningId)
    lagg(dag, `en portion ${t?.receptNamn ?? 'mat'} slängdes`)
  }
  // Stabil sortering: dagens ordning behålls inom varje dag.
  return rader.sort((a, b) => a.datum.localeCompare(b.datum)).map((r) => r.text)
}

function forandringar(d: Rapportindata, mandag: Datum, sondag: Datum): { datum: Datum; text: string }[] {
  const iVeckan = (x: Datum | null): x is Datum => x !== null && x >= mandag && x <= sondag
  const rader = d.handelser.filter((h) => iVeckan(h.datum)).map((h) => ({ datum: h.datum, text: h.text }))
  for (const r of d.recept) {
    const dag = datumForTidpunkt(r.skapad)
    if (!r.arExempel && iVeckan(dag)) rader.push({ datum: dag, text: `Nytt recept: ${r.namn}` })
  }
  for (const p of d.program) {
    if (iVeckan(p.slutdatum)) rader.push({ datum: p.slutdatum, text: `${p.sort === 'huvud' ? 'Programmet' : 'Utmaningen'} ${p.namn} slutar` })
  }
  return rader.sort((a, b) => a.datum.localeCompare(b.datum))
}
