/**
 * Förslag för att komma tillbaka på spåret (INSIKTER 5). Rena funktioner.
 *
 * Fast ordning – det första villkoret som uppfylls avgör förslaget:
 *   0. Starta stabilisering (målvikten nådd, viktnedgång)
 *   1. Datakvalitet  2. Följsamhet  3. Aktivitet  4. Intag
 *
 * Regler: högst ett aktivt förslag, högst ett nytt var 14:e dag och bara med minst 21 dagars data
 * sedan senaste ändringen. Intaget föreslås aldrig under golvet, sänks aldrig när takten redan är
 * ≥ 1 % av kroppsvikten per vecka, och proteinmålet rörs aldrig. Appen ändrar inget själv.
 */
import { aktivtHuvudprogram, maltext, naringsmal, sattNaringsmal, type Malintervall } from '../db/program'
import { nyttProgram } from '../db/standard'
import type { Energisteg, Forslag, Forslagssort, Handelse, Program, Taktvarde, Utvardering } from '../db/typer'
import { dagarMellan, formateraDatum, laggTillDagar, type Datum } from '../lib/datum'
import { formateraForbranning, formateraHeltal, formateraKcal, formateraVikt } from '../lib/tal'
import type { Trendpunkt } from '../lib/vikt'
import type { Andring } from '../plan/andringar'
import { energimitt } from './band'
import { dagarI } from './dagdata'
import { beraknaFoljsamhet } from './foljsamhet'
import { medTecken, type Insikter } from './insikter'
import {
  FORSLAG_DAGAR_UTAN_NARING,
  FORSLAG_FOLJSAMHET_FALL,
  FORSLAG_FOLJSAMHET_UNDER,
  FORSLAG_MELLANRUM_DAGAR,
  FORSLAG_MIN_ANDRING_KCAL,
  FORSLAG_MIN_DATA_DAGAR,
  FORSLAG_MIN_VAGNINGAR_VECKA,
  FORSLAG_OKNING_KCAL,
  FORSLAG_OKNING_LITEN_KCAL,
  FORSLAG_OKNING_MAX_OVER_FORBRANNING,
  FORSLAG_SANKNING_KCAL,
  FORSLAG_STEG_MINSKNING,
  FORSLAG_STEG_MINSKNING_ABS,
  KCAL_PER_STEG_OCH_KG,
  LANGSAM_TAKT_PROCENT,
  MAXTAKT_PROCENT,
  PAMINN_DAGAR,
  PLATA_MIN_FOLJSAMHET,
  TAKT_FONSTER_DAGAR,
  UTVARDERING_DAGAR,
} from './konstanter'
import { perioder } from './observationer'
import { medel } from './statistik'
import { upptrappning } from './stabilisering'
import { beraknaTakt } from './takt'

/** Förslag som ändrar energimålet. Övriga är tips: Uppfattat eller Påminn nästa vecka. */
export const ANDRINGSFORSLAG: readonly Forslagssort[] = ['starta_stabilisering', 'intag', 'oka_intag']

export function arAndringsforslag(sort: Forslagssort): boolean {
  return ANDRINGSFORSLAG.includes(sort)
}

/* ---------- Läge och regler ---------- */

/** Förslaget som visas nu: aktivt, eller påminnelse vars dag har kommit. */
export function aktivtForslag(forslag: readonly Forslag[], idag: Datum): Forslag | null {
  return (
    [...forslag]
      .filter((f) => f.status === 'aktivt' || (f.status === 'paminn' && f.paminnFran !== null && f.paminnFran <= idag))
      .sort((a, b) => b.datum.localeCompare(a.datum))[0] ?? null
  )
}

/** Ett förslag som väntar: aktivt eller påminnelse (även om dagen inte kommit). */
export function vantandeForslag(forslag: readonly Forslag[]): Forslag | null {
  return [...forslag].filter((f) => f.status === 'aktivt' || f.status === 'paminn').sort((a, b) => b.datum.localeCompare(a.datum))[0] ?? null
}

