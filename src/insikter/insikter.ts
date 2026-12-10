/**
 * Insikterna samlade: ett objekt som vyn Insikter, söndagsgenomgången och veckorapporten använder.
 * Räknas hela tiden, presenteras en gång i veckan (INSIKTER 3). Rena funktioner.
 */
import { aktivtHuvudprogram, naringsmal, type Malintervall } from '../db/program'
import type { Dagslogg, Dagstagg, FysisktTest, Kroppsmatt, Pass, Profil, Program, Programtyp } from '../db/typer'
import { dagarMellan, formateraDatum, laggTillDagar, type Datum } from '../lib/datum'
import { formateraDecimal, formateraVikt } from '../lib/tal'
import { trendserie, viktmatningar, type Trendpunkt, type Viktmatning } from '../lib/vikt'
import type { Planlage } from '../plan/andringar'
import type { Taggregler } from '../plan/taggar'
import { bandankare, energimitt, forvantadTakt, forvantatBand, malviktVid, type Ankare, type Bandpunkt } from './band'
import { byggDagdata, dagarI, type Dagsdata } from './dagdata'
import { beraknaFoljsamhet, type Foljsamhet } from './foljsamhet'
import {
  forbranningsintervall,
  forbranningsserie,
  uppstartsperioder,
  type Forbranningsintervall,
  type Forbranningspunkt,
  type Period,
} from './forbranning'
import { insamling, type Insamlingsrad } from './insamling'
import type { Insiktsinstallningar } from './installningar'
import {
  FORBRANNING_FONSTER_DAGAR,
  FORBRANNING_HISTORIK_VECKOR,
  MILSTOLPAR_VISAS_DAGAR,
  NARA_GOLV_DAGAR,
  NARA_GOLV_KCAL,
  OFORANDRAD_KG_VECKA,
  TAKT_FONSTER_DAGAR,
} from './konstanter'
import { milstolpar, milstolparI, type Milstolpe } from './milstolpar'
import { observationer, type Observation } from './observationer'
import { bedomPlata, type Plata } from './plata'
import { beraknaPrognos, type Prognos } from './prognos'
import { stabiliseringslage, type Stabiliseringslage } from './stabilisering'
import { beraknaTakt, innehallerNoll, type Taktresultat } from './takt'

export interface Insiktsunderlag {
  dagsloggar: readonly Dagslogg[]
  program: readonly Program[]
  lage: Planlage
  taggar: readonly Dagstagg[]
  regler: Taggregler
  kroppsmatt: readonly Kroppsmatt[]
  pass: readonly Pass[]
  tester: readonly FysisktTest[]
  profil: Pick<Profil, 'kon' | 'fodelsear' | 'langdCm'> | null
  installningar: Insiktsinstallningar
}

export type Planjamforelse = 'i_linje' | 'snabbare' | 'langsammare'

export const PLANJAMFORELSE_TEXT: Record<Planjamforelse, string> = {
  i_linje: 'i linje med planen',
  snabbare: 'snabbare än planen',
  langsammare: 'långsammare än planen',
}

export interface Datakvalitet21 {
  fran: Datum
  till: Datum
  vagningar: number
  kompletta: number
  bortraknade: number
}

export interface Insikter {
  idag: Datum
  program: Program | null
  programtyp: Programtyp | null
  malvikt: number | null
  kcalMal: Malintervall | null
  proteinMal: Malintervall | null
  /** Alla vägningar och trenden på dem (för grafen). */
  allaMatningar: Viktmatning[]
  serieAlla: Trendpunkt[]
  /** Trenden utan dagar som räknas bort – det analysen bygger på. */
  serie: Trendpunkt[]
  takt: Taktresultat
  forbranningsserie: Forbranningspunkt[]
  forbranning: Forbranningsintervall | null
  /** Förväntad takt med energimålet och förbränningen, kg/vecka. */
  forvantadTakt: number | null
  ankare: Ankare | null
  band: Bandpunkt[]
  planjamforelse: Planjamforelse | null
  status: string
  plata: Plata | null
  prognos: Prognos | null
  observationer: Observation[]
  stabilisering: Stabiliseringslage | null
  /** Alla milstolpar, senaste först. Tomt när de är avstängda. */
  milstolpar: Milstolpe[]
  foljsamhet: Foljsamhet
  datakvalitet: Datakvalitet21
  insamling: Insamlingsrad[]
  /** Energimålet har legat nära golvet en längre tid. */
  naraGolvet: boolean
  dagdata: Map<Datum, Dagsdata>
  uteslutna: Period[]
}

