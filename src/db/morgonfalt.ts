/**
 * Vilka frivilliga fält som visas direkt i morgonregistreringen.
 * Sparas i meta under nyckeln `morgonfalt`. Övriga fält ligger bakom ”+ …”.
 */
import { lasMeta, sattMeta, type StadigDatabas } from './databas'

/** I samma ordning som i formuläret. */
export const MORGONFALT = ['sovn', 'foljsamhet', 'energi', 'hunger', 'mattnad', 'kommentar'] as const
export type Morgonfalt = (typeof MORGONFALT)[number]

export const STANDARD_MORGONFALT: readonly Morgonfalt[] = ['energi', 'hunger']

export const META_MORGONFALT = 'morgonfalt'

/** Namn i gränssnittet. */
export const MORGONFALT_NAMN: Record<Morgonfalt, string> = {
  sovn: 'Sömn',
  energi: 'Energi',
  hunger: 'Hunger',
  mattnad: 'Mättnad',
  foljsamhet: 'Kostplanen',
  kommentar: 'Kommentar',
}

/** Tolkar det sparade värdet. Inget sparat ger standard. Okända värden tas bort, ordningen följer MORGONFALT. */
export function tolkaMorgonfalt(varde: unknown): Morgonfalt[] {
  if (!Array.isArray(varde)) return [...STANDARD_MORGONFALT]
  return MORGONFALT.filter((f) => varde.includes(f))
}

/** ”+ Sömn, mättnad m.m.” – text för knappen som visar de dolda fälten. */
export function merText(dolda: readonly Morgonfalt[]): string {
  if (dolda.length === 0) return ''
  const namn = dolda.map((f, i) => (i === 0 ? MORGONFALT_NAMN[f] : MORGONFALT_NAMN[f].toLowerCase()))
  if (namn.length <= 2) return `+ ${namn.join(' och ')}`
  return `+ ${namn.slice(0, 2).join(', ')} m.m.`
}

export async function lasMorgonfalt(db: StadigDatabas): Promise<Morgonfalt[]> {
  return tolkaMorgonfalt(await lasMeta<unknown>(db, META_MORGONFALT))
}

export async function sparaMorgonfalt(db: StadigDatabas, falt: readonly Morgonfalt[]): Promise<void> {
  await sattMeta(db, META_MORGONFALT, MORGONFALT.filter((f) => falt.includes(f)))
}
