/**
 * Söndagsgenomgången: veckan som gått → rapport till coachen → planera nästa vecka →
 * inköpslista → säkerhetskopia (docs/BESLUT.md, ”Söndagsflödets ordning”).
 * Läget sparas i meta så att flödet kan pausas och återupptas. Rena funktioner.
 */
import { dagarMellan, datumForTidpunkt, laggTillDagar, veckodag, type Datum } from '../lib/datum'
import { rapportvecka } from '../rapport/veckodata'

export const META_SONDAGSFLODE = 'sondagsflode'

export const STEG = [
  { id: 'veckan', namn: 'Veckan som gått', kort: 'Veckan' },
  { id: 'rapport', namn: 'Rapport till coachen', kort: 'Rapport' },
  { id: 'planera', namn: 'Planera nästa vecka', kort: 'Planera' },
  { id: 'inkop', namn: 'Inköpslista', kort: 'Inköp' },
  { id: 'sakerhetskopia', namn: 'Säkerhetskopia', kort: 'Kopia' },
] as const

export const ANTAL_STEG = STEG.length

export interface Sondagsflode {
  /** Måndagen i veckan som rapporten gäller. Nästa vecka planeras. */
  vecka: Datum
  /** 1–5 */
  steg: number
  startad: Datum
  klar: boolean
}

/** Ett påbörjat flöde gäller i en vecka. Sedan tar nästa veckas genomgång över. */
export const FLODE_GILTIGT_DAGAR = 7

export function startaFlode(idag: Datum): Sondagsflode {
  return { vecka: rapportvecka(idag), steg: 1, startad: idag, klar: false }
}

export function tolkaFlode(v: unknown): Sondagsflode | null {
  if (!v || typeof v !== 'object') return null
  const f = v as Partial<Sondagsflode>
  if (typeof f.vecka !== 'string' || typeof f.startad !== 'string' || typeof f.steg !== 'number') return null
  return { vecka: f.vecka, startad: f.startad, steg: Math.min(Math.max(Math.round(f.steg), 1), ANTAL_STEG), klar: f.klar === true }
}

export function arAktuellt(f: Sondagsflode, idag: Datum): boolean {
  const dagar = dagarMellan(f.startad, idag)
  return dagar >= 0 && dagar < FLODE_GILTIGT_DAGAR
}

export function gaTillSteg(f: Sondagsflode, steg: number): Sondagsflode {
  return { ...f, steg: Math.min(Math.max(steg, 1), ANTAL_STEG) }
}

export function avsluta(f: Sondagsflode): Sondagsflode {
  return { ...f, steg: ANTAL_STEG, klar: true }
}

/** Veckan som planeras i steg 3. */
export function planeringsvecka(f: Sondagsflode): Datum {
  return laggTillDagar(f.vecka, 7)
}

export type Idagkort = { sort: 'starta' } | { sort: 'fortsatt'; steg: number } | null

/**
 * Vad Idag visar överst:
 * - ett påbörjat, aktuellt flöde: ”Fortsätt (steg 3 av 5)” – vilken dag som helst,
 * - annars på söndagsdagen: ”Starta”, om inte veckans genomgång redan är klar.
 */
export function idagkort(f: Sondagsflode | null, idag: Datum, sondagsdag: number): Idagkort {
  if (f && !f.klar && arAktuellt(f, idag)) return { sort: 'fortsatt', steg: f.steg }
  if (veckodag(idag) !== sondagsdag) return null
  if (f && f.klar && arAktuellt(f, idag) && f.vecka === rapportvecka(idag)) return null
  return { sort: 'starta' }
}

/** Flödet pågår (för tillbaka-raden i Vecka, Handla och Importera). */
export function pagar(f: Sondagsflode | null, idag: Datum): f is Sondagsflode {
  return f !== null && !f.klar && arAktuellt(f, idag)
}

/** Gränsen för påminnelsen om säkerhetskopia. */
export const SAKERHETSKOPIA_DAGAR = 7

/** Sant när senaste säkerhetskopian är äldre än en vecka, eller aldrig tagits. */
export function behoverSakerhetskopia(senaste: string | null | undefined, idag: Datum): boolean {
  if (!senaste) return true
  const datum = datumForTidpunkt(senaste)
  if (!datum) return true
  return dagarMellan(datum, idag) > SAKERHETSKOPIA_DAGAR
}

/** Meta-nyckel för reflektion och frågor till en viss veckas rapport. */
export const rapporttextNyckel = (mandag: Datum) => `rapporttext:${mandag}`

export interface Rapporttext {
  reflektion: string
  fragor: string
}

export function tolkaRapporttext(v: unknown): Rapporttext {
  const r = (v ?? {}) as Partial<Rapporttext>
  return { reflektion: typeof r.reflektion === 'string' ? r.reflektion : '', fragor: typeof r.fragor === 'string' ? r.fragor : '' }
}

/* ---------- Midjemått varannan vecka ---------- */

/** Föreslå mätning när senaste midjemåttet eller ”Hoppa över” är så här många dagar gammalt eller mer. */
export const MIDJA_INTERVALL_DAGAR = 13

/**
 * Ska söndagsgenomgången föreslå att midjan mäts? Ja när det senaste midjemåttet och senaste
 * ”Hoppa över” båda är minst 13 dagar gamla (eller saknas) – alltså ungefär varannan vecka.
 */
export function foreslaMidja(midjemattDatum: readonly Datum[], hoppadDatum: Datum | null, idag: Datum): boolean {
  const senaste = [...midjemattDatum, ...(hoppadDatum ? [hoppadDatum] : [])].filter((d) => d <= idag).sort().at(-1)
  return senaste === undefined || dagarMellan(senaste, idag) >= MIDJA_INTERVALL_DAGAR
}

/** Huvudmåltiderna (frukost, lunch och middag) en vecka: hur många av 21 som är planerade eller registrerade. */
export function planeradeHuvudmaltider(maltider: readonly { datum: Datum; typ: string }[], mandag: Datum): { planerade: number; av: number } {
  const sondag = laggTillDagar(mandag, 6)
  const platser = new Set(
    maltider.filter((m) => m.datum >= mandag && m.datum <= sondag && (m.typ === 'frukost' || m.typ === 'lunch' || m.typ === 'middag')).map((m) => `${m.datum}|${m.typ}`),
  )
  return { planerade: platser.size, av: 21 }
}
