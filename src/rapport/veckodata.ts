/**
 * Veckorapportens innehåll: en ren sammanställning av en ISO-vecka (måndag–söndag).
 * Saknat är alltid null eller räknas som saknat – aldrig 0. Se PRODUKTBRIEF.md 7.10.
 *
 * Morgonregistreringen sparar vikt och sömn på dagens datum (”i morse”), men steg, energi,
 * hunger, mättnad, kostplan och kommentar på gårdagens (”i går”). En dag är därför inte
 * färdigregistrerad förrän morgonen efter – sådant visas som ”väntar”, inte som saknat.
 */
import { aktivtHuvudprogram, arAktivt, jamforMal, naringsmal, programvecka, type Malage, type Malintervall } from '../db/program'
import type { Dagslogg, Dagstagg, Extra, FysisktTest, Handelse, Mal, Maltid, Maltidstyp, Pass, Program, Recept, Taggtyp, Vana, Vanregistrering } from '../db/typer'
import { datumForTidpunkt, isoVecka, laggTillDagar, veckansMandag, veckodag, type Datum } from '../lib/datum'
import { trendforandring, trendserie, trendVid, veckomedel, viktmatningar, stegmedel, type Medel } from '../lib/vikt'
import type { Planlage } from '../plan/andringar'
import { MALTIDSTYPER } from '../plan/maltider'
import { dagkvalitet, type Dagstatus } from '../plan/datakvalitet'
import { atetSumma, maltidsnaring, summera, type Naringsgrupp, type Naringssumma } from '../plan/naring'
import { STANDARD_TAGGREGLER, taggarIIntervall, taggarPa, type Taggregler } from '../plan/taggar'
import { sorteraPass } from '../traning/pass'
import { aktivitetsvecka, type Aktivitetsvecka } from '../traning/statistik'
import { stegmalVid } from '../traning/stegmal'
import { vanvecka, type Vanpunkt } from '../traning/vanor'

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
  /** Markerade dagar (fas 7b). Saknas de har veckan inga markeringar. */
  taggar?: readonly Dagstagg[]
  regler?: Taggregler
}

export interface Rapporttagg {
  typ: Taggtyp
  fran: Datum
  till: Datum
  text: string | null
  bortraknad: boolean
}

export interface Rapportvana {
  namn: string
  ja: number
  /** Dagar då vanan var aktiv och som kunnat registreras. */
  dagar: number
  registrerade: number
  /** En punkt per dag, måndag–söndag. */
  punkter: Vanpunkt[]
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
  /** 0,75–1,5. 1 = en vanlig portion. */
  portionsstorlek: number
}

export interface Rapportdag {
  datum: Datum
  logg: Dagslogg | null
  /** Dagens ”i morse”-fält (vikt, sömn) kan inte finnas än – dagen har inte kommit. */
  vantarImorse: boolean
  /** Dagens ”i går”-fält (steg, energi, hunger, mättnad, kostplan) registreras morgonen efter. */
  vantarIgar: boolean
  maltider: Rapportmaltid[]
  /** Måltider, extra och alkohol. */
  naring: Naringssumma
  /**
   * Intaget är komplett: frukost, lunch och middag finns, och alla måltider är bekräftade med näring
   * eller ”åts inte” (0 kcal). Se plan/datakvalitet.ts.
   */
  komplett: boolean
  /** Komplett, delvis eller bortraknad (markerad dag). null = dagen har inte kommit. */
  status: Dagstatus | null
  /** Markeringar som gäller dagen. */
  taggar: Dagstagg[]
  /** Huvudmåltider (frukost, lunch, middag) som inte finns alls. */
  saknade: Maltidstyp[]
  /** Extra och alkohol, i registreringsordning. */
  extra: Extra[]
  /** Ätet (måltider, extra och alkohol). null när intaget inte är komplett. */
  kcal: number | null
  /** Protein (bara måltider) när intaget är komplett och proteinet känt för alla måltider. */
  protein: number | null
  kcalLage: Malage | null
  proteinLage: Malage | null
}