/** ”−0,6”, ”+0,2”, ”±0,0”. */
export function medTecken(v: number, decimaler = 1): string {
  const avrundat = Number(v.toFixed(decimaler))
  if (avrundat === 0) return `±${formateraDecimal(0, decimaler)}`
  return `${avrundat > 0 ? '+' : ''}${formateraDecimal(avrundat, decimaler)}`
}

export function jamforMedPlan(takt: { lag: number; hog: number }, forvantad: number): Planjamforelse {
  if (forvantad >= takt.lag && forvantad <= takt.hog) return 'i_linje'
  if (forvantad > 0) return takt.lag > forvantad ? 'snabbare' : 'langsammare'
  return takt.hog < forvantad ? 'snabbare' : 'langsammare'
}

/** Takten kort: ”−0,6 kg/vecka (−0,8 till −0,4)”. */
export function taktkort(t: { kgPerVecka: number; lag: number; hog: number }): string {
  return `${medTecken(t.kgPerVecka)} kg/vecka (${medTecken(t.lag)} till ${medTecken(t.hog)})`
}

/** Takten i en mening: ”Du går ner i en takt av −0,6 kg/vecka (−0,4 till −0,8)”. */
export function takttext(t: { kgPerVecka: number; lag: number; hog: number }): string {
  // Intervallet skrivs från den snabbaste nedgången: (−0,8 till −0,4).
  const intervall = `(${medTecken(t.lag)} till ${medTecken(t.hog)})`
  if (t.kgPerVecka < -OFORANDRAD_KG_VECKA) return `Du går ner i en takt av ${medTecken(t.kgPerVecka)} kg/vecka ${intervall}`
  if (t.kgPerVecka > OFORANDRAD_KG_VECKA) return `Vikten ökar i en takt av ${medTecken(t.kgPerVecka)} kg/vecka ${intervall}`
  return `Vikten är i stort sett oförändrad: ${medTecken(t.kgPerVecka)} kg/vecka ${intervall}`
}

function stabiliseringstext(s: Stabiliseringslage): string {
  const band = `${formateraVikt(s.lag)}–${formateraVikt(s.hog)} kg`
  if (s.iUppstart) {
    return `Stabiliseringen har börjat. Vikten brukar stiga lite de första två veckorna av vätska, så bandet ${band} följs upp från ${formateraDatum(s.uppfoljningFran, 'medAr')}.`
  }
  const lage = s.lage === 'inom' ? 'inom' : s.lage === 'under' ? 'under' : 'över'
  return `Trenden ${formateraVikt(s.trend)} kg ligger ${lage} bandet ${band}.`
}

/** Energimålet har legat högst 100 kcal över golvet varje dag de senaste 28 dagarna. */
export function naraGolvet(program: Program | null, golv: number, idag: Datum): boolean {
  if (!program) return false
  if (program.startdatum !== null && program.startdatum > laggTillDagar(idag, -(NARA_GOLV_DAGAR - 1))) return false
  for (let i = 0; i < NARA_GOLV_DAGAR; i++) {
    const mal = naringsmal(program, laggTillDagar(idag, -i)).kcal
    const v = mal ? (mal.min ?? mal.max) : null
    if (v === null || v > golv + NARA_GOLV_KCAL) return false
  }
  return true
}

