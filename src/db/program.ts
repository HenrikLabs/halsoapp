/** Rena funktioner kring program. */
import { dagarMellan, type Datum } from '../lib/datum'
import { formateraHeltal, formateraKcal, formateraProtein, tolkaDecimal } from '../lib/tal'
import type { Program } from './typer'

export function arAktivt(program: Program, datum: Datum): boolean {
  if (program.arkiverad) return false
  if (program.startdatum !== null && program.startdatum > datum) return false
  if (program.slutdatum !== null && program.slutdatum < datum) return false
  return true
}

/** Det huvudprogram som gäller ett visst datum, eller null. Senast startade vinner vid överlapp. */
export function aktivtHuvudprogram(program: Program[], datum: Datum): Program | null {
  const aktiva = program
    .filter((p) => p.sort === 'huvud' && arAktivt(p, datum))
    .sort((a, b) => (b.startdatum ?? '').localeCompare(a.startdatum ?? ''))
  return aktiva[0] ?? null
}

/** Vilken vecka i programmet ett datum är (1 = första veckan), eller null utan startdag. */
export function programvecka(program: Program, datum: Datum): number | null {
  if (program.startdatum === null) return null
  const dagar = dagarMellan(program.startdatum, datum)
  return dagar < 0 ? null : Math.floor(dagar / 7) + 1
}

/** Ett mål som intervall. min = minst, max = högst. Minst ett av dem är satt. */
export interface Malintervall {
  min: number | null
  max: number | null
}

export type Naringsmaltyp = 'kcal' | 'protein'

export const NARINGSMAL_ENHET: Record<Naringsmaltyp, string> = { kcal: 'kcal/dag', protein: 'g protein/dag' }

/**
 * Det mål av en viss typ som gäller ett datum: det med senast `fran` som inte är efter datumet.
 * Mål utan `fran` gäller sedan programmets start.
 */
export function malVid(program: Program, typ: Program['mal'][number]['typ'], datum: Datum): Program['mal'][number] | null {
  const kandidater = program.mal.filter((m) => m.typ === typ && (m.fran === null || m.fran <= datum))
  kandidater.sort((a, b) => (a.fran ?? '').localeCompare(b.fran ?? ''))
  return kandidater.at(-1) ?? null
}

/** Målet som intervall. Ett enskilt värde (`varde`, t.ex. från en import) blir min = max. null = inget mål. */
export function somIntervall(mal: Pick<Program['mal'][number], 'varde' | 'min' | 'max'> | null): Malintervall | null {
  if (!mal) return null
  if (mal.min !== null || mal.max !== null) return { min: mal.min, max: mal.max }
  if (mal.varde !== null) return { min: mal.varde, max: mal.varde }
  return null
}

/** Energi- och proteinmål som gäller ett datum. */
export function naringsmal(program: Program | null, datum: Datum): Record<Naringsmaltyp, Malintervall | null> {
  if (!program) return { kcal: null, protein: null }
  return {
    kcal: somIntervall(malVid(program, 'kcal', datum)),
    protein: somIntervall(malVid(program, 'protein', datum)),
  }
}

/**
 * Sätter ett energi- eller proteinmål från och med `datum`. Gamla mål ligger kvar för de dagar
 * de gällde. Ett mål som redan ändrats samma dag ersätts. Är programmet utan tidigare mål av
 * typen gäller det nya sedan programmets start. `null` = inget mål från och med datumet.
 * Returnerar ett nytt program – originalet ändras inte.
 */
export function sattNaringsmal(
  program: Program,
  typ: Naringsmaltyp,
  intervall: Malintervall | null,
  datum: Datum,
  nyttId: () => string,
  nu: string,
): Program {
  const ovriga = program.mal.filter((m) => !(m.typ === typ && m.fran === datum))
  const tidigare = ovriga.some((m) => m.typ === typ && (m.fran === null || m.fran < datum))
  const tom = intervall === null || (intervall.min === null && intervall.max === null)
  if (tom && !tidigare) {
    // Inget mål före – inget att spara. Senare mål av samma typ (efter datumet) behålls.
    return { ...program, mal: ovriga, andrad: nu }
  }
  const nytt: Program['mal'][number] = {
    id: nyttId(),
    typ,
    varde: null,
    min: tom ? null : intervall.min,
    max: tom ? null : intervall.max,
    fran: tidigare ? datum : null,
    enhet: NARINGSMAL_ENHET[typ],
    text: typ === 'kcal' ? 'Energi per dag' : 'Protein per dag',
  }
  // Ett första mål gäller sedan programmets start: ta bort eventuella senare poster av samma typ.
  const behall = tidigare ? ovriga : ovriga.filter((m) => m.typ !== typ)
  return { ...program, mal: [...behall, nytt], andrad: nu }
}

