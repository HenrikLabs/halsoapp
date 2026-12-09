/**
 * Tillagningar: planera, föreslå fördelning, ändra antal portioner, markera lagad, ta bort.
 * Ingredienserna hör till tillagningen och räknas en gång; näringen hör till måltiderna. Rena funktioner.
 */
import { laggTillDagar, type Datum } from '../lib/datum'
import type { Maltid, Recept, Tillagning } from '../db/typer'
import type { Arbetskopia, Planlage } from './andringar'
import { maltidPa, markeraLagadIKopia, portionensMaltid, sattInnehall, type Nyttid, type Plats } from './maltider'

export interface Fordelning {
  /** Platser som får en portion var. */
  maltider: Plats[]
  /** Portioner som fryses direkt. */
  frys: number
}

/**
 * Förslag: middag samma dag och följande dagar så länge kylhållbarheten räcker, bara på lediga
 * middagar. Resten fryses. Exempel: 4 portioner på söndag, 3 dagars hållbarhet →
 * middag sön, mån, tis och 1 i frysen.
 */
export function foreslaFordelning(
  lage: Pick<Planlage, 'maltider'>,
  datum: Datum,
  portioner: number,
  kylDagar: number,
): Fordelning {
  const maltider: Plats[] = []
  for (let d = 0; d < Math.max(1, kylDagar) && maltider.length < portioner; d++) {
    const plats: Plats = { datum: laggTillDagar(datum, d), typ: 'middag' }
    const dar = maltidPa(lage, plats)
    if (!dar || dar.status === 'ej_aten') maltider.push(plats)
  }
  return { maltider, frys: Math.max(0, portioner - maltider.length) }
}

/**
 * Planerar en tillagning. Portionerna läggs på de valda måltiderna (som ersätter det som stod där),
 * `frys` portioner fryses och resten blir rester i kylen.
 */
export function planeraTillagning(
  kopia: Arbetskopia,
  recept: Pick<Recept, 'id' | 'namn' | 'naringPerPortion'>,
  datum: Datum,
  portioner: number,
  fordelning: Fordelning,
  nyttId: Nyttid,
): Tillagning {
  const antal = Math.max(1, Math.round(portioner))
  const tillagning = kopia.satt('tillagning', {
    id: nyttId(),
    receptId: recept.id,
    receptNamn: recept.namn,
    naringPerPortion: { ...recept.naringPerPortion },
    datum,
    portioner: antal,
    status: 'planerad',
    lagadDatum: null,
  })
  const platser = fordelning.maltider.slice(0, antal)
  const frys = Math.min(fordelning.frys, antal - platser.length)
  for (let i = 0; i < antal; i++) {
    const plats = i >= antal - frys ? 'frys' : 'kyl'
    const portion = kopia.satt('portion', { id: nyttId(), tillagningId: tillagning.id, plats, status: 'kommande', frystDatum: null, tinadDatum: null })
    const maltid = platser[i]
    if (maltid) sattInnehall(kopia, maltid, { sort: 'portion', portionId: portion.id }, nyttId)
  }
  return tillagning
}

/** Ändrar dagen för en planerad tillagning. */
export function flyttaTillagning(kopia: Arbetskopia, tillagningId: string, datum: Datum): void {
  const t = kopia.hamta('tillagning', tillagningId)
  if (t && t.datum !== datum) kopia.andra('tillagning', t.id, { datum })
}

/**
 * Ändrar antalet portioner. Fler: nya portioner i kylen. Färre: lediga portioner tas bort, först
 * rester i kylen, sedan i frysen. Ger ett felmeddelande om för många portioner redan är bokade.
 */
