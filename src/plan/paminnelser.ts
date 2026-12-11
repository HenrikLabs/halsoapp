/**
 * Påminnelser som följer av planen. Visas i Idag-vyn (inga push-notiser). Rena funktioner.
 * - Ta fram: en portion i frysen ska ätas i dag eller i morgon.
 * - Laga: en planerad tillagning i dag, eller en som skulle ha lagats de senaste dagarna.
 * - Ät eller frys: kylportioner som legat minst `kylDagar` dagar och inte ska ätas i dag.
 */
import { dagarMellan, laggTillDagar, type Datum } from '../lib/datum'
import type { Maltid, Maltidstyp } from '../db/typer'
import type { Planlage } from './andringar'
import { MALTIDSNAMN, portionensMaltid } from './maltider'
import { dagarIKylen } from './portioner'

/** Försenade tillagningar visas så här många dagar bakåt. */
export const FORSENAD_DAGAR = 7

export type Paminnelse =
  | { sort: 'tina'; nyckel: string; portionId: string; maltid: Maltid; receptNamn: string; imorgon: boolean }
  | { sort: 'laga'; nyckel: string; tillagningId: string; receptNamn: string; portioner: number; dagarSen: number }
  | { sort: 'kyl'; nyckel: string; tillagningId: string; portionIds: string[]; receptNamn: string; dagar: number }

const TYPORDNING: Record<Maltidstyp, number> = { frukost: 0, lunch: 1, middag: 2, mellanmal: 3 }

export function paminnelser(lage: Planlage, idag: Datum, kylDagar: number): Paminnelse[] {
  const tillagningar = new Map(lage.tillagningar.map((t) => [t.id, t]))
  const imorgon = laggTillDagar(idag, 1)
  const resultat: Paminnelse[] = []

  for (const t of lage.tillagningar) {
    if (t.status !== 'planerad') continue
    const sen = dagarMellan(t.datum, idag)
    if (sen < 0 || sen > FORSENAD_DAGAR) continue
    resultat.push({ sort: 'laga', nyckel: `laga-${t.id}`, tillagningId: t.id, receptNamn: t.receptNamn, portioner: t.portioner, dagarSen: sen })
  }

  const tina = lage.maltider
    .filter((m) => m.status === 'planerad' && (m.datum === idag || m.datum === imorgon) && m.innehall.sort === 'portion')
    .sort((a, b) => a.datum.localeCompare(b.datum) || TYPORDNING[a.typ] - TYPORDNING[b.typ])
  for (const m of tina) {
    if (m.innehall.sort !== 'portion') continue
    const portionId = m.innehall.portionId
    const p = lage.portioner.find((x) => x.id === portionId)
    if (!p || p.plats !== 'frys' || p.status !== 'tillganglig') continue
    const t = tillagningar.get(p.tillagningId)
    resultat.push({ sort: 'tina', nyckel: `tina-${p.id}`, portionId: p.id, maltid: m, receptNamn: t?.receptNamn ?? 'portion', imorgon: m.datum === imorgon })
  }

  const kyl = new Map<string, { portionIds: string[]; dagar: number }>()
  for (const p of lage.portioner) {
    const t = tillagningar.get(p.tillagningId)
    const dagar = dagarIKylen(p, t, idag)
    if (dagar === null || dagar < kylDagar) continue
    const maltid = portionensMaltid(lage, p.id)
    if (maltid && maltid.datum <= idag) continue
    const grupp = kyl.get(p.tillagningId) ?? { portionIds: [], dagar }
    grupp.portionIds.push(p.id)
    grupp.dagar = Math.max(grupp.dagar, dagar)
    kyl.set(p.tillagningId, grupp)
  }
  for (const [tillagningId, g] of kyl) {
    resultat.push({ sort: 'kyl', nyckel: `kyl-${tillagningId}`, tillagningId, portionIds: g.portionIds, receptNamn: tillagningar.get(tillagningId)?.receptNamn ?? 'portion', dagar: g.dagar })
  }
  return resultat
}

/** Text för en påminnelse, kort och saklig. */
export function paminnelsetext(p: Paminnelse): string {
  switch (p.sort) {
    case 'tina':
      return `Ta fram ${p.receptNamn.toLocaleLowerCase('sv')} ur frysen till ${p.imorgon ? 'i morgon' : 'i dag'}`
    case 'laga':
      if (p.dagarSen === 0) return `Laga ${p.receptNamn.toLocaleLowerCase('sv')} i dag, ${p.portioner} portioner`
      return `${p.receptNamn} skulle lagas ${p.dagarSen === 1 ? 'i går' : `för ${p.dagarSen} dagar sedan`}`
    case 'kyl': {
      const antal = p.portionIds.length === 1 ? '1 portion' : `${p.portionIds.length} portioner`
      return `${p.receptNamn}, ${antal} i kylen sedan ${p.dagar} dagar – ät eller frys`
    }
  }
}

/** Påminnelsen som rubrik och kort undertext, för raderna under Att göra. */
export function paminnelsedelar(p: Paminnelse): { titel: string; sub: string } {
  const portioner = (n: number) => (n === 1 ? '1 portion' : `${n} portioner`)
  switch (p.sort) {
    case 'tina':
      return { titel: `Ta fram ${p.receptNamn.toLocaleLowerCase('sv')} ur frysen`, sub: `Till ${MALTIDSNAMN[p.maltid.typ].toLocaleLowerCase('sv')} ${p.imorgon ? 'i morgon' : 'i dag'}` }
    case 'laga':
      return {
        titel: p.dagarSen === 0 ? `Laga ${p.receptNamn.toLocaleLowerCase('sv')} i dag` : `${p.receptNamn} skulle lagas ${p.dagarSen === 1 ? 'i går' : `för ${p.dagarSen} dagar sedan`}`,
        sub: portioner(p.portioner),
      }
    case 'kyl':
      return { titel: `${p.receptNamn} i kylen sedan ${p.dagar} dagar`, sub: `${portioner(p.portionIds.length)} · ät eller frys` }
  }
}
