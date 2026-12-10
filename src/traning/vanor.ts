/**
 * Vanor: högst fem aktiva åt gången, en ja/nej-fråga om i går i morgonregistreringen och
 * uppföljning som ”5 av 7 dagar” – aldrig streaks som nollställs. Ingen registrering = okänt.
 */
import { laggTillDagar, type Datum } from '../lib/datum'
import type { Extra, Tidpunkt, Vana, Vanregistrering } from '../db/typer'
import type { Andring } from '../plan/andringar'

export const MAX_AKTIVA_VANOR = 5

/** Är vanan aktiv ett datum? */
export function arAktivVana(vana: Vana, datum: Datum): boolean {
  return !vana.arkiverad && vana.aktivFran <= datum && (vana.aktivTill === null || vana.aktivTill >= datum)
}

/** Aktiva vanor ett datum i användarens ordning. */
export function aktivaVanor(vanor: readonly Vana[], datum: Datum): Vana[] {
  return vanor.filter((v) => arAktivVana(v, datum)).sort((a, b) => a.ordning - b.ordning || a.namn.localeCompare(b.namn, 'sv'))
}

/** Kan en vana till läggas till i dag? Vanor som slutar i dag räknas som aktiva. */
export function kanLaggaTillVana(vanor: readonly Vana[], datum: Datum): boolean {
  return aktivaVanor(vanor, datum).length < MAX_AKTIVA_VANOR
}

/** En punkt per dag: ja (fylld), nej (tom ring), okänt (streckad), utanför (vanan var inte aktiv eller dagen har inte kommit). */
export type Vanpunkt = 'ja' | 'nej' | 'okant' | 'utanfor'

export interface Vanvecka {
  punkter: Vanpunkt[]
  /** Dagar med ja. */
  ja: number
  /** Dagar där vanan var aktiv och dagen har varit. */
  dagar: number
  /** Dagar med ett svar (ja eller nej). */
  registrerade: number
}

/**
 * En veckas punkter för en vana. `sista` är sista dagen som kan ha ett svar (oftast i går,
 * eftersom frågan gäller gårdagen) – senare dagar visas som utanför, inte som okända.
 */
export function vanvecka(vana: Vana, registreringar: readonly Vanregistrering[], mandag: Datum, sista: Datum): Vanvecka {
  const svar = new Map<Datum, boolean>()
  for (const r of registreringar) if (r.vanaId === vana.id) svar.set(r.datum, r.uppfylld)
  const punkter: Vanpunkt[] = []
  let ja = 0
  let dagar = 0
  let registrerade = 0
  for (let i = 0; i < 7; i++) {
    const datum = laggTillDagar(mandag, i)
    // Historiken visas även för avslutade vanor: perioden styrs av aktivFran och aktivTill.
    const aktiv = vana.aktivFran <= datum && (vana.aktivTill === null || vana.aktivTill >= datum)
    if (!aktiv || datum > sista) {
      punkter.push('utanfor')
      continue
    }
    dagar++
    const s = svar.get(datum)
    if (s === undefined) punkter.push('okant')
    else {
      registrerade++
      if (s) ja++
      punkter.push(s ? 'ja' : 'nej')
    }
  }
  return { punkter, ja, dagar, registrerade }
}

/** ”5 av 7 dagar”, med registrerade dagar om några saknas: ”3 av 5 registrerade dagar”. */
export function vantext(v: Pick<Vanvecka, 'ja' | 'dagar' | 'registrerade'>): string {
  if (v.dagar === 0) return 'Inga dagar ännu'
  if (v.registrerade === 0) return 'Inte registrerat'
  if (v.registrerade === v.dagar) return `${v.ja} av ${v.dagar} dagar`
  return `${v.ja} av ${v.registrerade} registrerade dagar`
}

/** Nästa lediga ordningsnummer. */
export function nastaOrdning(vanor: readonly Vana[]): number {
  return vanor.reduce((max, v) => Math.max(max, v.ordning), -1) + 1
}

/* ---------- Alkoholfri dag ---------- */

/** Föreslå kopplingen till alkoholregistreringen när vanans namn eller fråga nämner alkohol. */
export function foreslaKoppling(namn: string, fraga = ''): Vana['koppling'] {
  return /alkohol/i.test(`${namn} ${fraga}`) ? 'alkoholfri' : null
}

/** Har alkohol registrerats ett datum? */
export function harAlkohol(extra: readonly Pick<Extra, 'datum' | 'sort' | 'antal'>[], datum: Datum): boolean {
  return extra.some((e) => e.datum === datum && e.sort === 'alkohol' && e.antal > 0)
}

/**
 * Vanor kopplade till alkoholregistreringen räknas automatiskt: med alkohol registrerad en dag blir
 * svaret Nej. Tas all alkohol bort den dagen tas ett Nej bort (okänt igen). Utan registrerad alkohol
 * frågas vanan som vanligt – appen kan inte veta att dagen var alkoholfri. Ger ändringarna.
 */
export function alkoholfriaAndringar(
  vanor: readonly Vana[],
  registreringar: readonly Vanregistrering[],
  extraEfter: readonly Pick<Extra, 'datum' | 'sort' | 'antal'>[],
  datum: Datum,
  nu: Tidpunkt,
  /** Fanns alkohol registrerad före ändringen? Bara då tas ett Nej bort – ett eget Nej rörs aldrig annars. */
  hadeAlkohol = false,
): Andring[] {
  const alkohol = harAlkohol(extraEfter, datum)
  const andringar: Andring[] = []
  for (const v of vanor) {
    if (v.koppling !== 'alkoholfri' || !(v.aktivFran <= datum && (v.aktivTill === null || v.aktivTill >= datum))) continue
    const fore = registreringar.find((r) => r.datum === datum && r.vanaId === v.id)
    if (alkohol && fore?.uppfylld !== false) {
      andringar.push({ tabell: 'vanregistrering', nyckel: [datum, v.id], fore, efter: { datum, vanaId: v.id, uppfylld: false, skapad: fore?.skapad ?? nu, andrad: nu } })
    } else if (hadeAlkohol && !alkohol && fore?.uppfylld === false) {
      andringar.push({ tabell: 'vanregistrering', nyckel: [datum, v.id], fore, efter: undefined })
    }
  }
  return andringar
}