export function beraknaInsikter(u: Insiktsunderlag, idag: Datum): Insikter {
  const program = aktivtHuvudprogram([...u.program], idag)
  const programtyp = program?.typ ?? null
  const mal = naringsmal(program, idag)
  const malvikt = malviktVid(program, idag)

  const fran = laggTillDagar(idag, -(7 * FORBRANNING_HISTORIK_VECKOR + FORBRANNING_FONSTER_DAGAR + 14))
  const dagdata = byggDagdata({ lage: u.lage, dagsloggar: u.dagsloggar, taggar: u.taggar, regler: u.regler }, fran, idag, idag)

  const allaMatningar = viktmatningar(u.dagsloggar).filter((m) => m.datum <= idag)
  const serieAlla = trendserie(allaMatningar)
  // Vägningar på dagar som räknas bort (sjuk, resa …) ingår inte i analysen.
  const bortraknad = (d: Datum) => dagdata.get(d)?.bortraknad ?? false
  const serie = trendserie(allaMatningar.filter((m) => !bortraknad(m.datum)))

  const takt = beraknaTakt(serie, idag)
  const uteslutna = uppstartsperioder(u.program)
  const fserie = forbranningsserie({ dagdata, serie, kropp: u.profil, uteslutna }, idag)
  const senasteF = fserie.at(-1) ?? null
  const forbranning = senasteF ? forbranningsintervall(senasteF) : null

  const kcalMitt = energimitt(mal.kcal)
  const forvantad = kcalMitt !== null && forbranning ? forvantadTakt(kcalMitt, forbranning.kcal) : null
  const ankare = program ? bandankare(program, serie, idag) : null
  const band = program && ankare ? forvantatBand(program, ankare, fserie, idag) : []

  const kcalMalVid = (d: Datum) => naringsmal(program, d).kcal
  const dagar21 = dagarI(dagdata, laggTillDagar(idag, -(TAKT_FONSTER_DAGAR - 1)), idag)
  const foljsamhet = beraknaFoljsamhet(dagar21, kcalMalVid)

  const trend = serie.at(-1)?.trend ?? serieAlla.at(-1)?.trend ?? null
  const stabilisering = program && programtyp === 'stabilisering' && malvikt !== null && trend !== null ? stabiliseringslage(program, malvikt, trend, idag) : null
  const plata = programtyp === 'viktnedgang' ? bedomPlata({ serie, dagdata, foljsamhet, kroppsmatt: u.kroppsmatt }, idag) : null
  const prognos = programtyp === 'viktnedgang' ? beraknaPrognos({ takt, trend, malvikt, forstaVagning: serie[0]?.datum ?? null }, idag) : null

  const planjamforelse = takt.ok && forvantad !== null && programtyp !== 'stabilisering' ? jamforMedPlan(takt, forvantad) : null
  let status: string
  if (stabilisering) status = stabiliseringstext(stabilisering)
  else if (takt.ok) status = `${takttext(takt)}${planjamforelse ? `, ${PLANJAMFORELSE_TEXT[planjamforelse]}` : ''}.`
  else status = 'Insikterna byggs upp.'

  const forstaDag = [...u.dagsloggar].map((d) => d.datum).filter((d) => d <= idag).sort()[0] ?? null
  return {
    idag,
    program,
    programtyp,
    malvikt,
    kcalMal: mal.kcal,
    proteinMal: mal.protein,
    allaMatningar,
    serieAlla,
    serie,
    takt,
    forbranningsserie: fserie,
    forbranning,
    forvantadTakt: forvantad,
    ankare,
    band,
    planjamforelse,
    status,
    plata,
    prognos,
    // Båda perioderna måste ligga efter första registreringen (29 dagar), annars jämförs med tiden före start.
    observationer:
      forstaDag !== null && dagarMellan(forstaDag, idag) >= 28 ? observationer({ dagdata, pass: u.pass, kroppsmatt: u.kroppsmatt, kcalMal: kcalMalVid }, idag) : [],
    stabilisering,
    milstolpar: u.installningar.milstolpar
      ? milstolpar({ serie: serieAlla, malvikt, dagsloggar: u.dagsloggar, pass: u.pass, tester: u.tester }, idag)
      : [],
    foljsamhet,
    datakvalitet: {
      fran: laggTillDagar(idag, -(TAKT_FONSTER_DAGAR - 1)),
      till: idag,
      vagningar: dagar21.filter((d) => d.vikt !== null).length,
      kompletta: dagar21.filter((d) => d.status === 'komplett').length,
      bortraknade: dagar21.filter((d) => d.bortraknad).length,
    },
    insamling: insamling(
      {
        takt,
        serie,
        dagdata,
        forbranning: senasteF,
        kroppKomplett: !!u.profil && u.profil.kon !== null && u.profil.fodelsear !== null && u.profil.langdCm !== null,
        harEnergimal: mal.kcal !== null,
        uteslutna,
        programtyp,
        forstaDag,
        vagningsdagar: allaMatningar.length,
      },
      idag,
    ),
    naraGolvet: naraGolvet(program, u.installningar.golvKcal, idag),
    dagdata,
    uteslutna,
  }
}

/** Milstolparna som visas under Insikter (de senaste 60 dagarna). */
export function senasteMilstolpar(i: Insikter): Milstolpe[] {
  return milstolparI(i.milstolpar, laggTillDagar(i.idag, -(MILSTOLPAR_VISAS_DAGAR - 1)), i.idag)
}

/** Datakvaliteten i en mening: ”Senaste 21 dagarna: 19 vägningar, 16 kompletta dagar”. */
export function datakvalitetstext(d: Datakvalitet21): string {
  const bort = d.bortraknade > 0 ? `, ${d.bortraknade} ${d.bortraknade === 1 ? 'dag räknas' : 'dagar räknas'} bort` : ''
  return `Senaste 21 dagarna: ${d.vagningar} ${d.vagningar === 1 ? 'vägning' : 'vägningar'}, ${d.kompletta} ${d.kompletta === 1 ? 'komplett dag' : 'kompletta dagar'}${bort}.`
}

/** Om insikterna fortfarande byggs upp (takten går inte att räkna). */
export function byggsUpp(i: Insikter): boolean {
  return !i.takt.ok && !i.stabilisering
}

export { innehallerNoll }
