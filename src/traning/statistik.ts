/**
 * Aktivitet vecka för vecka och fysiska tester över tid. Rena funktioner.
 * Saknade steg räknas aldrig som 0 – snittet gäller bara dagar med kända steg, och antalet visas.
 */
import { dagarMellan, laggTillDagar, veckansMandag, type Datum } from '../lib/datum'
import type { Dagslogg, FysisktTest, Pass, Passtyp, Testtyp } from '../db/typer'

export interface Typsumma {
  antal: number
  /** Summa minuter för pass med känd tid. */
  minuter: number
  /** Pass utan registrerad tid. */
  minuterOkant: number
  /** Summa km för pass med känd distans. */
  km: number
}

export interface Aktivitetsvecka {
  mandag: Datum
  steg: { medel: number | null; antal: number; dagar: number }
  /** Dagar där stegmålet nåddes, av dagarna med kända steg och ett mål. */
  stegmal: { nadda: number; kanda: number } | null
  genomforda: number
  planerade: number
  minuter: number
  perTyp: Partial<Record<Passtyp, Typsumma>>
}

/**
 * En veckas aktivitet. `tom` = sista dagen som räknas (oftast i går eller i dag), så att dagar som
 * inte kommit ännu inte räknas som saknade. `stegmal` ger målet som gällde en dag.
 */
export function aktivitetsvecka(
  loggar: readonly Pick<Dagslogg, 'datum' | 'steg'>[],
  pass: readonly Pass[],
  mandag: Datum,
  tom: Datum,
  stegmal: (datum: Datum) => number | null = () => null,
): Aktivitetsvecka {
  const sondag = laggTillDagar(mandag, 6)
  const slut = tom < sondag ? tom : sondag
  const dagar = slut < mandag ? 0 : dagarMellan(mandag, slut) + 1

  const stegvarden: number[] = []
  let nadda = 0
  let medMal = 0
  for (const l of loggar) {
    if (l.datum < mandag || l.datum > slut || l.steg === null) continue
    stegvarden.push(l.steg)
    const mal = stegmal(l.datum)
    if (mal !== null) {
      medMal++
      if (l.steg >= mal) nadda++
    }
  }

  const perTyp: Partial<Record<Passtyp, Typsumma>> = {}
  let genomforda = 0
  let planerade = 0
  let minuter = 0
  for (const p of pass) {
    if (p.datum < mandag || p.datum > sondag) continue
    if (p.status === 'planerad') planerade++
    if (p.status !== 'genomford') continue
    genomforda++
    const s = (perTyp[p.typ] ??= { antal: 0, minuter: 0, minuterOkant: 0, km: 0 })
    s.antal++
    if (p.varaktighetMin === null) s.minuterOkant++
    else {
      s.minuter += p.varaktighetMin
      minuter += p.varaktighetMin
    }
    if (p.distansKm !== null) s.km = Math.round((s.km + p.distansKm) * 1000) / 1000
  }

  return {
    mandag,
    steg: {
      medel: stegvarden.length === 0 ? null : stegvarden.reduce((a, b) => a + b, 0) / stegvarden.length,
      antal: stegvarden.length,
      dagar,
    },
    stegmal: medMal === 0 ? null : { nadda, kanda: medMal },
    genomforda,
    planerade,
    minuter,
    perTyp,
  }
}

/** Måndagarna för de `antal` senaste veckorna, nyaste först. */
export function senasteVeckor(idag: Datum, antal: number): Datum[] {
  const denna = veckansMandag(idag)
  return Array.from({ length: antal }, (_, i) => laggTillDagar(denna, -7 * i))
}

export interface Testbeskrivning {
  namn: string
  enhet: string
  /** Är ett högre värde bättre? Bara för att visa riktning neutralt, aldrig som värdering i färg. */
  hogreArBattre: boolean
  instruktion: string
}

export const TESTTYPER: Record<Exclude<Testtyp, 'annat'>, Testbeskrivning> = {
  armhavningar: { namn: 'Armhävningar', enhet: 'st', hogreArBattre: true, instruktion: 'Så många du orkar med god form, i ett svep. Mot golv, bänk eller vägg – välj samma varje gång.' },
  knaboj30s: { namn: 'Uppresningar från stol, 30 s', enhet: 'st', hogreArBattre: true, instruktion: 'Res dig och sätt dig så många gånger som möjligt på 30 sekunder.' },
  planka: { namn: 'Planka', enhet: 's', hogreArBattre: true, instruktion: 'Håll så länge formen är god.' },
  promenad2km: { namn: 'Promenad 2 km', enhet: 'min', hogreArBattre: false, instruktion: 'Gå 2 km i rask takt på en plan sträcka. Tid i minuter.' },
  sim100m: { namn: 'Simning 100 m', enhet: 's', hogreArBattre: false, instruktion: 'Simma 100 m i lugnt men jämnt tempo. Tid i sekunder.' },
}

/** Testresultat av ett slag, äldst först. Ett test av typen annat grupperas på namnet. */
export function testserie(tester: readonly FysisktTest[], typ: Testtyp, namn?: string): FysisktTest[] {
  return tester
    .filter((t) => t.typ === typ && (typ !== 'annat' || t.namn === namn))
    .sort((a, b) => a.datum.localeCompare(b.datum) || a.skapad.localeCompare(b.skapad))
}

export interface Testgrupp {
  typ: Testtyp
  namn: string
  enhet: string | null
  serie: FysisktTest[]
}

/** Alla tester grupperade per slag, senast gjorda först. */
export function testgrupper(tester: readonly FysisktTest[]): Testgrupp[] {
  const grupper = new Map<string, Testgrupp>()
  for (const t of tester) {
    const nyckel = t.typ === 'annat' ? `annat:${t.namn}` : t.typ
    const g = grupper.get(nyckel) ?? {
      typ: t.typ,
      namn: t.typ === 'annat' ? t.namn : TESTTYPER[t.typ].namn,
      enhet: t.typ === 'annat' ? t.enhet : TESTTYPER[t.typ].enhet,
      serie: [],
    }
    g.serie.push(t)
    grupper.set(nyckel, g)
  }
  const lista = [...grupper.values()]
  for (const g of lista) g.serie.sort((a, b) => a.datum.localeCompare(b.datum) || a.skapad.localeCompare(b.skapad))
  return lista.sort((a, b) => (b.serie.at(-1)?.datum ?? '').localeCompare(a.serie.at(-1)?.datum ?? ''))
}

/**
 * Stegsnitt för de `dagar` dagarna som slutar med `till` (Idag: de sju dagarna till och med i går).
 * Bara dagar med kända steg räknas. null när ingen dag har steg – okänt, aldrig 0.
 */
export function stegsnitt(loggar: readonly Pick<Dagslogg, 'datum' | 'steg'>[], till: Datum, dagar = 7): { medel: number | null; antal: number } {
  const fran = laggTillDagar(till, -(dagar - 1))
  const varden = loggar.filter((l) => l.datum >= fran && l.datum <= till && l.steg !== null).map((l) => l.steg as number)
  return { medel: varden.length === 0 ? null : Math.round(varden.reduce((a, b) => a + b, 0) / varden.length), antal: varden.length }
}
