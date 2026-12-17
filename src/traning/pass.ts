/**
 * Pass: typer, simdistans, inmatning och utläggning av planerade pass från träningsprogrammet.
 * Rena funktioner. Saknat värde är null – aldrig 0.
 */
import { datumForTidpunkt, formateraDatum, laggTillDagar, veckodag, type Datum } from '../lib/datum'
import { formateraDecimal, formateraHeltal, tolkaDecimal } from '../lib/tal'
import type { Pass, Passkalla, Passmall, Passstatus, Passtyp, Simning, Skala, Traningsprogram } from '../db/typer'

export const PASSTYPER: readonly Passtyp[] = ['promenad', 'simning', 'kroppsvikt', 'styrka', 'kondition', 'annat']

export const PASSTYP_TEXT: Record<Passtyp, string> = {
  promenad: 'Promenad',
  simning: 'Simning',
  kroppsvikt: 'Kroppsvikt',
  styrka: 'Styrka',
  kondition: 'Kondition',
  annat: 'Annat',
}

/** Typer där distans är meningsfull. Simning räknas från längder × bassäng. */
export const HAR_DISTANS: Record<Passtyp, boolean> = {
  promenad: true,
  simning: true,
  kroppsvikt: false,
  styrka: false,
  kondition: true,
  annat: true,
}

export const ANSTRANGNING_TEXT: Record<Skala, string> = {
  1: 'Mycket lätt',
  2: 'Lätt',
  3: 'Måttlig',
  4: 'Ansträngande',
  5: 'Mycket ansträngande',
}

export const STANDARD_BASSANG_M = 25

/** Simdistans i km: längder × bassängens längd. Avrundas till hela meter. */
export function simDistansKm(simning: Simning): number {
  return Math.round(simning.langder * simning.bassangM) / 1000
}

/** ”1 000 m” för simning, ”2,5 km” för övriga. */
export function distansMeter(km: number): number {
  return Math.round(km * 1000)
}

export interface Passfalt {
  typ: Passtyp
  minuter: string
  distansKm: string
  langder: string
  bassangM: string
  anstrangning: Skala | null
}

export type Passtolkning =
  | {
      ok: true
      varden: Pick<Pass, 'typ' | 'varaktighetMin' | 'distansKm' | 'simning' | 'anstrangning'>
    }
  | { ok: false; fel: Partial<Record<'minuter' | 'distansKm' | 'langder' | 'bassangM', string>> }

function heltalI(text: string, min: number, max: number): { ok: true; varde: number | null } | { ok: false } {
  const t = tolkaDecimal(text)
  if (!t.ok) return { ok: false }
  if (t.varde === null) return t
  if (!Number.isInteger(t.varde) || t.varde < min || t.varde > max) return { ok: false }
  return t
}

/** Tolkar inmatningen i passbladet. Tomma fält blir okända (null), aldrig 0. */
export function tolkaPass(f: Passfalt): Passtolkning {
  const fel: Partial<Record<'minuter' | 'distansKm' | 'langder' | 'bassangM', string>> = {}
  const minuter = heltalI(f.minuter, 1, 600)
  if (!minuter.ok) fel.minuter = 'Ange minuter som ett heltal mellan 1 och 600.'

  let distansKm: number | null = null
  let simning: Simning | null = null
  if (f.typ === 'simning') {
    const langder = heltalI(f.langder, 1, 1000)
    const bassang = heltalI(f.bassangM, 10, 100)
    if (!langder.ok) fel.langder = 'Ange antal längder som ett heltal.'
    if (!bassang.ok) fel.bassangM = 'Ange bassängens längd i meter, 10–100.'
    if (langder.ok && bassang.ok && langder.varde !== null) {
      if (bassang.varde === null) fel.bassangM = 'Ange bassängens längd.'
      else {
        simning = { langder: langder.varde, bassangM: bassang.varde }
        distansKm = simDistansKm(simning)
      }
    }
  } else if (HAR_DISTANS[f.typ]) {
    const d = tolkaDecimal(f.distansKm)
    if (!d.ok || (d.varde !== null && (d.varde <= 0 || d.varde > 200))) fel.distansKm = 'Ange distansen i km, t.ex. 2,5.'
    else distansKm = d.varde
  }

  if (Object.keys(fel).length > 0 || !minuter.ok) return { ok: false, fel }
  return { ok: true, varden: { typ: f.typ, varaktighetMin: minuter.varde, distansKm, simning, anstrangning: f.anstrangning } }
}

/**
 * Ett nytt pass. Utan angiven status är det genomfört. Pass från programmet och egna pass som planeras
 * framåt (D1) har status planerad.
 */
export function nyttPass(
  id: string,
  datum: Datum,
  varden: Partial<Pass> & Pick<Pass, 'typ'>,
  nu: string,
  kalla: Passkalla = 'eget',
): Pass {
  return {
    id,
    datum,
    namn: PASSTYP_TEXT[varden.typ],
    status: 'genomford',
    varaktighetMin: null,
    distansKm: null,
    anstrangning: null,
    ovningar: [],
    passmallId: null,
    anteckning: null,
    simning: null,
    ...varden,
    kalla,
    skapad: nu,
    andrad: nu,
  }
}

/** Gäller programmet datumet? Arkiverade program gäller aldrig. */
export function programGaller(program: Traningsprogram, datum: Datum): boolean {
  if (program.arkiverad) return false
  if (program.startdatum !== null && datum < program.startdatum) return false
  if (program.slutdatum !== null && datum > program.slutdatum) return false
  return true
}

/**
 * Planerade pass för en vecka från ett träningsprogram, från och med `fran`.
 * Dagar före `fran` (passerade dagar) får inga nya pass.
 */
