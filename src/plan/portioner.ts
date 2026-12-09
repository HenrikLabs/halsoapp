/**
 * Portioner i kyl och frys: flytta, släng, ta bort och inventering. Rena funktioner.
 * Släng = portionen fanns men slängdes (sparas som kastad). Ta bort = portionen fanns aldrig.
 */
import { dagarMellan, type Datum } from '../lib/datum'
import type { Maltid, Portion, Tillagning } from '../db/typer'
import type { Arbetskopia, Planlage } from './andringar'
import { portionensMaltid } from './maltider'

/** Flyttar en portion till kylen eller frysen. Tas den ur frysen räknas kylhållbarheten från i dag. */
export function flyttaPortion(kopia: Arbetskopia, portionId: string, plats: Portion['plats'], datum: Datum): void {
  const p = kopia.hamta('portion', portionId)
  if (!p || p.plats === plats) return
  const lagad = p.status !== 'kommande'
  if (plats === 'frys') kopia.andra('portion', p.id, { plats, frystDatum: lagad ? datum : null, tinadDatum: null })
  else kopia.andra('portion', p.id, { plats, tinadDatum: lagad ? datum : null })
}

/** Tar bort en planerad måltid som skulle äta portionen. Genomförda måltider rörs inte. */
function slappPlaneradMaltid(kopia: Arbetskopia, portionId: string): void {
  const maltid = portionensMaltid(kopia.lage(), portionId)
  if (maltid?.status === 'planerad') kopia.taBort('maltid', maltid.id)
}

/** Slänger en portion. Den sparas som kastad, och en planerad måltid som skulle äta den tas bort. */
export function slangPortion(kopia: Arbetskopia, portionId: string): string | null {
  const p = kopia.hamta('portion', portionId)
  if (!p) return null
  if (p.status === 'uppaten') return 'Portionen är redan uppäten.'
  slappPlaneradMaltid(kopia, p.id)
  kopia.andra('portion', p.id, { status: 'kastad' })
  return null
}

/**
 * Tar bort en portion som aldrig fanns (t.ex. om rätten räckte till färre portioner).
 * Tillagningens antal minskas. Har den inga portioner kvar tas den bort.
 */
export function taBortPortion(kopia: Arbetskopia, portionId: string): string | null {
  const p = kopia.hamta('portion', portionId)
  if (!p) return null
  if (p.status === 'uppaten') return 'Portionen är redan uppäten.'
  slappPlaneradMaltid(kopia, p.id)
  for (const m of kopia.alla('maltid')) {
    if (m.innehall.sort === 'portion' && m.innehall.portionId === p.id) kopia.taBort('maltid', m.id)
  }
  kopia.taBort('portion', p.id)
  const t = kopia.hamta('tillagning', p.tillagningId)
  if (t) {
    const kvar = kopia.alla('portion').filter((x) => x.tillagningId === t.id).length
    if (kvar === 0) kopia.taBort('tillagning', t.id)
    else kopia.andra('tillagning', t.id, { portioner: kvar })
  }
  return null
}

/** Antal dagar portionen har legat i kylen: från tining, annars från tillagningen. null = okänt eller inte i kylen. */
export function dagarIKylen(p: Portion, t: Tillagning | undefined, idag: Datum): number | null {
  if (p.plats !== 'kyl' || p.status !== 'tillganglig') return null
  const fran = p.tinadDatum ?? t?.lagadDatum ?? null
  return fran === null ? null : dagarMellan(fran, idag)
}

export interface Inventeringsrad {
  portion: Portion
  /** Den planerade måltid som ska äta portionen, om någon. */
  maltid: Maltid | undefined
  dagarIKylen: number | null
  /** Dagar sedan portionen frystes. */
  dagarIFrysen: number | null
}

export interface Inventeringsgrupp {
  tillagning: Tillagning
  kyl: Inventeringsrad[]
  frys: Inventeringsrad[]
}

/**
 * Det som finns, eller ska finnas, i kyl och frys: portioner som är tillgängliga eller kommande,
 * grupperade per tillagning. Lagade först, äldst först.
 */
export function inventering(lage: Planlage, idag: Datum): Inventeringsgrupp[] {
  const tillagningar = new Map(lage.tillagningar.map((t) => [t.id, t]))
  const grupper = new Map<string, Inventeringsgrupp>()
  for (const p of lage.portioner) {
    if (p.status !== 'tillganglig' && p.status !== 'kommande') continue
    const t = tillagningar.get(p.tillagningId)
    if (!t) continue
    const maltid = portionensMaltid(lage, p.id)
    if (maltid?.status === 'genomford') continue
    const grupp = grupper.get(t.id) ?? { tillagning: t, kyl: [], frys: [] }
    const rad: Inventeringsrad = {
      portion: p,
      maltid,
      dagarIKylen: dagarIKylen(p, t, idag),
      dagarIFrysen: p.plats === 'frys' && p.frystDatum ? dagarMellan(p.frystDatum, idag) : null,
    }
    grupp[p.plats].push(rad)
    grupper.set(t.id, grupp)
  }
  const ordning = (r: Inventeringsrad) => r.maltid?.datum ?? '9999'
  for (const g of grupper.values()) {
    g.kyl.sort((a, b) => ordning(a).localeCompare(ordning(b)))
    g.frys.sort((a, b) => ordning(a).localeCompare(ordning(b)))
  }
  const lagad = (g: Inventeringsgrupp) => (g.tillagning.status === 'lagad' ? 0 : 1)
  return [...grupper.values()].sort(
    (a, b) =>
      lagad(a) - lagad(b) ||
      (a.tillagning.lagadDatum ?? a.tillagning.datum).localeCompare(b.tillagning.lagadDatum ?? b.tillagning.datum) ||
      a.tillagning.receptNamn.localeCompare(b.tillagning.receptNamn, 'sv'),
  )
}
