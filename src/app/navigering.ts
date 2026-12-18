/**
 * Enkel navigering med hash-adresser (#/idag). Fungerar på GitHub Pages utan
 * serverinställningar, även när en undersida laddas om.
 * Undersidor: #/recept/<id>, #/recept/<id>/laga/<portioner>/<tillagning>, #/recept/ny, #/recept/bilder, #/importera,
 * #/vecka/kyl, #/vecka/tillagning/<id>, #/installningar/mat, #/installningar/mal, #/installningar/inkop,
 * #/handla/<från>/<till> (inköpslistan för en annan period än den aktiva), #/rapport/<måndag> (veckorapporten), #/sondag (söndagsgenomgången) och #/nytt (vad är nytt).
 */
import { useSyncExternalStore } from 'react'

export const FLIKAR = ['idag', 'vecka', 'handla', 'recept', 'utveckling'] as const
export type Flik = (typeof FLIKAR)[number]
export type Vy = Flik | 'installningar' | 'importera' | 'rapport' | 'sondag' | 'nytt'

const ALLA_VYER: readonly Vy[] = [...FLIKAR, 'installningar', 'importera', 'rapport', 'sondag', 'nytt']

function delarFranHash(hash: string): string[] {
  return (hash.replace(/^#\/?/, '').split('?')[0] ?? '')
    .split('/')
    .filter(Boolean)
    .map((d) => {
      try {
        return decodeURIComponent(d)
      } catch {
        return d
      }
    })
}

export function vyFranHash(hash: string): Vy {
  const namn = delarFranHash(hash)[0] ?? ''
  return (ALLA_VYER as readonly string[]).includes(namn) ? (namn as Vy) : 'idag'
}

/** Delarna efter vyn: '#/recept/abc/laga' → ['abc', 'laga']. */
export function undervagFranHash(hash: string): string[] {
  const delar = delarFranHash(hash)
  return (ALLA_VYER as readonly string[]).includes(delar[0] ?? '') ? delar.slice(1) : []
}

export function hashForVy(vy: Vy, ...undervag: string[]): string {
  return `#/${[vy, ...undervag.map(encodeURIComponent)].join('/')}`
}

function prenumerera(andrad: () => void): () => void {
  window.addEventListener('hashchange', andrad)
  return () => window.removeEventListener('hashchange', andrad)
}

export function useVy(): Vy {
  return useSyncExternalStore(prenumerera, () => vyFranHash(window.location.hash))
}

/** Hela hash-adressen, för undersidor. */
export function useHash(): string {
  return useSyncExternalStore(prenumerera, () => window.location.hash)
}

export function gaTill(vy: Vy, ...undervag: string[]): void {
  window.location.hash = hashForVy(vy, ...undervag)
}

/** Byter sida utan att den nuvarande blir kvar i historiken (t.ex. efter att ett nytt recept sparats). */
export function ersattMed(vy: Vy, ...undervag: string[]): void {
  window.location.replace(hashForVy(vy, ...undervag))
}

/** Antal sidbyten inne i appen sedan start. Avgör om ”tillbaka” kan gå bakåt i historiken. */
let sidbyten = 0
if (typeof window !== 'undefined') window.addEventListener('hashchange', () => sidbyten++)

/**
 * Tillbaka som Androids bakåtknapp, om föregående sida finns i appen.
 * Öppnades sidan direkt (t.ex. efter omladdning) går den till angiven sida i stället.
 */
export function tillbaka(vy: Vy, ...undervag: string[]): void {
  if (sidbyten > 0) window.history.back()
  else gaTill(vy, ...undervag)
}
