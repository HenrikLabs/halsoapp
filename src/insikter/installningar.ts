/** Inställningar för insikterna, sparade i meta under `insikter`. Rena funktioner. */
import { STANDARD_GOLV_KCAL } from './konstanter'

export const META_INSIKTER = 'insikter'

export interface Insiktsinstallningar {
  /** Förslag går aldrig under det här energimålet. Valt av användaren. */
  golvKcal: number
  /** Visa milstolpar i söndagsgenomgången och under Insikter. */
  milstolpar: boolean
}

export const STANDARD_INSIKTSINSTALLNINGAR: Insiktsinstallningar = { golvKcal: STANDARD_GOLV_KCAL, milstolpar: true }

/** Lägsta golvet är samma som standardvärdet (BESLUT.md 2026-12-15, GRANSKNING.md B4). */
export const GOLV_MIN = 1500
export const GOLV_MAX = 4000

export function tolkaInsiktsinstallningar(v: unknown): Insiktsinstallningar {
  const r = (v ?? {}) as Partial<Insiktsinstallningar>
  const tal = typeof r.golvKcal === 'number' && Number.isFinite(r.golvKcal) ? r.golvKcal : null
  // Ett golv under det lägsta (sparat av en äldre version) höjs till det lägsta.
  const golv = tal === null || tal > GOLV_MAX ? STANDARD_GOLV_KCAL : Math.max(GOLV_MIN, tal)
  return { golvKcal: golv, milstolpar: r.milstolpar !== false }
}
