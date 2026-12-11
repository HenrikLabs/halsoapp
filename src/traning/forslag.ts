/**
 * Förslagen i Utveckling → Aktivitet visas ett i taget, som i Insikter. Förslaget om stegmålet
 * kommer först, sedan förslagen om träningsprogrammet i programmets ordning. Nästa förslag
 * visas när det första är besvarat (godkänt eller Inte nu).
 */
import type { Progressionsforslag } from './progression'
import type { Stegforslag } from './stegmal'

export type Aktivitetsforslag<P = Progressionsforslag> =
  | { typ: 'steg'; forslag: Stegforslag }
  | { typ: 'progression'; forslag: P }

export function forslagITur<P>(
  steg: Stegforslag | null,
  progression: readonly P[],
): { visas: Aktivitetsforslag<P> | null; vantar: number } {
  const alla: Aktivitetsforslag<P>[] = [
    ...(steg ? [{ typ: 'steg' as const, forslag: steg }] : []),
    ...progression.map((forslag) => ({ typ: 'progression' as const, forslag })),
  ]
  return { visas: alla[0] ?? null, vantar: Math.max(0, alla.length - 1) }
}