/** Senaste ändringen av planen: programstart, ändrat energimål eller ett godkänt förslag. */
export function senasteAndring(program: Program | null, forslag: readonly Forslag[], idag: Datum): Datum | null {
  const datum = [
    program?.startdatum ?? null,
    ...(program?.mal ?? []).filter((m) => m.typ === 'kcal').map((m) => m.fran),
    ...forslag.filter((f) => f.status === 'godkant').map((f) => f.besvarad),
  ].filter((d): d is Datum => d !== null && d <= idag)
  return datum.sort().at(-1) ?? null
}

export type Sparr = { ok: true } | { ok: false; skal: string }

/** Får ett nytt förslag skapas i dag? */
export function farSkapaNytt(forslag: readonly Forslag[], program: Program | null, idag: Datum, dataFran: Datum | null): Sparr {
  if (vantandeForslag(forslag)) return { ok: false, skal: 'Ett förslag väntar redan på svar.' }
  const senaste = [...forslag].map((f) => f.datum).sort().at(-1)
  if (senaste && dagarMellan(senaste, idag) < FORSLAG_MELLANRUM_DAGAR) return { ok: false, skal: 'Högst ett nytt förslag var 14:e dag.' }
  const andring = senasteAndring(program, forslag, idag)
  const fran = [andring, dataFran].filter((d): d is Datum => d !== null).sort().at(-1) ?? null
  if (!fran || dagarMellan(fran, idag) < FORSLAG_MIN_DATA_DAGAR) return { ok: false, skal: 'Minst 21 dagars data behövs sedan senaste ändringen.' }
  return { ok: true }
}

/* ---------- Ändringar av energimålet ---------- */

/**
 * Sänker energimålet med högst 150 kcal, aldrig under golvet (den lägre gränsen jämförs).
 * null när sänkningen skulle bli mindre än 50 kcal.
 */
export function sankning(kcal: Malintervall, golv: number, steg: number = FORSLAG_SANKNING_KCAL): Malintervall | null {
  const lagsta = kcal.min ?? kcal.max
  if (lagsta === null) return null
  const mojlig = Math.min(steg, lagsta - golv)
  if (mojlig < FORSLAG_MIN_ANDRING_KCAL) return null
  return { min: kcal.min === null ? null : kcal.min - mojlig, max: kcal.max === null ? null : kcal.max - mojlig }
}

/** Höjer energimålet, med mitten högst upp till `tak`. null när höjningen skulle bli mindre än 50 kcal. */
export function okning(kcal: Malintervall, steg: number, tak: number): Malintervall | null {
  const mitt = energimitt(kcal)
  if (mitt === null) return null
  const mojlig = Math.min(steg, tak - mitt)
  if (mojlig < FORSLAG_MIN_ANDRING_KCAL) return null
  return { min: kcal.min === null ? null : kcal.min + mojlig, max: kcal.max === null ? null : kcal.max + mojlig }
}

/* ---------- Förslagen ---------- */

export interface Forslagsutkast {
  sort: Forslagssort
  rubrik: string
  text: string
  underlag: string[]
  andring: Forslag['andring']
  taktFore: Taktvarde | null
}

const pct = (v: number) => `${Math.round(v * 100)} %`
const taktvarde = (i: Insikter): Taktvarde | null => (i.takt.ok ? { kgPerVecka: i.takt.kgPerVecka, lag: i.takt.lag, hog: i.takt.hog } : null)
const taktrad = (i: Insikter) =>
  i.takt.ok ? `Takt de senaste 21 dagarna: ${medTecken(i.takt.kgPerVecka)} kg/vecka (${medTecken(i.takt.lag)} till ${medTecken(i.takt.hog)}), ${medTecken(i.takt.procentPerVecka, 2)} % av kroppsvikten.` : null
const forbranningsrad = (i: Insikter) =>
  i.forbranning ? `Förbränning: ≈ ${formateraForbranning(i.forbranning.kcal)} kcal/dag (${formateraForbranning(i.forbranning.lag)}–${formateraForbranning(i.forbranning.hog)}).` : null
export const stegtext = (s: readonly Energisteg[]) =>
  s.map((x, n) => `v. ${n + 1}: ${maltext('kcal', x.kcal).replace(' kcal/dag', '')}`).join(' · ') + ' kcal/dag'

