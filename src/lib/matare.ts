/**
 * Mätarens geometri (designrunda 2): var den fyllda, den planerade och målets del hamnar, i procent av bredden.
 * Ren funktion så att skalan kan testas. Saknat värde (null) ritas inte – det är okänt, inte 0.
 * D3: utan mål och utan max finns ingen meningsfull skala (värdet skulle mätas mot sig självt och alltid
 * fylla 87 %). Då finns ingen mätare alls (`null`).
 */

export type Matarvarden = {
  /** Det kända värdet (ätet, steg i går). null = okänt. */
  fyll?: number | null
  /** Det planerade (ätet + planerat). null = inget planerat. */
  plan?: number | null
  /** Mål: ett intervall [min, max], ett värde, eller null. Ett intervall med bara en sida ritas som streck. */
  mal?: readonly [number | null, number | null] | number | null
  /** Skalans högsta värde. Utelämnat: räknas fram så att allt får plats med lite luft. */
  max?: number
}

export type Matarlage = {
  max: number
  fyll: number
  plan: number
  mal: { sort: 'intervall'; fran: number; till: number } | { sort: 'streck'; vid: number } | null
}

const procent = (v: number, max: number) => Math.round(Math.max(0, Math.min(100, (v / max) * 100)) * 10) / 10

/** Skalans max: det största av värdena och målet, med 15 % luft, så att målet aldrig hamnar i kanten. */
export function matarMax({ fyll, plan, mal }: Matarvarden): number {
  const malHogst = Array.isArray(mal) ? Math.max(mal[0] ?? 0, mal[1] ?? 0) : typeof mal === 'number' ? mal : 0
  const hogst = Math.max(fyll ?? 0, plan ?? 0, malHogst)
  return hogst > 0 ? hogst * 1.15 : 1
}

export function matarlage(v: Matarvarden): Matarlage | null {
  const harMal = Array.isArray(v.mal) ? v.mal[0] != null || v.mal[1] != null : typeof v.mal === 'number'
  if (!harMal && !(v.max && v.max > 0)) return null
  const max = v.max && v.max > 0 ? v.max : matarMax(v)
  const fyll = v.fyll != null && v.fyll > 0 ? procent(v.fyll, max) : 0
  // Det planerade ritas bara där det går längre än det kända.
  const plan = v.plan != null && v.plan > (v.fyll ?? 0) ? procent(v.plan, max) : 0
  let mal: Matarlage['mal'] = null
  if (Array.isArray(v.mal)) {
    const [min, hog] = v.mal
    if (min != null && hog != null && hog > min) mal = { sort: 'intervall', fran: procent(min, max), till: procent(hog, max) }
    else if (min != null || hog != null) mal = { sort: 'streck', vid: procent((min ?? hog) as number, max) }
  } else if (typeof v.mal === 'number') {
    mal = { sort: 'streck', vid: procent(v.mal, max) }
  }
  return { max, fyll, plan, mal }
}
