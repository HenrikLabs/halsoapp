/** Enheter och synonymer. Se docs/IMPORTFORMAT.md, avsnitt 9. */
import type { Enhet } from '../db/typer'

export const ENHETER: readonly Enhet[] = ['g', 'kg', 'ml', 'dl', 'l', 'msk', 'tsk', 'krm', 'st']

/** Synonym → enhet och faktor. cl räknas om till ml (× 10). */
const SYNONYMER: Record<string, { enhet: Enhet; faktor: number }> = {
  g: { enhet: 'g', faktor: 1 },
  gr: { enhet: 'g', faktor: 1 },
  gram: { enhet: 'g', faktor: 1 },
  kg: { enhet: 'kg', faktor: 1 },
  kilo: { enhet: 'kg', faktor: 1 },
  kilogram: { enhet: 'kg', faktor: 1 },
  ml: { enhet: 'ml', faktor: 1 },
  milliliter: { enhet: 'ml', faktor: 1 },
  cl: { enhet: 'ml', faktor: 10 },
  centiliter: { enhet: 'ml', faktor: 10 },
  dl: { enhet: 'dl', faktor: 1 },
  deciliter: { enhet: 'dl', faktor: 1 },
  l: { enhet: 'l', faktor: 1 },
  liter: { enhet: 'l', faktor: 1 },
  msk: { enhet: 'msk', faktor: 1 },
  matsked: { enhet: 'msk', faktor: 1 },
  matskedar: { enhet: 'msk', faktor: 1 },
  tsk: { enhet: 'tsk', faktor: 1 },
  tesked: { enhet: 'tsk', faktor: 1 },
  teskedar: { enhet: 'tsk', faktor: 1 },
  krm: { enhet: 'krm', faktor: 1 },
  kryddmatt: { enhet: 'krm', faktor: 1 },
  'kryddmått': { enhet: 'krm', faktor: 1 },
  st: { enhet: 'st', faktor: 1 },
  'st.': { enhet: 'st', faktor: 1 },
  styck: { enhet: 'st', faktor: 1 },
  stycken: { enhet: 'st', faktor: 1 },
  stk: { enhet: 'st', faktor: 1 },
}

/** Tolkar en enhet eller synonym. null om den är okänd. */
export function tolkaEnhet(text: string): { enhet: Enhet; faktor: number } | null {
  return SYNONYMER[text.trim().toLocaleLowerCase('sv')] ?? null
}
