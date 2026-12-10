/**
 * Gemensamt läge för uppdateringen av appen. Service workern registreras en gång, och bannern och
 * Inställningar läser samma läge (useSyncExternalStore). Uppdaterar bara när användaren trycker.
 */
import { useSyncExternalStore } from 'react'
import { registerSW } from 'virtual:pwa-register'
import { RESERV_OMLADDNING_MS, skrivMarkering, UPPDATERING_NYCKEL } from './uppdateringslogik'

const KONTROLLERA_VAR_TIMME = 60 * 60 * 1000
const SOK_MAX_MS = 20 * 1000

export interface Uppdateringslage {
  /** En ny version är installerad och väntar. */
  vantar: boolean
  /** Uppdatera är tryckt: appen laddas om. */
  uppdaterar: boolean
  /** Senare är tryckt: bannern döljs tills appen startas nästa gång. */
  dold: boolean
  /** Söker efter en ny version (Inställningar). */
  soker: boolean
  /** Svaret efter en sökning, eller null. */
  sokSvar: string | null
}

let lage: Uppdateringslage = { vantar: false, uppdaterar: false, dold: false, soker: false, sokSvar: null }
const lyssnare = new Set<() => void>()
let registrering: ServiceWorkerRegistration | undefined
let uppdateraSW: ((ladda?: boolean) => Promise<void>) | undefined

function satt(andring: Partial<Uppdateringslage>) {
  lage = { ...lage, ...andring }
  for (const l of lyssnare) l()
}

/** Registrerar service workern. Anropas en gång när appen startar. */
export function startaUppdateringar(): void {
  if (uppdateraSW) return
  uppdateraSW = registerSW({
    onNeedRefresh: () => satt({ vantar: true }),
    onRegisteredSW(_url, r) {
      if (!r) return
      registrering = r
      // Appen kan vara öppen länge. Leta efter nya versioner då och då och när den visas igen.
      window.setInterval(() => void r.update(), KONTROLLERA_VAR_TIMME)
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') void r.update()
      })
    },
  })
}

/** Aktiverar den nya versionen och laddar om. Laddas appen inte om inom 10 sekunder görs det ändå. */
export function uppdatera(): void {
  if (lage.uppdaterar) return
  satt({ uppdaterar: true })
  try {
    window.localStorage.setItem(UPPDATERING_NYCKEL, skrivMarkering(__APPVERSION__, Date.now()))
  } catch {
    // Utan localStorage blir det inget besked efteråt, men uppdateringen fungerar.
  }
  void uppdateraSW?.(true)
  window.setTimeout(() => window.location.reload(), RESERV_OMLADDNING_MS)
}

/** Senare: döljer bannern tills appen startas nästa gång. Den nya versionen väntar kvar. */
export function senare(): void {
  satt({ dold: true })
}

function vantaPaInstallation(r: ServiceWorkerRegistration): Promise<void> {
  const sw = r.installing
  if (!sw) return Promise.resolve()
  return new Promise((klar) => {
    const timer = window.setTimeout(klar, SOK_MAX_MS)
    sw.addEventListener('statechange', () => {
      if (sw.state !== 'installing') {
        window.clearTimeout(timer)
        klar()
      }
    })
  })
}

/** Inställningar: Sök efter uppdatering. */
export async function sokEfterUppdatering(): Promise<void> {
  if (lage.soker) return
  satt({ soker: true, sokSvar: null })
  try {
    if (!registrering) {
      satt({ sokSvar: 'Det går inte att söka just nu. Försök igen när appen har varit öppen en stund.' })
      return
    }
    await registrering.update()
    await vantaPaInstallation(registrering)
    const finns = lage.vantar || registrering.waiting !== null
    satt({ vantar: finns, dold: false, sokSvar: finns ? 'Ny version finns.' : 'Du har senaste versionen.' })
  } catch {
    satt({ sokSvar: 'Det gick inte att söka. Kontrollera att telefonen är uppkopplad och försök igen.' })
  } finally {
    satt({ soker: false })
  }
}

function prenumerera(l: () => void) {
  lyssnare.add(l)
  return () => lyssnare.delete(l)
}

export function useUppdatering(): Uppdateringslage {
  return useSyncExternalStore(prenumerera, () => lage)
}
