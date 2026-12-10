/**
 * Stabilisering (INSIKTER 4.8, justerat fas 7c). Rena funktioner.
 *
 * - Målet är att hålla trendvikten inom ett band runt målvikten, förvalt ±1,5 kg.
 * - De första 14 dagarna efter starten räknas inte i bandkontrollen: vikten stiger då ofta av vätska
 *   när kolhydraterna ökar.
 * - När ett viktnedgångsprogram övergår till stabilisering trappas energin upp mot förbränningen,
 *   +150 kcal per vecka i högst 4 steg, i stället för på en gång.
 */
import type { Energiintervall, Energisteg, Program } from '../db/typer'
import { laggTillDagar, type Datum } from '../lib/datum'
import { energimitt } from './band'
import {
  ENERGIMAL_HALVBREDD_KCAL,
  STABILISERING_BAND_KG,
  STABILISERING_UPPSTART_DAGAR,
  UPPTRAPPNING_MAX_STEG,
  UPPTRAPPNING_STEG_KCAL,
} from './konstanter'

export type Bandlage = 'inom' | 'under' | 'over'

export interface Stabiliseringslage {
  malvikt: number
  bandKg: number
  lag: number
  hog: number
  trend: number
  lage: Bandlage
  /** Bandet följs upp från och med den här dagen. */
  uppfoljningFran: Datum
  /** Inom de första 14 dagarna: läget visas men leder inte till förslag. */
  iUppstart: boolean
}

export function bandbredd(program: Pick<Program, 'stabiliseringsbandKg'>): number {
  return program.stabiliseringsbandKg ?? STABILISERING_BAND_KG
}

export function uppfoljningFran(program: Pick<Program, 'startdatum'>): Datum | null {
  return program.startdatum ? laggTillDagar(program.startdatum, STABILISERING_UPPSTART_DAGAR) : null
}

export function stabiliseringslage(program: Program, malvikt: number, trend: number, idag: Datum): Stabiliseringslage {
  const bandKg = bandbredd(program)
  const lag = malvikt - bandKg
  const hog = malvikt + bandKg
  const fran = uppfoljningFran(program) ?? idag
  const avrunda = (v: number) => Math.round(v * 10) / 10
  const t = avrunda(trend)
  return {
    malvikt,
    bandKg,
    lag,
    hog,
    trend,
    lage: t < avrunda(lag) ? 'under' : t > avrunda(hog) ? 'over' : 'inom',
    uppfoljningFran: fran,
    iUppstart: idag < fran,
  }
}

const tiotal = (v: number) => Math.round(v / 10) * 10

/** Ett energimål med samma bredd som `forebild` runt en ny mitt. Utan förebild ±100 kcal. */
export function intervallKring(mitt: number, forebild: Energiintervall | null): Energiintervall {
  if (forebild && forebild.min !== null && forebild.max !== null) {
    const halv = (forebild.max - forebild.min) / 2
    return { min: tiotal(mitt - halv), max: tiotal(mitt + halv) }
  }
  if (forebild && forebild.max !== null) return { min: null, max: tiotal(mitt) }
  if (forebild && forebild.min !== null) return { min: tiotal(mitt), max: null }
  return { min: tiotal(mitt - ENERGIMAL_HALVBREDD_KCAL), max: tiotal(mitt + ENERGIMAL_HALVBREDD_KCAL) }
}

/**
 * Upptrappningen från dagens energimål mot förbränningen: ett steg i veckan, det första från `start`.
 * +150 kcal per steg, högst 4 steg – är avståndet större delas det i 4 lika steg. Sista steget har
 * förbränningen (avrundad till tiotal) som mitt. Ligger dagens mål redan i nivå blir det ett steg.
 * Utan dagens mål blir det ett steg med förbränningen ± 100 kcal.
 */
export function upptrappning(fran: Energiintervall | null, forbranning: number, start: Datum): Energisteg[] {
  const mal = tiotal(forbranning)
  const nu = energimitt(fran)
  if (nu === null || mal - nu <= UPPTRAPPNING_STEG_KCAL) {
    return [{ fran: start, kcal: intervallKring(mal, fran) }]
  }
  const antal = Math.min(UPPTRAPPNING_MAX_STEG, Math.ceil((mal - nu) / UPPTRAPPNING_STEG_KCAL))
  const steg = antal === UPPTRAPPNING_MAX_STEG ? (mal - nu) / antal : UPPTRAPPNING_STEG_KCAL
  return Array.from({ length: antal }, (_, i) => ({
    fran: laggTillDagar(start, 7 * i),
    kcal: intervallKring(i === antal - 1 ? mal : nu + steg * (i + 1), fran),
  }))
}
