/**
 * Extra utöver måltiderna (snacks och godis, efterrätt, dryck, annat) och alkohol. Rena funktioner.
 * Alla värden är uppskattningar. kcal och standardglas sparas på posten när den registreras,
 * så att ändrade inställningar aldrig skriver om historiken.
 */
import type { Datum } from '../lib/datum'
import { formateraDecimal, formateraKcal } from '../lib/tal'
import type { Alkoholdryck, Extra, Extrasort, Extrastorlek } from '../db/typer'
import type { Arbetskopia, Planlage } from './andringar'
import type { Nyttid } from './maltider'

export const EXTRASORTER: readonly Exclude<Extrasort, 'alkohol'>[] = ['snacks', 'efterratt', 'dryck', 'annat']

export const EXTRASORT_NAMN: Record<Extrasort, string> = {
  snacks: 'Snacks och godis',
  efterratt: 'Efterrätt',
  dryck: 'Dryck',
  annat: 'Annat',
  alkohol: 'Alkohol',
}

export const EXTRASTORLEKAR: readonly Extrastorlek[] = ['liten', 'mellan', 'stor']

export const EXTRASTORLEK_NAMN: Record<Extrastorlek, string> = { liten: 'Litet', mellan: 'Mellan', stor: 'Stort' }

export const ALKOHOLDRYCKER: readonly Alkoholdryck[] = ['ol33', 'ol50', 'vin', 'drink', 'sprit']

export const ALKOHOL_NAMN: Record<Alkoholdryck, string> = {
  ol33: 'Öl 33 cl',
  ol50: 'Öl 50 cl',
  vin: 'Vin, glas 15 cl',
  drink: 'Drink',
  sprit: 'Sprit 4 cl',
}

/**
 * Standardglas (12 g alkohol) per dryck, avrundat till en decimal: öl 5 %, vin 12,5 %, sprit 40 %
 * och en drink med 4 cl sprit. 1 cl ren alkohol väger 7,89 g.
 */
export const STANDARDGLAS: Record<Alkoholdryck, number> = { ol33: 1.1, ol50: 1.6, vin: 1.2, drink: 1, sprit: 1 }

/** Uppskattade kcal. Ändras i Inställningar → Mat. Sparas i meta under `extravarden`. */
export interface Extravarden {
  storlek: Record<Extrastorlek, number>
  alkohol: Record<Alkoholdryck, number>
}

export const STANDARD_EXTRAVARDEN: Extravarden = {
  storlek: { liten: 150, mellan: 300, stor: 500 },
  alkohol: { ol33: 140, ol50: 215, vin: 120, drink: 180, sprit: 95 },
}

/** Tolkar sparade värden. Saknade eller ogiltiga värden får standard. */
export function tolkaExtravarden(varde: unknown): Extravarden {
  const v = (varde ?? {}) as { storlek?: Record<string, unknown>; alkohol?: Record<string, unknown> }
  const tal = (x: unknown, standard: number) => (typeof x === 'number' && Number.isFinite(x) && x >= 0 && x <= 5000 ? x : standard)
  const storlek = { ...STANDARD_EXTRAVARDEN.storlek }
  for (const s of EXTRASTORLEKAR) storlek[s] = tal(v.storlek?.[s], storlek[s])
  const alkohol = { ...STANDARD_EXTRAVARDEN.alkohol }
  for (const d of ALKOHOLDRYCKER) alkohol[d] = tal(v.alkohol?.[d], alkohol[d])
  return { storlek, alkohol }
}

/** Dagens extra (utan alkohol) och alkohol, i registreringsordning. */
export function dagensExtra(lage: Pick<Planlage, 'extra'>, datum: Datum): { extra: Extra[]; alkohol: Extra[] } {
  const dagens = lage.extra.filter((e) => e.datum === datum).sort((a, b) => a.skapad.localeCompare(b.skapad))
  return { extra: dagens.filter((e) => e.sort !== 'alkohol'), alkohol: dagens.filter((e) => e.sort === 'alkohol') }
}