/** Följsamheten de 14 senaste dagarna mot de 14 före. */
function foljsamhetPar(i: Insikter) {
  const p = perioder(i.idag)
  const kcalMal = (d: Datum) => naringsmal(i.program, d).kcal
  return {
    nu: beraknaFoljsamhet(dagarI(i.dagdata, p.nu.fran, p.nu.till), kcalMal).andel,
    fore: beraknaFoljsamhet(dagarI(i.dagdata, p.fore.fran, p.fore.till), kcalMal).andel,
  }
}

function stegPar(i: Insikter): [number, number] | null {
  const p = perioder(i.idag)
  const steg = (fran: Datum, till: Datum) => dagarI(i.dagdata, fran, till).flatMap((d) => (d.steg === null || d.bortraknad ? [] : [d.steg]))
  const a = steg(p.nu.fran, p.nu.till)
  const b = steg(p.fore.fran, p.fore.till)
  if (a.length < 7 || b.length < 7) return null
  return [medel(a) as number, medel(b) as number]
}

function andringsutkast(
  i: Insikter,
  sort: 'intag' | 'oka_intag',
  ny: Malintervall,
  skal: string,
  golv: number,
): Forslagsutkast {
  const fore = i.kcalMal as Malintervall
  const diff = Math.abs((energimitt(ny) ?? 0) - (energimitt(fore) ?? 0))
  const verb = sort === 'intag' ? 'sänka' : 'höja'
  return {
    sort,
    rubrik: `${sort === 'intag' ? 'Sänk' : 'Höj'} energimålet med ${formateraKcal(diff)} kcal`,
    text: `${skal} Ett alternativ är att ${verb} energimålet med ${formateraKcal(diff)} kcal.${sort === 'intag' ? ' Proteinmålet ändras inte – sänkningen tas från kolhydrater och fett.' : ''}`,
    underlag: [
      taktrad(i),
      forbranningsrad(i),
      i.foljsamhet.andel !== null ? `Följsamhet de senaste 21 dagarna: ${pct(i.foljsamhet.andel)}.` : null,
      `Energimål nu: ${maltext('kcal', fore)}. Efter ändringen: ${maltext('kcal', ny)}.`,
      i.proteinMal ? `Proteinmålet ändras inte: ${maltext('protein', i.proteinMal)}.` : null,
      sort === 'intag' ? `Golv för energimålet: ${formateraKcal(golv)} kcal/dag.` : null,
    ].filter((x): x is string => x !== null),
    andring: i.program ? { programId: i.program.id, kcalFore: fore, steg: [{ fran: i.idag, kcal: ny }] } : null,
    taktFore: taktvarde(i),
  }
}

