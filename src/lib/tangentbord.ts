/**
 * Är skärmtangentbordet öppet? Med interactive-widget=resizes-content krymper både fönstret och den synliga
 * ytan när tangentbordet öppnas. Därför jämförs den synliga höjden med den högsta höjd som setts i samma
 * bredd (baslinjen). Ren funktion så att regeln kan testas.
 */

/** Krymper den synliga ytan mer än så här räknas det som tangentbordet (adressfält och liknande är mindre). */
export const TANGENTBORD_MINST = 150

export function tangentbordOppet(baslinje: number, synligHojd: number, faltIFokus: boolean): boolean {
  if (!faltIFokus) return false
  return baslinje - synligHojd >= TANGENTBORD_MINST
}

/** Fält som öppnar tangentbordet (inte knappar, kryssrutor eller val). */
export function oppnarTangentbord(el: { tagName: string; type?: string; isContentEditable?: boolean } | null): boolean {
  if (!el) return false
  if (el.isContentEditable) return true
  const tagg = el.tagName.toLowerCase()
  if (tagg === 'textarea') return true
  if (tagg !== 'input') return false
  return !['button', 'checkbox', 'radio', 'range', 'submit', 'reset', 'file', 'color', 'image', 'hidden'].includes((el.type ?? 'text').toLowerCase())
}