export interface Rapportjamforelse {
  /** Dagar med komplett intag som inte räknas bort. Snitten räknas på dem. */
  kompletta: number
  /** Dagar med komplett intag som räknas bort (markerade). */
  bortraknade: number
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
  /** Dagstatus för dagar som har kommit. */
  dagar: { komplett: number; delvis: number; bortraknad: number }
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
    /** Senaste vägningen till och med veckans slut – visar om trenden bygger på äldre vägningar (S5). */
    senasteVagning: Datum | null
  }
  steg: Medel
  traning: Rapporttraning
  dagar: Rapportdag[]
  naring: Naringssumma
  avvikelser: string[]
  forandringar: { datum: Datum; text: string }[]
  kvalitet: Datakvalitet
  /** Markeringar som berör veckan. */
  markerade: Rapporttagg[]
  /** Avsnittet Insikter (rader i markdown). Saknas när det inte räknats. */
  insikter?: string[]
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
    portionsstorlek: m.portionsstorlek,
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
      return { namn: v.namn, ja: vv.ja, dagar: vv.dagar, registrerade: vv.registrerade, punkter: vv.punkter }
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

  const taggar = d.taggar ?? []
  const regler = d.regler ?? STANDARD_TAGGREGLER
  const dagar: Rapportdag[] = datum.map((dag) => {
    const logg = d.dagsloggar.find((l) => l.datum === dag) ?? null
    const maltider = d.lage.maltider.filter((m) => m.datum === dag).sort((a, b) => typordning(a.typ) - typordning(b.typ))
    const naring = summera(
      maltider,
      d.lage,
      d.lage.extra.filter((e) => e.datum === dag),
    )
    const kvalitet = dagkvalitet({ lage: d.lage, dagsloggar: d.dagsloggar, taggar, regler }, dag, idag)
    const komplett = kvalitet.intagKomplett
    const kcal = komplett ? atetSumma(naring).kcal : null
    const protein = komplett && naring.kant.proteinOkant + naring.uppskattat.proteinOkant === 0 ? naring.kant.protein + naring.uppskattat.protein : null
    return {
      datum: dag,
      logg,
      vantarImorse: dag > idag,
      vantarIgar: dag >= idag,
      maltider: maltider.map((m) => rapportmaltid(m, d.lage)),
      naring,
      komplett,
      status: kvalitet.status,
      taggar: taggarPa(taggar, dag),
      saknade: kvalitet.intag.saknade,
      extra: d.lage.extra.filter((e) => e.datum === dag).sort((a, b) => a.skapad.localeCompare(b.skapad)),
      kcal,
      protein,
      kcalLage: kcal !== null && mal.kcal ? jamforMal('kcal', kcal, mal.kcal) : null,
      proteinLage: protein !== null && mal.protein ? jamforMal('protein', protein, mal.protein) : null,
    }
  })

  // Markerade dagar som räknas bort (sjuk, resa …) ingår inte i snitten.
  const iSnitt = dagar.filter((x) => x.status !== 'bortraknad')
  const kcalDagar = iSnitt.flatMap((x) => (x.kcal === null ? [] : [x.kcal]))
  const proteinDagar = iSnitt.flatMap((x) => (x.protein === null ? [] : [x.protein]))
  const kcalSnitt = medel(kcalDagar)
  const proteinSnitt = medel(proteinDagar)

  const matningar = viktmatningar(d.dagsloggar)
  const serie = trendserie(matningar)
  const slut = sondag < idag ? sondag : idag

  const veckansMaltider = d.lage.maltider.filter((m) => iVeckan(m.datum))
  const naring = summera(
    veckansMaltider,
    d.lage,
    d.lage.extra.filter((e) => iVeckan(e.datum)),
  )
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
      kompletta: iSnitt.filter((x) => x.komplett).length,
      bortraknade: dagar.filter((x) => x.komplett && x.status === 'bortraknad').length,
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
      senasteVagning: matningar.filter((m) => m.datum <= slut).at(-1)?.datum ?? null,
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
      dagar: {
        komplett: dagar.filter((x) => x.status === 'komplett').length,
        delvis: dagar.filter((x) => x.status === 'delvis').length,
        bortraknad: dagar.filter((x) => x.status === 'bortraknad').length,
      },
    },
    markerade: taggarIIntervall(taggar, mandag, sondag).map((t) => ({
      typ: t.typ,
      fran: t.fran,
      till: t.till,
      text: t.text,
      bortraknad: regler[t.typ],
    })),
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

/** Högst så många nya recept samma dag listas ett och ett i Förändringar. */
export const NYA_RECEPT_PER_RAD = 3

function forandringar(d: Rapportindata, mandag: Datum, sondag: Datum): { datum: Datum; text: string }[] {
  const iVeckan = (x: Datum | null): x is Datum => x !== null && x >= mandag && x <= sondag
  const rader = d.handelser.filter((h) => iVeckan(h.datum)).map((h) => ({ datum: h.datum, text: h.text }))
  // Nya recept per dag. Fler än tre samma dag (oftast en import) blir en rad (S4).
  const nyaPerDag = new Map<Datum, string[]>()
  for (const r of d.recept) {
    const dag = datumForTidpunkt(r.skapad)
    if (!r.arExempel && iVeckan(dag)) nyaPerDag.set(dag, [...(nyaPerDag.get(dag) ?? []), r.namn])
  }
  for (const [dag, namn] of nyaPerDag) {
    if (namn.length > NYA_RECEPT_PER_RAD) rader.push({ datum: dag, text: `${namn.length} nya recept` })
    else for (const n of namn) rader.push({ datum: dag, text: `Nytt recept: ${n}` })
  }
  for (const p of d.program) {
    if (iVeckan(p.slutdatum)) rader.push({ datum: p.slutdatum, text: `${p.sort === 'huvud' ? 'Programmet' : 'Utmaningen'} ${p.namn} slutar` })
  }
  return rader.sort((a, b) => a.datum.localeCompare(b.datum))
}