/** ”1 800–2 000 kcal/dag”, ”minst 120 g protein/dag”, ”högst 2 000 kcal/dag”. */
export function maltext(typ: Naringsmaltyp, intervall: Malintervall | null): string {
  if (!intervall) return 'inget mål angivet'
  const f = (v: number) => (typ === 'kcal' ? formateraKcal(v) : formateraProtein(v))
  const enhet = NARINGSMAL_ENHET[typ]
  const { min, max } = intervall
  if (min !== null && max !== null) return min === max ? `${f(min)} ${enhet}` : `${f(min)}–${f(max)} ${enhet}`
  if (min !== null) return `minst ${f(min)} ${enhet}`
  if (max !== null) return `högst ${f(max)} ${enhet}`
  return 'inget mål angivet'
}

export type Malage = 'under' | 'inom' | 'over'

/** Var ett värde ligger mot målet. Jämförs efter samma avrundning som visas (kcal till tiotal, protein i hela gram). */
export function jamforMal(typ: Naringsmaltyp, varde: number, intervall: Malintervall): Malage {
  const avrunda = (v: number) => (typ === 'kcal' ? Math.round(v / 10) * 10 : Math.round(v))
  const v = avrunda(varde)
  if (intervall.min !== null && v < avrunda(intervall.min)) return 'under'
  if (intervall.max !== null && v > avrunda(intervall.max)) return 'over'
  return 'inom'
}

export const MALAGE_TEXT: Record<Malage, string> = { under: 'under', inom: 'inom', over: 'över' }

export type Malfaltstolkning = { ok: true; intervall: Malintervall | null } | { ok: false; fel: string }

const RIMLIGT: Record<Naringsmaltyp, { min: number; max: number; namn: string }> = {
  kcal: { min: 500, max: 10_000, namn: 'Energi' },
  protein: { min: 10, max: 500, namn: 'Protein' },
}

/** Tolkar fälten ”från” och ”till”. Båda tomma = inget mål. */
export function tolkaMalfalt(typ: Naringsmaltyp, franText: string, tillText: string): Malfaltstolkning {
  const fran = tolkaDecimal(franText)
  const till = tolkaDecimal(tillText)
  const r = RIMLIGT[typ]
  if (!fran.ok || !till.ok) return { ok: false, fel: `${r.namn}: skriv ett tal, eller lämna tomt.` }
  for (const v of [fran.varde, till.varde]) {
    if (v !== null && (v < r.min || v > r.max)) {
      return { ok: false, fel: `${r.namn}: skriv ett värde mellan ${formateraHeltal(r.min)} och ${formateraHeltal(r.max)}.` }
    }
  }
  if (fran.varde !== null && till.varde !== null && fran.varde > till.varde) {
    return { ok: false, fel: `${r.namn}: ”från” kan inte vara större än ”till”.` }
  }
  if (fran.varde === null && till.varde === null) return { ok: true, intervall: null }
  return { ok: true, intervall: { min: fran.varde, max: till.varde } }
}

/** Mål av en typ som börjar gälla efter `datum` (t.ex. kommande steg i en upptrappning). */
export function kommandeMal(program: Program, typ: Program['mal'][number]['typ'], datum: Datum): Program['mal'] {
  return program.mal.filter((m) => m.typ === typ && m.fran !== null && m.fran > datum).sort((a, b) => (a.fran ?? '').localeCompare(b.fran ?? ''))
}

/** Programmet utan kommande mål av typen. Används när målet ändras för hand. */
export function utanKommandeMal(program: Program, typ: Program['mal'][number]['typ'], datum: Datum, nu: string): Program {
  const bort = kommandeMal(program, typ, datum)
  if (bort.length === 0) return program
  return { ...program, mal: program.mal.filter((m) => !bort.includes(m)), andrad: nu }
}

/**
 * Sätter målvikten (kg) från och med `datum`, med samma historik som energimålet.
 * `null` = ingen målvikt från datumet. Returnerar ett nytt program.
 */
export function sattMalvikt(program: Program, kg: number | null, datum: Datum, nyttId: () => string, nu: string): Program {
  const ovriga = program.mal.filter((m) => !(m.typ === 'vikt' && m.fran === datum))
  const tidigare = ovriga.some((m) => m.typ === 'vikt' && (m.fran === null || m.fran < datum))
  if (kg === null && !tidigare) return { ...program, mal: ovriga, andrad: nu }
  const nytt: Program['mal'][number] = { id: nyttId(), typ: 'vikt', varde: kg, min: null, max: null, fran: tidigare ? datum : null, enhet: 'kg', text: 'Målvikt' }
  const behall = tidigare ? ovriga : ovriga.filter((m) => m.typ !== 'vikt')
  return { ...program, mal: [...behall, nytt], andrad: nu }
}
