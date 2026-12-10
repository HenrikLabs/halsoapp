/** Startvärden som skapas vid första starten. */
import type { Profil, Program } from './typer'

export function standardprofil(nu: string): Profil {
  return {
    id: 'profil',
    langdCm: null,
    fodelsear: null,
    kon: null,
    // Egna ungefärliga värden för matsalslunch, märkta som uppskattade. Se docs/BESLUT.md.
    matsal: {
      latt: { kcal: 500, protein: 30 },
      normal: { kcal: 700, protein: 40 },
      stor: { kcal: 900, protein: 50 },
    },
    sondagsdag: 7,
    kylHallbarhetDagar: 3,
    skapad: nu,
    andrad: nu,
  }
}

export function nyttProgram(
  id: string,
  namn: string,
  startdatum: string | null,
  slutdatum: string | null,
  nu: string,
): Program {
  return {
    id,
    sort: 'huvud',
    typ: 'viktnedgang',
    stabiliseringsbandKg: null,
    namn,
    beskrivning: null,
    startdatum,
    slutdatum,
    mal: [],
    vanaId: null,
    arkiverad: false,
    skapad: nu,
    andrad: nu,
  }
}

export const META_ONBOARDING_KLAR = 'onboardingKlar'
