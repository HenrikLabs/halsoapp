/**
 * Komprimerar en bild som användaren valt i telefonen. Körs bara i webbläsaren.
 * Ingenting hämtas från internet – bilden läses från filen och sparas som text (data-URL).
 */
import type { Komprimeradbild } from '../db/recept'
import { BILD_MAX, MINIATYR_MAX, bytesIDataUrl, malstorlek } from './bildstorlek'

export const KVALITET = 0.6

function tillBlob(canvas: HTMLCanvasElement, typ: string, kvalitet: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, typ, kvalitet))
}

function tillDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const lasare = new FileReader()
    lasare.onload = () => resolve(String(lasare.result))
    lasare.onerror = () => reject(lasare.error ?? new Error('Bilden kunde inte läsas.'))
    lasare.readAsDataURL(blob)
  })
}

async function rita(bild: ImageBitmap, max: number): Promise<{ dataUrl: string; bredd: number; hojd: number }> {
  const { bredd, hojd } = malstorlek(bild.width, bild.height, max)
  const canvas = document.createElement('canvas')
  canvas.width = bredd
  canvas.height = hojd
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Telefonen kunde inte bearbeta bilden.')
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(bild, 0, 0, bredd, hojd)
  // WebP ger minst filer. Kan webbläsaren inte skapa WebP blir det JPEG.
  let blob = await tillBlob(canvas, 'image/webp', KVALITET)
  if (!blob || blob.type !== 'image/webp') blob = await tillBlob(canvas, 'image/jpeg', 0.7)
  if (!blob) throw new Error('Bilden kunde inte komprimeras.')
  canvas.width = 0
  canvas.height = 0
  return { dataUrl: await tillDataUrl(blob), bredd, hojd }
}

/** Längsta sidan 720 px (cirka 30–60 kB) och en miniatyr på 160 px (cirka 5 kB). */
export async function komprimeraBild(fil: Blob, kallfil: string | null): Promise<Komprimeradbild> {
  let bild: ImageBitmap
  try {
    bild = await createImageBitmap(fil, { imageOrientation: 'from-image' })
  } catch {
    throw new Error('Bilden kunde inte läsas. Välj en bild i JPEG-, PNG- eller WebP-format.')
  }
  try {
    const stor = await rita(bild, BILD_MAX)
    const liten = await rita(bild, MINIATYR_MAX)
    return {
      bild: stor.dataUrl,
      miniatyr: liten.dataUrl,
      bredd: stor.bredd,
      hojd: stor.hojd,
      bytes: bytesIDataUrl(stor.dataUrl),
      miniatyrBytes: bytesIDataUrl(liten.dataUrl),
      kallfil,
    }
  } finally {
    bild.close()
  }
}
