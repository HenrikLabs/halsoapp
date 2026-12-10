/**
 * Uppdateringen av appen: markeringen som sparas när användaren trycker Uppdatera, och beskedet
 * efter omstarten. Rena funktioner, testade. Markeringen ligger i localStorage (synkront, ingen
 * persondata) så att den kan läsas innan databasen har öppnats.
 */
export const UPPDATERING_NYCKEL = 'stadig-uppdatering'

/** Hur länge en markering gäller. Äldre markeringar (t.ex. en avbruten uppdatering) ignoreras. */
export const MARKERING_GILTIG_MS = 30 * 60 * 1000

/** Laddas appen inte om av sig själv inom så här lång tid laddas den om ändå. */
export const RESERV_OMLADDNING_MS = 10 * 1000

export interface Uppdateringsmarkering {
  /** Versionen som var igång när Uppdatera trycktes. */
  fran: string
  /** Millisekunder sedan 1970. */
  tid: number
}

export function skrivMarkering(fran: string, tid: number): string {
  return JSON.stringify({ fran, tid } satisfies Uppdateringsmarkering)
}

export function tolkaMarkering(text: string | null): Uppdateringsmarkering | null {
  if (!text) return null
  try {
    const v = JSON.parse(text) as Partial<Uppdateringsmarkering>
    return typeof v.fran === 'string' && typeof v.tid === 'number' && Number.isFinite(v.tid) ? { fran: v.fran, tid: v.tid } : null
  } catch {
    return null
  }
}

export type Uppdateringsbesked = { sort: 'uppdaterad'; version: string } | { sort: 'oforandrad' }

/** Beskedet efter omstarten, eller null om ingen uppdatering startades nyss. */
export function beskedEfterStart(m: Uppdateringsmarkering | null, aktuell: string, nu: number): Uppdateringsbesked | null {
  if (!m || nu - m.tid > MARKERING_GILTIG_MS || nu < m.tid - 60_000) return null
  return m.fran === aktuell ? { sort: 'oforandrad' } : { sort: 'uppdaterad', version: aktuell }
}

export const BESKED_TEXT = {
  uppdaterad: (version: string) => `Stadig är uppdaterad till version ${version}.`,
  oforandrad: 'Ingen ny version aktiverades. Stäng appen helt och öppna den igen, eller försök senare under Inställningar.',
} as const
