/** Rimlighetskontroll av näring. Se docs/IMPORTFORMAT.md, avsnitt 8. */
import type { Naring } from '../db/typer'

export const RIMLIGHETSGRANS = 0.15

export type Rimlighet =
  | { status: 'ok'; angivet: number; beraknat: number; avvikelse: number }
  | { status: 'avviker'; angivet: number; beraknat: number; avvikelse: number }
  | { status: 'kanInteKontrolleras' }

/** Beräknad energi: 4 × protein + 4 × kolhydrater + 9 × fett + 2 × fiber. null om något saknas. */
export function beraknadKcal(n: Naring): number | null {
  if (n.protein === null || n.kolhydrater === null || n.fett === null || n.fiber === null) return null
  return 4 * n.protein + 4 * n.kolhydrater + 9 * n.fett + 2 * n.fiber
}

/** Jämför angivna kcal med beräknade. Avvikelse över 15 % flaggas – stoppar aldrig något. */
export function rimlighetskontroll(n: Naring): Rimlighet {
  const beraknat = beraknadKcal(n)
  if (n.kcal === null || beraknat === null || beraknat <= 0) return { status: 'kanInteKontrolleras' }
  const avvikelse = (n.kcal - beraknat) / beraknat
  return { status: Math.abs(avvikelse) > RIMLIGHETSGRANS ? 'avviker' : 'ok', angivet: n.kcal, beraknat, avvikelse }
}

/** ”Angivet 650 kcal, beräknat 500 kcal (+30 %)”. */
export function rimlighetstext(r: Rimlighet): string {
  if (r.status === 'kanInteKontrolleras') return 'Näringen kan inte kontrolleras – något värde saknas.'
  const procent = Math.round(r.avvikelse * 100)
  const tecken = procent > 0 ? '+' : procent < 0 ? '−' : ''
  return `Angivet ${Math.round(r.angivet)} kcal, beräknat ${Math.round(r.beraknat)} kcal (${tecken}${Math.abs(procent)} %).`
}

export const TOM_NARING: Naring = { kcal: null, protein: null, kolhydrater: null, fett: null, fiber: null }

/** Protein per 100 kcal – hur proteinrik rätten är i förhållande till energin. */
export function proteintathet(n: Naring): number | null {
  if (n.protein === null || n.kcal === null || n.kcal <= 0) return null
  return (n.protein / n.kcal) * 100
}