/** Förslaget som insikterna pekar på i dag, utan hänsyn till reglerna för hur ofta. null = inget. */
export function foreslaa(i: Insikter, golv: number): Forslagsutkast | null {
  const idag = i.idag
  const trend = i.serie.at(-1)?.trend ?? null

  // 0. Målvikten nådd: starta stabilisering, med energin upptrappad mot förbränningen.
  if (i.programtyp === 'viktnedgang' && i.program && i.malvikt !== null && trend !== null && trend <= i.malvikt && i.forbranning) {
    const steg = upptrappning(i.kcalMal, i.forbranning.kcal, idag)
    return {
      sort: 'starta_stabilisering',
      rubrik: 'Starta stabilisering',
      text: `Trenden har nått målvikten ${formateraVikt(i.malvikt)} kg. Ett alternativ är att starta ett stabiliseringsprogram. Energin trappas då upp mot förbränningen${steg.length > 1 ? ` i ${steg.length} steg, ett i veckan` : ''}, och bandet följs upp efter två veckor.`,
      underlag: [
        `Trendvikt: ${formateraVikt(trend)} kg. Målvikt: ${formateraVikt(i.malvikt)} kg.`,
        forbranningsrad(i),
        `Energimål: ${stegtext(steg)}.`,
        i.proteinMal ? `Proteinmålet ändras inte: ${maltext('protein', i.proteinMal)}.` : null,
      ].filter((x): x is string => x !== null),
      andring: { programId: i.program.id, kcalFore: i.kcalMal, steg },
      taktFore: taktvarde(i),
    }
  }

  // 1. Datakvalitet
  const vagningar = i.datakvalitet.vagningar
  if (vagningar < (FORSLAG_MIN_VAGNINGAR_VECKA * TAKT_FONSTER_DAGAR) / 7) {
    return {
      sort: 'datakvalitet',
      rubrik: 'Vikt fler dagar i veckan',
      text: 'Analysen blir säkrare med vikt fler dagar i veckan.',
      underlag: [`${vagningar} ${vagningar === 1 ? 'vägning' : 'vägningar'} de senaste 21 dagarna. Med minst ${FORSLAG_MIN_VAGNINGAR_VECKA} i veckan blir takten säkrare.`],
      andring: null,
      taktFore: taktvarde(i),
    }
  }
  const sjuDagar = dagarI(i.dagdata, laggTillDagar(idag, -7), laggTillDagar(idag, -1)).filter((d) => !d.bortraknad)
  const utanNaring = sjuDagar.filter((d) => !d.intagKomplett).length
  if (utanNaring >= FORSLAG_DAGAR_UTAN_NARING) {
    return {
      sort: 'datakvalitet',
      rubrik: `${utanNaring} dagar saknar näring`,
      text: `${utanNaring} av de senaste 7 dagarna saknar näring. Bekräfta måltiderna, eller markera dem som ”åts inte”, så blir analysen säkrare.`,
      underlag: [`Dagar med komplett intag de senaste 7 dagarna: ${sjuDagar.length - utanNaring} av ${sjuDagar.length}.`],
      andring: null,
      taktFore: taktvarde(i),
    }
  }

  // 2. Följsamhet
  const f = foljsamhetPar(i)
  if (f.nu !== null && f.fore !== null && f.nu < FORSLAG_FOLJSAMHET_UNDER && f.fore - f.nu >= FORSLAG_FOLJSAMHET_FALL) {
    return {
      sort: 'foljsamhet',
      rubrik: 'Följsamheten har sjunkit',
      text: `Följsamheten har sjunkit från ${pct(f.fore)} till ${pct(f.nu)}. Det enklaste är ofta att planera fler tillagningar för nästa vecka.`,
      underlag: [`Följsamhet de senaste 14 dagarna: ${pct(f.nu)}. De 14 dagarna före: ${pct(f.fore)}.`],
      andring: null,
      taktFore: taktvarde(i),
    }
  }

  // 3. Aktivitet
  const s = stegPar(i)
  if (s && s[1] - s[0] >= FORSLAG_STEG_MINSKNING_ABS && (s[1] - s[0]) / s[1] >= FORSLAG_STEG_MINSKNING) {
    const [nu, fore] = s
    const vikt = trend ?? 80
    const kcal = Math.round(((fore - nu) * KCAL_PER_STEG_OCH_KG * vikt) / 10) * 10
    const runda = (v: number) => formateraHeltal(Math.round(v / 100) * 100)
    return {
      sort: 'aktivitet',
      rubrik: 'Stegsnittet har minskat',
      text: `Stegsnittet har minskat från ${runda(fore)} till ${runda(nu)}. Att komma tillbaka motsvarar ungefär ${formateraKcal(kcal)} kcal per dag.`,
      underlag: [`Steg per dag de senaste 14 dagarna: ${runda(nu)}. De 14 dagarna före: ${runda(fore)}.`, 'Omräkningen är ungefärlig: cirka 0,0005 kcal per steg och kg kroppsvikt.'],
      andring: null,
      taktFore: taktvarde(i),
    }
  }

  // 4. Intag – först när punkt 1–3 är uppfyllda.
  if (!i.kcalMal || !i.takt.ok) return null
  const godFoljsamhet = i.foljsamhet.andel !== null && i.foljsamhet.andel >= PLATA_MIN_FOLJSAMHET
  const forMaxtakt = i.takt.procentPerVecka <= -MAXTAKT_PROCENT

  if (i.programtyp === 'viktnedgang') {
    if (!godFoljsamhet || forMaxtakt || i.takt.procentPerVecka <= -LANGSAM_TAKT_PROCENT) return null
    const ny = sankning(i.kcalMal, golv)
    if (!ny) return null
    return andringsutkast(i, 'intag', ny, `Trenden har legat på ${medTecken(i.takt.kgPerVecka)} kg/vecka i 3 veckor med god följsamhet.`, golv)
  }

  if (i.programtyp === 'stabilisering' && i.stabilisering && !i.stabilisering.iUppstart) {
    const st = i.stabilisering
    if (st.lage === 'over') {
      if (!godFoljsamhet || forMaxtakt || i.takt.kgPerVecka < 0) return null
      const ny = sankning(i.kcalMal, golv)
      return ny ? andringsutkast(i, 'intag', ny, `Trenden ${formateraVikt(st.trend)} kg ligger över bandet ${formateraVikt(st.lag)}–${formateraVikt(st.hog)} kg.`, golv) : null
    }
    if (!i.forbranning) return null
    const tak = i.forbranning.kcal + FORSLAG_OKNING_MAX_OVER_FORBRANNING
    if (st.lage === 'under') {
      const ny = okning(i.kcalMal, FORSLAG_OKNING_KCAL, tak)
      return ny ? andringsutkast(i, 'oka_intag', ny, `Trenden ${formateraVikt(st.trend)} kg ligger under bandet ${formateraVikt(st.lag)}–${formateraVikt(st.hog)} kg.`, golv) : null
    }
    if (i.takt.hog < 0 && st.trend < st.malvikt) {
      const ny = okning(i.kcalMal, FORSLAG_OKNING_LITEN_KCAL, tak)
      return ny ? andringsutkast(i, 'oka_intag', ny, `Trenden sjunker stadigt: ${medTecken(i.takt.kgPerVecka)} kg/vecka.`, golv) : null
    }
  }
  return null
}

