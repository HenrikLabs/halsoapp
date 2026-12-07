/**
 * Enkel navigering med hash-adresser (#/idag). Fungerar på GitHub Pages utan
 * serverinställningar, även när en undersida laddas om.
 */
import { useSyncExternalStore } from 'react'

export const FLIKAR = ['idag', 'vecka', 'handla', 'recept', 'utveckling'] as const
export type Flik = (typeof FLIKAR)[number]
export type Vy = Flik | 'installningar'

const ALLA_VYER: readonly Vy[] = [...FLIKAR, 'installningar']

export function vyFranHash(hash: string): Vy {
  const namn = hash.replace(/^#\/?/, '').split(/[/?]/)[0] ?? ''
  return (ALLA_VYER as readonly string[]).includes(namn) ? (namn as Vy) : 'idag'
}

export function hashForVy(vy: Vy): string {
  return `#/${vy}`
}

function prenumerera(andrad: () => void): () => void {
  window.addEventListener('hashchange', andrad)
  return () => window.removeEventListener('hashchange', andrad)
}

export function useVy(): Vy {
  return useSyncExternalStore(prenumerera, () => vyFranHash(window.location.hash))
}

export function gaTill(vy: Vy): void {
  window.location.hash = hashForVy(vy)
}
