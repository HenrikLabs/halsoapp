/**
 * Stegmål och försiktiga förslag på höjning. Appen ändrar aldrig målet själv – ett förslag
 * sparas först när användaren godkänner det. Förslaget bygger bara på stegen, aldrig på vikten.
 */
import { dagarMellan, laggTillDagar, type Datum } from '../lib/datum'
import { malVid } from '../db/program'
import type { Dagslogg, Mal, Program } from '../db/typer'

/** Höjningen i ett förslag. */
export const STEGFORSLAG_HOJNING = 500
/** Antal dagar som förslaget tittar på (de senaste, till och med i går). */
export const STEGFORSLAG_FONSTER = 14
/** Minsta antal dagar i fönstret som målet ska vara nått. */
export const STEGFORSLAG_KRAV = 10
/** Dagar innan ett nytt förslag visas efter Inte nu. */
export const STEGFORSLAG_PAUS = 14
/** Inga förslag över den här nivån. Användaren kan alltid sätta ett högre mål själv. */
export const STEGFORSLAG_TAK = 15_000

/** Stegmålet som gäller ett datum (minst så många steg per dag). null = inget mål. */
export function stegmalVid(program: Program | null, datum: Datum): number | null {
  if (!program) return null
  const mal = malVid(program, 'steg', datum)
  if (!mal) return null
  return mal.min ?? mal.varde ?? null
}

export interface Stegforslag {
  nuvarande: number
  nytt: number
  /** Dagar i fönstret där målet nåddes. */
  nadda: number
  /** Dagar i fönstret med kända steg. */
  kanda: number
}

/**
 * Förslag på ett högre stegmål, eller null.
 * - Målet ska ha gällt hela fönstret (inget förslag strax efter en ändring).
 * - Nått minst 10 av de 14 senaste dagarna. En dag utan registrerade steg räknas varken som nådd
 *   eller som missad – men den hjälper inte heller till att nå kravet.
 * - Efter Inte nu visas inget nytt förslag förrän efter 14 dagar.
 */
export function stegforslag(
  program: Program | null,
  loggar: readonly Pick<Dagslogg, 'datum' | 'steg'>[],
  idag: Datum,
  avbojt: Datum | null,
): Stegforslag | null {
  if (!program) return null
  const igar = laggTillDagar(idag, -1)
  const forsta = laggTillDagar(idag, -STEGFORSLAG_FONSTER)
  const mal = malVid(program, 'steg', igar)
  const nuvarande = stegmalVid(program, igar)
  if (!mal || nuvarande === null || nuvarande >= STEGFORSLAG_TAK) return null
  if (mal.fran !== null && mal.fran > forsta) return null
  if (program.startdatum !== null && program.startdatum > forsta) return null
  if (avbojt !== null && dagarMellan(avbojt, idag) < STEGFORSLAG_PAUS) return null

  let nadda = 0
  let kanda = 0
  for (const logg of loggar) {
    if (logg.datum < forsta || logg.datum > igar || logg.steg === null) continue
    kanda++
    if (logg.steg >= nuvarande) nadda++
  }
  if (nadda < STEGFORSLAG_KRAV) return null
  return { nuvarande, nytt: Math.min(nuvarande + STEGFORSLAG_HOJNING, STEGFORSLAG_TAK), nadda, kanda }
}

/**
 * Sätter stegmålet från och med `datum`. Gamla mål ligger kvar för de dagar de gällde.
 * Ett mål som redan ändrats samma dag ersätts. `null` tar bort målet från och med datumet.
 * Returnerar ett nytt program – originalet ändras inte.
 */
export function sattStegmal(program: Program, steg: number | null, datum: Datum, nyttId: () => string, nu: string): Program {
  const ovriga = program.mal.filter((m) => !(m.typ === 'steg' && m.fran === datum))
  const tidigare = ovriga.some((m) => m.typ === 'steg' && (m.fran === null || m.fran < datum))
  if (steg === null && !tidigare) return { ...program, mal: ovriga, andrad: nu }
  const nytt: Mal = {
    id: nyttId(),
    typ: 'steg',
    varde: null,
    min: steg,
    max: null,
    fran: tidigare ? datum : null,
    enhet: 'steg/dag',
    text: 'Steg per dag',
  }
  const behall = tidigare ? ovriga : ovriga.filter((m) => m.typ !== 'steg')
  return { ...program, mal: [...behall, nytt], andrad: nu }
}
