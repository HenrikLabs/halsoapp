/** Näringsstatus och provlagat för recept. Rena funktioner. */
import type { Naringsstatus, Tillagning } from '../db/typer'

export const NARINGSSTATUSNAMN: Record<Naringsstatus, string> = {
  uppskattat: 'Uppskattat',
  beraknat: 'Beräknat',
  kontrollerat: 'Kontrollerat',
}

/** Fotnoten under nyckeltalen. All näring i recept visas ändå med ≈. */
export const NARINGSSTATUSTEXT: Record<Naringsstatus, string> = {
  uppskattat: 'näringen är uppskattad',
  beraknat: 'näringen är beräknad från ingredienserna',
  kontrollerat: 'näringen är beräknad och kontrollerad',
}

/** Antal lagade tillagningar per recept. Räknas fram, sparas aldrig. */
export function provlagat(tillagningar: readonly Pick<Tillagning, 'receptId' | 'status'>[]): Map<string, number> {
  const antal = new Map<string, number>()
  for (const t of tillagningar) if (t.status === 'lagad') antal.set(t.receptId, (antal.get(t.receptId) ?? 0) + 1)
  return antal
}

/** ”Provlagat 1 gång”, ”Provlagat 3 gånger”, eller null. */
export function provlagatText(antal: number): string | null {
  if (antal <= 0) return null
  return antal === 1 ? 'Provlagat 1 gång' : `Provlagat ${antal} gånger`
}
