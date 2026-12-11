/**
 * Vad som samlas in (justering fas 7c): när datan inte räcker visar Insikter framsteget för varje
 * insikt och ungefär när den blir tillgänglig. Tiden bygger på hur ofta det registrerats de senaste
 * 14 dagarna. Utan registreringar gissas ingen tid. Rena funktioner.
 */
import type { Programtyp } from '../db/typer'
import { dagarMellan, laggTillDagar, type Datum } from '../lib/datum'
import type { Trendpunkt } from '../lib/vikt'
import { dagarI, type Dagsdata } from './dagdata'
import { intagsdagar, type Forbranningspunkt, type Period } from './forbranning'
import {
  FORBRANNING_MIN_DAGAR,
  KONTINUITET_MILSTOLPAR,
  OBS_FONSTER_DAGAR,
  PLATA_DAGAR,
  PROGNOS_MIN_DAGAR,
  TAKT_MIN_SPANN_DAGAR,
  TAKT_MIN_VAGNINGAR,
} from './konstanter'
import type { Taktresultat } from './takt'

export interface Insamlingsrad {
  id: 'takt' | 'forbranning' | 'band' | 'prognos' | 'observationer' | 'plata' | 'milstolpe'
  namn: string
  klar: boolean
  /** ”6 av 10 vägningar”. */
  framsteg: string
  /** ”om cirka 5 dagar”, ”när vikt registreras” eller null. */
  nar: string | null
  /** Ett tips om vad som går att göra, eller null. */
  tips: string | null
  /** Framsteget som tal, för en mätare. null när det inte går att räkna. */
  matare: { antal: number; av: number } | null
}

/** ”i morgon”, ”om cirka 5 dagar”, ”om cirka 3 veckor”. null = går inte att säga. */
export function narText(dagar: number | null): string | null {
  if (dagar === null || !Number.isFinite(dagar)) return null
  const d = Math.max(1, Math.ceil(dagar))
  if (d === 1) return 'i morgon'
  if (d < 14) return `om cirka ${d} dagar`
  return `om cirka ${Math.round(d / 7)} veckor`
}

/** Dagar tills `kvar` till händelser har hänt, med takten de senaste 14 dagarna. null utan händelser. */
export function dagarTills(kvar: number, antal: number, period = 14): number | null {
  if (kvar <= 0) return 0
  if (antal <= 0 || period <= 0) return null
  return kvar / (antal / period)
}

export interface Insamlingsunderlag {
  takt: Taktresultat
  /** Trendserien utan bortraknade dagar. */
  serie: readonly Trendpunkt[]
  dagdata: ReadonlyMap<Datum, Dagsdata>
  forbranning: Forbranningspunkt | null
  /** Finns kön, födelseår och längd? */
  kroppKomplett: boolean
  harEnergimal: boolean
  uteslutna: readonly Period[]
  programtyp: Programtyp | null
  /** Första registrerade dagen (vikt eller annat), eller null. */
  forstaDag: Datum | null
  /** Antal dagar med vikt totalt. */
  vagningsdagar: number
}