export function laggUtPass(program: Traningsprogram, mandag: Datum, fran: Datum, nyttId: () => string, nu: string): Pass[] {
  const pass: Pass[] = []
  for (let i = 0; i < 7; i++) {
    const datum = laggTillDagar(mandag, i)
    if (datum < fran || !programGaller(program, datum)) continue
    for (const mall of program.pass) {
      if (!mall.veckodagar.includes(veckodag(datum))) continue
      pass.push(passFranMall(mall, datum, nyttId(), nu))
    }
  }
  return pass
}

export function passFranMall(mall: Passmall, datum: Datum, id: string, nu: string): Pass {
  return nyttPass(
    id,
    datum,
    {
      typ: mall.typ,
      namn: mall.namn,
      status: 'planerad',
      varaktighetMin: mall.varaktighetMin,
      ovningar: mall.ovningar.map((o) => ({ ...o })),
      passmallId: mall.id,
    },
    nu,
    'program',
  )
}

/** Markera ett planerat pass som genomfört med ett tryck: de planerade värdena används. */
export function markeraGenomfort(pass: Pass, nu: string): Pass {
  return { ...pass, status: 'genomford', andrad: nu }
}

/* ---------- Passbladet (D1): planera, flytta och registrera hålls isär ---------- */

/** ”i dag”, ”i går” eller ”mån 21 dec”. */
export function dagtext(datum: Datum, idag: Datum): string {
  if (datum === idag) return 'i dag'
  if (datum === laggTillDagar(idag, -1)) return 'i går'
  return formateraDatum(datum, 'kort')
}

export type Passbladslage = { sort: 'nytt'; oppnat: Datum } | { sort: 'befintligt'; status: Passstatus; namn: string }

export interface Passbladsval {
  /** Bladets rubrik. Ett nytt pass har alltid valt datum i rubriken. */
  rubrik: string
  /** Visa valet I dag / I går. Bara när bladet öppnats för i dag och passet inte planeras. */
  dagval: boolean
  /** Text på huvudknappen. */
  knapp: string
  /** Status som huvudknappen sparar. Aldrig genomfört efter i dag. */
  status: Passstatus
}

/**
 * Vad passbladet visar och sparar för valt `datum`, räknat mot `idag` (lokal kalenderdag).
 * Nytt pass efter i dag planeras. Ett planerat pass kan markeras klart först på sin dag; dessförinnan
 * sparas ändringar och flytt som planerat. Ett genomfört pass efter i dag (äldre data) sparas som planerat.
 */
export function passbladVal(lage: Passbladslage, typ: Passtyp | null, datum: Datum, idag: Datum): Passbladsval {
  const framat = datum > idag
  if (lage.sort === 'nytt') {
    const handling = framat ? (typ ? `Planera ${PASSTYP_TEXT[typ].toLowerCase()}` : 'Planera pass') : typ ? PASSTYP_TEXT[typ] : 'Ny aktivitet'
    return {
      rubrik: `${handling} · ${dagtext(datum, idag)}`,
      dagval: !framat && lage.oppnat === idag,
      knapp: framat ? 'Planera' : 'Spara',
      status: framat ? 'planerad' : 'genomford',
    }
  }
  if (lage.status === 'planerad') return { rubrik: lage.namn, dagval: false, knapp: framat ? 'Spara plan' : 'Klar', status: framat ? 'planerad' : 'genomford' }
  return { rubrik: lage.namn, dagval: false, knapp: framat ? 'Spara som planerat' : 'Spara', status: framat ? 'planerad' : 'genomford' }
}

/**
 * Äldre post att granska (D1): ett genomfört pass vars datum ligger efter dagen då det senast sparades,
 * alltså markerat klart innan dagen hade kommit. Inget ändras automatiskt. När passet sparas igen på
 * eller efter sin dag är det bekräftat.
 */
export function misstanktGenomfort(pass: Pick<Pass, 'status' | 'datum' | 'andrad'>): boolean {
  if (pass.status !== 'genomford') return false
  const sparad = datumForTidpunkt(pass.andrad)
  return sparad !== null && pass.datum > sparad
}

/** Gårdagens planerade pass som ännu inte är markerade – frågas i morgonregistreringen. */
export function omarkeradePass(pass: readonly Pass[], datum: Datum): Pass[] {
  return pass.filter((p) => p.datum === datum && p.status === 'planerad')
}

/** Ordning för passen en dag: planerade först efter namn, sedan genomförda. */
export function sorteraPass(pass: readonly Pass[]): Pass[] {
  const vikt = { planerad: 0, genomford: 1, ej_genomford: 2 } as const
  return [...pass].sort((a, b) => a.datum.localeCompare(b.datum) || vikt[a.status] - vikt[b.status] || a.namn.localeCompare(b.namn, 'sv'))
}

/** Kort beskrivning: ”30 min · 2,5 km”, ”20 min · 40 längder (1 000 m)”. */
export function passdetaljer(pass: Pick<Pass, 'varaktighetMin' | 'distansKm' | 'simning'>): string[] {
  const delar: string[] = []
  if (pass.varaktighetMin !== null) delar.push(`${pass.varaktighetMin} min`)
  if (pass.simning) delar.push(`${pass.simning.langder} × ${pass.simning.bassangM} m`)
  if (pass.distansKm !== null) delar.push(formateraDistans(pass.distansKm, pass.simning !== null))
  return delar
}

/** Distans: meter för simning (”1 000 m”), annars km med upp till två decimaler (”2,5 km”). */
export function formateraDistans(km: number, simning: boolean): string {
  if (simning) return `${formateraHeltal(distansMeter(km))} m`
  const avrundat = Math.round(km * 100) / 100
  return `${formateraDecimal(avrundat, Number.isInteger(avrundat * 10) ? 1 : 2)} km`
}
