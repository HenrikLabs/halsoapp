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

export const GOLV_MIN = 800
export const GOLV_MAX = 4000

export function tolkaInsiktsinstallningar(v: unknown): Insiktsinstallningar {
  const r = (v ?? {}) as Partial<Insiktsinstallningar>
  const golv = typeof r.golvKcal === 'number' && Number.isFinite(r.golvKcal) && r.golvKcal >= GOLV_MIN && r.golvKcal <= GOLV_MAX ? r.golvKcal : STANDARD_GOLV_KCAL
  return { golvKcal: golv, milstolpar: r.milstolpar !== false }
}
