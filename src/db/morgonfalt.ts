/**
 * Vilka frivilliga fält som visas direkt i morgonregistreringen.
 * Sparas i meta under nyckeln `morgonfalt`. Övriga fält ligger bakom ”+ …”.
 */
import { lasMeta, sattMeta, type StadigDatabas } from './databas'

/** I samma ordning som i formuläret. */
export const MORGONFALT = ['sovn', 'foljsamhet', 'energi', 'hunger', 'mattnad', 'kommentar', 'taggar'] as const
export type Morgonfalt = (typeof MORGONFALT)[number]

export const STANDARD_MORGONFALT: readonly Morgonfalt[] = ['energi', 'hunger', 'taggar']

/**
 * Markeringen ”taggar” kom i fas 7b. Listor som sparades före den känner inte till fältet,
 * så det visas tills man aktivt döljer det. Då sparas denna markör.
 */
const TAGGAR_DOLDA = 'ej:taggar'

export const META_MORGONFALT = 'morgonfalt'

/** Namn i gränssnittet. */
export const MORGONFALT_NAMN: Record<Morgonfalt, string> = {
  sovn: 'Sömn',
  energi: 'Energi',
  hunger: 'Hunger',
  mattnad: 'Mättnad',
  foljsamhet: 'Kostplanen',
  kommentar: 'Kommentar',
  taggar: 'Markera dagen',
}

/** Tolkar det sparade värdet. Inget sparat ger standard. Okända värden tas bort, ordningen följer MORGONFALT. */
export function tolkaMorgonfalt(varde: unknown): Morgonfalt[] {
  if (!Array.isArray(varde)) return [...STANDARD_MORGONFALT]
  const visaTaggar = varde.includes('taggar') || !varde.includes(TAGGAR_DOLDA)
  return MORGONFALT.filter((f) => (f === 'taggar' ? visaTaggar : varde.includes(f)))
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
  const lista: string[] = MORGONFALT.filter((f) => falt.includes(f))
  if (!falt.includes('taggar')) lista.push(TAGGAR_DOLDA)
  await sattMeta(db, META_MORGONFALT, lista)
}