export function andraPortioner(kopia: Arbetskopia, tillagningId: string, antal: number, nyttId: Nyttid): string | null {
  const t = kopia.hamta('tillagning', tillagningId)
  if (!t) return 'Tillagningen finns inte.'
  const nytt = Math.round(antal)
  if (nytt < 1) return 'Minst 1 portion.'
  const egna = kopia.alla('portion').filter((p) => p.tillagningId === t.id && p.status !== 'kastad')
  const status = t.status === 'lagad' ? 'tillganglig' : 'kommande'
  if (nytt > egna.length) {
    for (let i = egna.length; i < nytt; i++) {
      kopia.satt('portion', { id: nyttId(), tillagningId: t.id, plats: 'kyl', status, frystDatum: null, tinadDatum: null })
    }
  } else if (nytt < egna.length) {
    const lediga = egna
      .filter((p) => p.status !== 'uppaten' && !portionensMaltid(kopia.lage(), p.id))
      .sort((a, b) => (a.plats === b.plats ? 0 : a.plats === 'kyl' ? -1 : 1))
    const taBort = egna.length - nytt
    if (lediga.length < taBort) {
      const bokade = egna.length - lediga.length
      return `${bokade} portioner är redan bokade på måltider eller uppätna. Ta bort dem från måltiderna först.`
    }
    for (const p of lediga.slice(0, taBort)) kopia.taBort('portion', p.id)
  }
  const kastade = kopia.alla('portion').filter((p) => p.tillagningId === t.id && p.status === 'kastad').length
  kopia.andra('tillagning', t.id, { portioner: nytt + kastade })
  return null
}

/** Markerar tillagningen som lagad. Näringen låses (receptets aktuella värden om receptet anges). */
export function markeraLagad(kopia: Arbetskopia, tillagningId: string, datum: Datum, recept?: Pick<Recept, 'naringPerPortion'>): void {
  const t = kopia.hamta('tillagning', tillagningId)
  if (!t || t.status === 'lagad') return
  if (recept) kopia.andra('tillagning', t.id, { naringPerPortion: { ...recept.naringPerPortion } })
  markeraLagadIKopia(kopia, tillagningId, datum)
}

/** Tar bort en planerad tillagning med dess portioner och de måltider som skulle äta dem. */
export function taBortTillagning(kopia: Arbetskopia, tillagningId: string): string | null {
  const t = kopia.hamta('tillagning', tillagningId)
  if (!t) return null
  if (t.status === 'lagad') return 'Tillagningen är redan lagad. Släng eller ta bort portionerna i stället.'
  for (const p of kopia.alla('portion').filter((x) => x.tillagningId === t.id)) {
    for (const m of kopia.alla('maltid')) {
      if (m.innehall.sort === 'portion' && m.innehall.portionId === p.id) kopia.taBort('maltid', m.id)
    }
    kopia.taBort('portion', p.id)
  }
  kopia.taBort('tillagning', t.id)
  return null
}

/** Följer en planerad tillagning receptets aktuella näring? Lagade tillagningar är låsta. */
export function uppdateraPlaneradNaring(kopia: Arbetskopia, recept: Pick<Recept, 'id' | 'namn' | 'naringPerPortion'>): void {
  for (const t of kopia.alla('tillagning')) {
    if (t.receptId !== recept.id || t.status !== 'planerad') continue
    if (JSON.stringify(t.naringPerPortion) === JSON.stringify(recept.naringPerPortion) && t.receptNamn === recept.namn) continue
    kopia.andra('tillagning', t.id, { naringPerPortion: { ...recept.naringPerPortion }, receptNamn: recept.namn })
  }
}

/** Måltiderna som äter tillagningens portioner, i datumordning. */
export function tillagningensMaltider(lage: Pick<Planlage, 'maltider' | 'portioner'>, tillagningId: string): Maltid[] {
  const egna = new Set(lage.portioner.filter((p) => p.tillagningId === tillagningId).map((p) => p.id))
  return lage.maltider
    .filter((m) => m.innehall.sort === 'portion' && egna.has(m.innehall.portionId) && m.status !== 'ej_aten')
    .sort((a, b) => a.datum.localeCompare(b.datum))
}