export function insamling(u: Insamlingsunderlag, idag: Datum): Insamlingsrad[] {
  const rader: Insamlingsrad[] = []
  const vagningar14 = u.serie.filter((p) => p.datum > laggTillDagar(idag, -14) && p.datum <= idag).length
  const dagarSedanStart = u.forstaDag ? dagarMellan(u.forstaDag, idag) + 1 : 0
  // Takten räknas på de senaste 14 dagarna, eller på dagarna sedan första registreringen om de är färre.
  const period = Math.max(1, Math.min(14, dagarSedanStart))
  const ingenVikt = 'när vikt registreras'

  // Takt
  let taktDagar: number | null = 0
  if (!u.takt.ok) {
    const n = u.takt.vagningar
    const forVagningar = dagarTills(TAKT_MIN_VAGNINGAR - n, vagningar14, period)
    const forSpann = u.takt.forsta ? Math.max(0, TAKT_MIN_SPANN_DAGAR - (dagarMellan(u.takt.forsta, idag) + 1)) : TAKT_MIN_SPANN_DAGAR - 1
    taktDagar = forVagningar === null ? null : Math.max(forVagningar, forSpann)
    rader.push({
      id: 'takt',
      namn: 'Takt',
      klar: false,
      framsteg: `${Math.min(n, TAKT_MIN_VAGNINGAR)} av ${TAKT_MIN_VAGNINGAR} vägningar`,
      nar: taktDagar === null ? ingenVikt : narText(taktDagar),
      tips: null,
      matare: { antal: Math.min(n, TAKT_MIN_VAGNINGAR), av: TAKT_MIN_VAGNINGAR },
    })
  } else {
    rader.push({ id: 'takt', namn: 'Takt', klar: true, framsteg: 'Räknas', nar: null, tips: null, matare: null })
  }

  // Förbränning
  const kompletta = intagsdagar(u.dagdata, idag, u.uteslutna).length
  const fbKlar = u.forbranning !== null && u.forbranning.kalla !== 'start'
  if (!fbKlar) {
    const kompletta14 = dagarI(u.dagdata, laggTillDagar(idag, -13), idag).filter((d) => d.kcal !== null && !d.bortraknad).length
    const forIntag = dagarTills(FORBRANNING_MIN_DAGAR - kompletta, kompletta14, period)
    const dagar = forIntag === null || taktDagar === null ? null : Math.max(forIntag, taktDagar)
    rader.push({
      id: 'forbranning',
      namn: 'Förbränning',
      klar: false,
      framsteg: `${Math.min(kompletta, FORBRANNING_MIN_DAGAR)} av ${FORBRANNING_MIN_DAGAR} dagar med komplett intag${u.forbranning ? ' – nu visas formelns startvärde' : ''}`,
      nar: dagar === null ? (forIntag === null ? 'när måltiderna bekräftas' : ingenVikt) : narText(dagar),
      tips: u.kroppKomplett ? null : 'Med kön, födelseår och längd under Inställningar → Mål visas en första uppskattning direkt.',
      matare: { antal: Math.min(kompletta, FORBRANNING_MIN_DAGAR), av: FORBRANNING_MIN_DAGAR },
    })
  } else {
    rader.push({ id: 'forbranning', namn: 'Förbränning', klar: true, framsteg: 'Räknas', nar: null, tips: null, matare: null })
  }

  // Förväntat band
  if (!u.harEnergimal) {
    rader.push({ id: 'band', namn: 'Förväntat band', klar: false, framsteg: 'Kräver ett energimål', nar: null, tips: 'Ange energimålet under Inställningar → Mål.', matare: null })
  } else if (!u.forbranning) {
    rader.push({ id: 'band', namn: 'Förväntat band', klar: false, framsteg: 'Visas när förbränningen finns', nar: null, tips: null, matare: null })
  }


  // Prognos och platå gäller viktnedgång.
  if (u.programtyp === 'viktnedgang') {
    if (!u.takt.ok || dagarSedanStart < PROGNOS_MIN_DAGAR) {
      const dagar = taktDagar === null ? null : Math.max(taktDagar, PROGNOS_MIN_DAGAR - dagarSedanStart)
      rader.push({
        id: 'prognos',
        namn: 'Prognos',
        klar: false,
        framsteg: `${Math.min(dagarSedanStart, PROGNOS_MIN_DAGAR)} av ${PROGNOS_MIN_DAGAR} dagar`,
        nar: dagar === null ? ingenVikt : narText(dagar),
        tips: null,
        matare: { antal: Math.min(dagarSedanStart, PROGNOS_MIN_DAGAR), av: PROGNOS_MIN_DAGAR },
      })
    }
    if (!u.takt.ok) {
      rader.push({
        id: 'plata',
        namn: 'Platå',
        klar: false,
        framsteg: `Bedöms när takten har räknats i ${PLATA_DAGAR} dagar`,
        nar: taktDagar === null ? ingenVikt : narText(taktDagar + PLATA_DAGAR),
        tips: null,
        matare: null,
      })
    }
  }

  // Observationer: två hela perioder om 14 dagar.
  const obsKrav = 2 * OBS_FONSTER_DAGAR + 1
  if (dagarSedanStart < obsKrav) {
    rader.push({
      id: 'observationer',
      namn: 'Observationer',
      klar: false,
      framsteg: `${dagarSedanStart} av ${obsKrav} dagar`,
      nar: u.forstaDag ? narText(obsKrav - dagarSedanStart) : 'när något registreras',
      tips: null,
      matare: { antal: dagarSedanStart, av: obsKrav },
    })
  }

  // Nästa milstolpe för kontinuitet, så länge det är tidigt.
  const nasta = KONTINUITET_MILSTOLPAR.find((m) => m > u.vagningsdagar)
  if (nasta !== undefined && nasta === KONTINUITET_MILSTOLPAR[0]) {
    const dagar = dagarTills(nasta - u.vagningsdagar, vagningar14, period)
    rader.push({
      id: 'milstolpe',
      namn: `${nasta} dagar med vikt`,
      klar: false,
      framsteg: `${u.vagningsdagar} av ${nasta}`,
      nar: dagar === null ? ingenVikt : narText(dagar),
      tips: null,
      matare: { antal: u.vagningsdagar, av: nasta },
    })
  }
  return rader
}