/** Ett förslag som inte längre stämmer med insikterna kan markeras som inaktuellt. */
export function arAktuellt(f: Forslag, i: Insikter, golv: number): boolean {
  return foreslaa(i, golv)?.sort === f.sort
}

export function nyPost(u: Forslagsutkast, id: string, idag: Datum, nu: string): Forslag {
  return { ...u, id, datum: idag, status: 'aktivt', paminnFran: null, besvarad: null, utvardering: null, skapad: nu, andrad: nu }
}

/* ---------- Svar ---------- */

export function paminnPost(f: Forslag, idag: Datum, nu: string): Forslag {
  return { ...f, status: 'paminn', paminnFran: laggTillDagar(idag, PAMINN_DAGAR), andrad: nu }
}

export function besvaraPost(f: Forslag, status: 'godkant' | 'avbojt' | 'inaktuellt', idag: Datum, nu: string): Forslag {
  return { ...f, status, besvarad: idag, paminnFran: null, andrad: nu }
}

export interface Godkannande {
  andringar: Andring[]
  /** Kvittot efteråt. */
  text: string
}

const sammaIntervall = (a: Malintervall | null, b: Malintervall | null) => (a?.min ?? null) === (b?.min ?? null) && (a?.max ?? null) === (b?.max ?? null)

export interface Omrakning {
  /** Energimålet i dag, som ändringen nu bygger på. */
  kcalFore: Malintervall | null
  steg: Energisteg[]
  /** Energimålet har ändrats sedan förslaget skapades. */
  omraknad: boolean
}

/**
 * Räknar om ett ändringsförslag mot programmets energimål i dag och golvet i dag (GRANSKNING.md, B3).
 * Sänk/höj: samma ändring i kcal läggs på dagens mål, och en sänkning går aldrig under golvet.
 * Stabilisering: upptrappningen räknas om från dagens mål mot samma slutvärde, med start i dag.
 * null = förslaget stämmer inte längre (ändringen skulle bli under 50 kcal, eller målet saknas).
 */
export function raknaOm(f: Forslag, program: Program, idag: Datum, golv: number): Omrakning | null {
  if (!f.andring) return null
  const nu = naringsmal(program, idag).kcal
  const omraknad = !sammaIntervall(nu, f.andring.kcalFore)
  if (f.sort === 'starta_stabilisering') {
    const slut = energimitt(f.andring.steg.at(-1)?.kcal ?? null)
    if (slut === null) return null
    return { kcalFore: nu, steg: upptrappning(nu, slut, idag), omraknad }
  }
  const forsta = f.andring.steg[0]
  const fore = energimitt(f.andring.kcalFore)
  const efter = energimitt(forsta?.kcal ?? null)
  if (!forsta || nu === null || fore === null || efter === null) return null
  const andring = efter - fore
  const ny = f.sort === 'intag' ? sankning(nu, golv, -andring) : okning(nu, andring, Number.POSITIVE_INFINITY)
  if (!ny) return null
  return { kcalFore: nu, steg: [{ fran: idag, kcal: ny }], omraknad: omraknad || !sammaIntervall(ny, forsta.kcal) }
}