/** Lägger till något extra. Ger posten. */
export function laggTillExtra(
  kopia: Arbetskopia,
  datum: Datum,
  sort: Exclude<Extrasort, 'alkohol'>,
  storlek: Extrastorlek,
  text: string | null,
  varden: Extravarden,
  nyttId: Nyttid,
): Extra {
  const t = text?.trim() || null
  return kopia.satt('extra', { id: nyttId(), datum, sort, storlek, dryck: null, antal: 1, kcal: varden.storlek[storlek], standardglas: 0, text: t })
}

/** Lägger till en dryck. Samma dryck samma dag ökar antalet (med samma kcal per dryck som när den först registrerades). */
export function laggTillAlkohol(kopia: Arbetskopia, datum: Datum, dryck: Alkoholdryck, varden: Extravarden, nyttId: Nyttid): Extra {
  const befintlig = kopia.alla('extra').find((e) => e.datum === datum && e.sort === 'alkohol' && e.dryck === dryck)
  if (befintlig) {
    const perDryck = befintlig.antal > 0 ? befintlig.kcal / befintlig.antal : varden.alkohol[dryck]
    const antal = befintlig.antal + 1
    return kopia.andra('extra', befintlig.id, { antal, kcal: Math.round(perDryck * antal), standardglas: avrunda(STANDARDGLAS[dryck] * antal) })
  }
  return kopia.satt('extra', {
    id: nyttId(),
    datum,
    sort: 'alkohol',
    storlek: null,
    dryck,
    antal: 1,
    kcal: varden.alkohol[dryck],
    standardglas: STANDARDGLAS[dryck],
    text: null,
  })
}

/** Minskar en dryck med ett, eller tar bort posten. Annat extra tas bort direkt. */
export function taBortEnExtra(kopia: Arbetskopia, extraId: string): void {
  const e = kopia.hamta('extra', extraId)
  if (!e) return
  if (e.sort === 'alkohol' && e.dryck && e.antal > 1) {
    const perDryck = e.kcal / e.antal
    const antal = e.antal - 1
    kopia.andra('extra', e.id, { antal, kcal: Math.round(perDryck * antal), standardglas: avrunda(STANDARDGLAS[e.dryck] * antal) })
    return
  }
  kopia.taBort('extra', e.id)
}

function avrunda(x: number): number {
  return Math.round(x * 10) / 10
}

export interface Extrasumma {
  /** Antal poster (extra) eller drycker (alkohol). */
  antal: number
  kcal: number
  standardglas: number
}

export function summeraExtra(poster: readonly Extra[]): { extra: Extrasumma; alkohol: Extrasumma } {
  const extra: Extrasumma = { antal: 0, kcal: 0, standardglas: 0 }
  const alkohol: Extrasumma = { antal: 0, kcal: 0, standardglas: 0 }
  for (const e of poster) {
    const s = e.sort === 'alkohol' ? alkohol : extra
    s.antal += e.antal
    s.kcal += e.kcal
    s.standardglas += e.standardglas
  }
  alkohol.standardglas = avrunda(alkohol.standardglas)
  return { extra, alkohol }
}

/** ”4 drycker (≈ 5 standardglas) ≈ 620 kcal”. */
export function alkoholtext(s: Extrasumma): string {
  const drycker = `${s.antal} ${s.antal === 1 ? 'dryck' : 'drycker'}`
  return `${drycker} (≈ ${formateraDecimal(s.standardglas, Number.isInteger(s.standardglas) ? 0 : 1)} standardglas) ≈ ${formateraKcal(s.kcal)} kcal`
}

/** ”2 extra ≈ 450 kcal”. */
export function extratext(s: Extrasumma): string {
  return `${s.antal} extra ≈ ${formateraKcal(s.kcal)} kcal`
}

/** En post som text: ”Snacks och godis, mellan – chips” eller ”Öl 33 cl × 2”. */
export function extraNamn(e: Pick<Extra, 'sort' | 'storlek' | 'dryck' | 'antal' | 'text'>): string {
  if (e.sort === 'alkohol' && e.dryck) return `${ALKOHOL_NAMN[e.dryck]}${e.antal > 1 ? ` × ${e.antal}` : ''}`
  const storlek = e.storlek ? `, ${EXTRASTORLEK_NAMN[e.storlek].toLowerCase()}` : ''
  return `${EXTRASORT_NAMN[e.sort]}${storlek}${e.text ? ` – ${e.text}` : ''}`
}
