/**
 * Förväntat band (INSIKTER 4.4). Rena funktioner.
 *
 * Från den senaste plan- eller måländringen: varje dag ändras den förväntade trenden med
 * (mitten av energimålet − förbränningen den veckan) / 7 700 kg. Förbränningen räknas om varje vecka,
 * så bandet följer med när förbränningen sjunker med vikten. Bredden växer med osäkerheten i
 * förbränningen. Bandet förlängs 14 dagar framåt och märks där som prognos.
 */
import { malVid, naringsmal, somIntervall } from '../db/program'
import type { Program } from '../db/typer'
import { laggTillDagar, type Datum } from '../lib/datum'
import { trendVid, type Trendpunkt } from '../lib/vikt'
import { forbranningVid, type Forbranningspunkt } from './forbranning'
import { BAND_BAS_KG, BAND_FRAMAT_DAGAR, ENERGITATHET_KCAL_PER_KG, STABILISERING_UPPSTART_DAGAR, Z80 } from './konstanter'

export interface Bandpunkt {
  datum: Datum
  mitt: number
  lag: number
  hog: number
  /** Efter i dag: prognos. */
  prognos: boolean
}

/** Mitten av ett energimål. Bara ”minst” eller ”högst” ger det värdet. */
export function energimitt(i: { min: number | null; max: number | null } | null): number | null {
  if (!i) return null
  if (i.min !== null && i.max !== null) return (i.min + i.max) / 2
  return i.min ?? i.max
}

export interface Ankare {
  datum: Datum
  vikt: number
}

/**
 * Bandets startpunkt: programmets start eller den senaste ändringen av energi- eller viktmålet,
 * det som kom sist. För stabilisering tidigast 14 dagar efter starten (vätska).
 */
export function bandankare(program: Program, serie: readonly Trendpunkt[], idag: Datum): Ankare | null {
  const kandidater = [program.startdatum, ...program.mal.filter((m) => m.typ === 'kcal' || m.typ === 'vikt').map((m) => m.fran)].filter(
    (d): d is Datum => d !== null && d <= idag,
  )
  if (program.typ === 'stabilisering' && program.startdatum) kandidater.push(laggTillDagar(program.startdatum, STABILISERING_UPPSTART_DAGAR))
  const datum = kandidater.sort().at(-1) ?? serie[0]?.datum
  if (!datum || datum > idag) return null
  const vikt = trendVid(serie, datum) ?? serie.find((p) => p.datum >= datum)?.trend ?? null
  return vikt === null ? null : { datum, vikt }
}

/** Förväntad viktförändring i kg per vecka med ett visst intag och en viss förbränning. */
export function forvantadTakt(kcalMitt: number, forbranning: number): number {
  return ((kcalMitt - forbranning) / ENERGITATHET_KCAL_PER_KG) * 7
}

/** Bandet dag för dag. Tomt utan energimål eller förbränning. */
export function forvantatBand(
  program: Program,
  ankare: Ankare,
  forbranning: readonly Forbranningspunkt[],
  idag: Datum,
  framat: number = BAND_FRAMAT_DAGAR,
): Bandpunkt[] {
  const forsta = forbranning[0]
  if (!forsta) return []
  const punkter: Bandpunkt[] = [{ datum: ankare.datum, mitt: ankare.vikt, lag: ankare.vikt - BAND_BAS_KG, hog: ankare.vikt + BAND_BAS_KG, prognos: false }]
  let m = ankare.vikt
  let sdSumma = 0
  const slut = laggTillDagar(idag, framat)
  for (let d = laggTillDagar(ankare.datum, 1); d <= slut; d = laggTillDagar(d, 1)) {
    const kcal = energimitt(naringsmal(program, d).kcal)
    if (kcal === null) break
    const f = forbranningVid(forbranning, d > idag ? idag : d) ?? forsta
    m += (kcal - f.kcal) / ENERGITATHET_KCAL_PER_KG
    sdSumma += f.sd
    const halv = BAND_BAS_KG + (Z80 * sdSumma) / ENERGITATHET_KCAL_PER_KG
    punkter.push({ datum: d, mitt: m, lag: m - halv, hog: m + halv, prognos: d > idag })
  }
  return punkter.length > 1 ? punkter : []
}

/** Målvikten som gäller ett datum, eller null. */
export function malviktVid(program: Program | null, datum: Datum): number | null {
  if (!program) return null
  const i = somIntervall(malVid(program, 'vikt', datum))
  return i ? (i.min ?? i.max) : null
}