/**
 * Ändringarna när ett förslag godkänns (för Ångra). Tips ändrar inget utom förslaget.
 * Ändringsförslag räknas först om mot dagens energimål och golv (raknaOm). Stämmer förslaget inte
 * längre ändras inget mål och förslaget blir inaktuellt.
 * Intag: energimålet från i dag via sattNaringsmal – proteinmålet rörs aldrig.
 * Starta stabilisering: det gamla programmet slutar i går och ett nytt stabiliseringsprogram
 * börjar i dag med samma målvikt, protein- och stegmål, och energin i steg vecka för vecka.
 */
export function godkann(
  f: Forslag,
  allaProgram: readonly Program[],
  idag: Datum,
  nu: string,
  nyttId: () => string,
  golv: number,
): Godkannande {
  const handelse = (typ: string, text: string): Handelse => ({ id: nyttId(), tidpunkt: nu, datum: idag, typ, text })
  const program = f.andring ? allaProgram.find((p) => p.id === f.andring?.programId) : undefined
  if (!f.andring || !program) {
    return { andringar: [{ tabell: 'forslag', nyckel: f.id, fore: f, efter: besvaraPost(f, 'godkant', idag, nu) }], text: 'Uppfattat.' }
  }
  const omrakning = raknaOm(f, program, idag, golv)
  if (!omrakning) {
    return {
      andringar: [{ tabell: 'forslag', nyckel: f.id, fore: f, efter: besvaraPost(f, 'inaktuellt', idag, nu) }],
      text: 'Förslaget stämmer inte längre med ditt nuvarande mål. Inget ändrades.',
    }
  }
  const andring = { ...f.andring, kcalFore: omrakning.kcalFore, steg: omrakning.steg }
  const efterForslag: Forslag = { ...besvaraPost(f, 'godkant', idag, nu), andring }
  const andringar: Andring[] = [{ tabell: 'forslag', nyckel: f.id, fore: f, efter: efterForslag }]
  const omraknadText = omrakning.omraknad ? 'Förslaget räknades om mot ditt nuvarande mål. ' : ''

  if (f.sort === 'starta_stabilisering') {
    const slut = program.startdatum !== null && program.startdatum >= idag ? idag : laggTillDagar(idag, -1)
    const gammalt: Program = { ...program, slutdatum: slut, andrad: nu }
    let nytt: Program = { ...nyttProgram(nyttId(), 'Stabilisering', idag, null, nu), typ: 'stabilisering' }
    const behall = (['vikt', 'protein', 'steg'] as const).flatMap((typ) => {
      const m = [...program.mal].filter((x) => x.typ === typ && (x.fran === null || x.fran <= idag)).sort((a, b) => (a.fran ?? '').localeCompare(b.fran ?? '')).at(-1)
      return m ? [{ ...m, id: nyttId(), fran: null }] : []
    })
    nytt = { ...nytt, mal: behall }
    andring.steg.forEach((s, n) => {
      nytt = sattNaringsmal(nytt, 'kcal', s.kcal, n === 0 ? idag : s.fran, nyttId, nu)
    })
    andringar.push(
      { tabell: 'program', nyckel: gammalt.id, fore: program, efter: gammalt },
      { tabell: 'program', nyckel: nytt.id, fore: undefined, efter: nytt },
    )
    for (const h of [
      handelse('program', `Avslutat program: ${program.namn}`),
      handelse('program', `Nytt program: Stabilisering (förslag godkänt${omrakning.omraknad ? ', omräknat' : ''}). Energimål: ${stegtext(andring.steg)}.`),
    ]) {
      andringar.push({ tabell: 'handelse', nyckel: h.id, fore: undefined, efter: h })
    }
    return { andringar, text: `${omraknadText}Stabiliseringen har startat.` }
  }

  const steg = andring.steg[0]
  if (!steg) return { andringar, text: 'Uppfattat.' }
  const efter = sattNaringsmal(program, 'kcal', steg.kcal, idag, nyttId, nu)
  const h = handelse('mal', `Ändrat mål: energi ${maltext('kcal', steg.kcal)} (tidigare ${maltext('kcal', omrakning.kcalFore)}) – förslag godkänt${omrakning.omraknad ? ', omräknat' : ''}`)
  andringar.push({ tabell: 'program', nyckel: program.id, fore: program, efter }, { tabell: 'handelse', nyckel: h.id, fore: undefined, efter: h })
  return { andringar, text: `${omraknadText}Energimålet är nu ${maltext('kcal', steg.kcal)}.` }
}

