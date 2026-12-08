/** Storlek för komprimerade bilder. Ren funktion. */

/** Bildens längsta sida i receptet och i listan. */
export const BILD_MAX = 720
export const MINIATYR_MAX = 160

/** Skalar ner så att längsta sidan blir högst `max`. Behåller proportionerna och förstorar aldrig. */
export function malstorlek(bredd: number, hojd: number, max: number): { bredd: number; hojd: number } {
  if (bredd <= 0 || hojd <= 0) return { bredd: 0, hojd: 0 }
  const skala = Math.min(1, max / Math.max(bredd, hojd))
  return { bredd: Math.max(1, Math.round(bredd * skala)), hojd: Math.max(1, Math.round(hojd * skala)) }
}

/** Ungefärligt antal byte i en data-URL (base64). */
export function bytesIDataUrl(dataUrl: string): number {
  const komma = dataUrl.indexOf(',')
  const data = komma >= 0 ? dataUrl.slice(komma + 1) : dataUrl
  const utfyllnad = data.endsWith('==') ? 2 : data.endsWith('=') ? 1 : 0
  return Math.max(0, Math.floor((data.length * 3) / 4) - utfyllnad)
}