/* ---------- Utvärdering ---------- */

/** Ska förslaget utvärderas i dag? Godkända ändringar, 21 dagar efter svaret, en gång. */
export function behoverUtvardering(f: Forslag, idag: Datum): boolean {
  return f.status === 'godkant' && f.andring !== null && f.besvarad !== null && f.utvardering === null && dagarMellan(f.besvarad, idag) >= UTVARDERING_DAGAR
}

export function utvardera(f: Forslag, serie: readonly Trendpunkt[]): Utvardering | null {
  if (!f.besvarad || !f.andring) return null
  const datum = laggTillDagar(f.besvarad, UTVARDERING_DAGAR)
  const takt = beraknaTakt(serie, datum)
  const dag = formateraDatum(f.besvarad, 'medAr')
  const fore = energimitt(f.andring.kcalFore)
  const efter = energimitt(f.andring.steg.at(-1)?.kcal ?? null)
  let vad: string
  if (f.sort === 'starta_stabilisering') vad = `stabiliseringen startade den ${dag}`
  else if (fore !== null && efter !== null) vad = `energimålet ${efter < fore ? 'sänktes' : 'höjdes'} med ${formateraKcal(Math.abs(efter - fore))} kcal den ${dag}`
  else vad = `energimålet ändrades den ${dag}`
  if (!takt.ok) {
    return {
      datum,
      text: `Underlaget är för svagt för att utvärdera ändringen från den ${dag} (${takt.vagningar} av 10 vägningar under de 21 dagarna efter).`,
      underlagSvagt: true,
      taktEfter: null,
    }
  }
  const efterText = `${medTecken(takt.kgPerVecka)} kg/vecka`
  return {
    datum,
    text: f.taktFore
      ? `Efter att ${vad} ändrades takten från ${medTecken(f.taktFore.kgPerVecka)} till ${efterText}.`
      : `Efter att ${vad} är takten ${efterText}.`,
    underlagSvagt: false,
    taktEfter: { kgPerVecka: takt.kgPerVecka, lag: takt.lag, hog: takt.hog },
  }
}

/** Det huvudprogram förslagen gäller. */
export function forslagsprogram(program: readonly Program[], idag: Datum): Program | null {
  return aktivtHuvudprogram([...program], idag)
}

export interface Sondagsbeslut {
  /** Aktiva förslag som inte längre stämmer. */
  inaktuella: Forslag[]
  /** Godkända ändringar som ska utvärderas nu. */
  utvarderingar: { forslag: Forslag; utvardering: Utvardering }[]
  /** Ett nytt förslag, om reglerna tillåter. */
  nytt: Forslagsutkast | null
}

/**
 * Vad söndagsgenomgången gör med förslagen: utvärderar godkända ändringar som är 21 dagar gamla,
 * markerar förslag som inte längre stämmer och skapar högst ett nytt enligt reglerna.
 */
export function sondagsbeslut(i: Insikter, forslag: readonly Forslag[], golv: number): Sondagsbeslut {
  const utvarderingar = forslag.flatMap((f) => {
    if (!behoverUtvardering(f, i.idag)) return []
    const u = utvardera(f, i.serie)
    return u ? [{ forslag: f, utvardering: u }] : []
  })
  const aktivt = aktivtForslag(forslag, i.idag)
  const inaktuella = aktivt && !arAktuellt(aktivt, i, golv) ? [aktivt] : []
  const kvar = forslag.map((f) => (inaktuella.some((x) => x.id === f.id) ? { ...f, status: 'inaktuellt' as const } : f))
  const sparr = farSkapaNytt(kvar, i.program, i.idag, i.serie[0]?.datum ?? null)
  return { inaktuella, utvarderingar, nytt: sparr.ok ? foreslaa(i, golv) : null }
}
