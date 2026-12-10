/**
 * Import av veckomeny: tolkning, förhandsgranskning och tillämpning på en arbetskopia.
 * Rena funktioner. Formatet beskrivs i docs/IMPORTFORMAT.md avsnitt 4.
 *
 * - Recept matchas på namn mot biblioteket. Ett recept som bara finns i samma import måste
 *   importeras först (förhandsgranskningen säger det).
 * - En standardmåltid som saknas skapas med näringen ur menyns lista `standardmaltider`, annars utan
 *   näring (okänd, aldrig 0). En standardmåltid som redan finns ändras aldrig.
 * - Matsalsvärden kopieras från inställningarna, som när man väljer matsal i veckan.
 * - Fler måltider (plus frysportioner) än tillagningen har portioner ger fel.
 * - Finns en planerad måltid redan på platsen väljer användaren Ersätt eller Behåll.
 *   En måltid som redan är registrerad (genomförd eller ej äten) rörs aldrig.
 * - En tillagning av samma recept samma dag som redan finns hoppas över, så att samma meny
 *   inte ger dubbla ingredienser om den importeras två gånger.
 */
import type { Maltid, Maltidsinnehall, Maltidstyp, Naring, Profil, Recept, Standardmaltid } from '../db/typer'
import { tolkaNaring } from '../recept/import'
import { arGiltigtDatum, formateraDatum, type Datum } from '../lib/datum'
import { normaliseraNamn } from '../recept/sok'
import type { Arbetskopia, Planlage } from './andringar'
import { MALTIDSNAMN, MALTIDSTYPER, maltidPa, matsalsinnehall, sattInnehall, type Nyttid, type Plats } from './maltider'
import { planeraTillagning } from './tillagning'

export type Krockval = 'behall' | 'ersatt'

export interface Tillagningsrad {
  ref: string
  receptNamn: string
  receptId: string | null
  datum: Datum
  portioner: number
  frys: number
  /** Receptet finns bara i samma import och måste importeras först. */
  vantarPaRecept: boolean
  /** Samma recept samma dag finns redan i planen. */
  finnsRedan: boolean
  fel: string | null
}

type Innehallsutkast =
  | { sort: 'portion'; ref: string }
  | { sort: 'standard'; namn: string }
  | { sort: 'matsal'; storlek: 'latt' | 'normal' | 'stor'; beskrivning: string | null }
  | { sort: 'ute'; beskrivning: string | null; kcal: number | null }
  | { sort: 'okant' }

export interface Maltidsrad {
  nummer: number
  plats: Plats
  innehall: Innehallsutkast | null
  text: string
  /** En planerad måltid finns redan på platsen. */
  krock: Maltid | null
  /** Hoppas över utan val: platsen är redan registrerad, eller tillagningen finns redan. */
  hoppasOver: string | null
  fel: string | null
}

export interface Veckomenyplan {
  namn: string
  fel: string[]
  tillagningar: Tillagningsrad[]
  maltider: Maltidsrad[]
  /** Standardmåltider som saknas i appen och skapas: med näring från menyn, annars utan (okänd). */
  nyaStandard: NyStandardmaltid[]
  /** Standardmåltider i menyns lista som redan finns i appen. Appens version behålls. */
  befintligaStandard: string[]
  /** Recept som följer med i samma veckomeny (importeras som vanliga recept). */
  receptdata: unknown[]
}

export interface NyStandardmaltid {
  namn: string
  typ: Maltidstyp
  beskrivning: string | null
  naring: Naring
  varningar: string[]
}

export interface Veckomenyresultat {
  tillagningar: number
  maltider: number
  nyaStandard: number
}

type Receptinfo = Pick<Recept, 'id' | 'namn' | 'naringPerPortion' | 'arkiverad'>

const STORLEKAR = ['latt', 'normal', 'stor'] as const
const SORTER = ['portion', 'standard', 'matsal', 'ute', 'okant'] as const

const arObjekt = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const text = (v: unknown): string | null => (typeof v === 'string' && v.trim() !== '' ? v.trim() : null)
const heltal = (v: unknown): number | null => (typeof v === 'number' && Number.isInteger(v) ? v : null)

/**
 * Tolkar en veckomeny mot det som redan finns. `importrecept` är namnen på giltiga recept i samma
 * import som ännu inte finns i biblioteket.
 */
export function tolkaVeckomeny(
  radata: unknown,
  lage: Pick<Planlage, 'tillagningar' | 'maltider' | 'standardmaltider'>,
  recept: readonly Receptinfo[],
  importrecept: readonly string[],
): Veckomenyplan {
  const plan: Veckomenyplan = { namn: 'Veckomeny', fel: [], tillagningar: [], maltider: [], nyaStandard: [], befintligaStandard: [], receptdata: [] }
  if (!arObjekt(radata)) {
    plan.fel.push('Veckomenyn är inte ett objekt.')
    return plan
  }
  plan.namn = text(radata.namn) ?? 'Veckomeny'
  if (Array.isArray(radata.recept)) plan.receptdata = radata.recept
  const tillagningsdata = radata.tillagningar === undefined ? [] : radata.tillagningar
  const maltidsdata = radata.maltider === undefined ? [] : radata.maltider
  if (!Array.isArray(tillagningsdata)) plan.fel.push('”tillagningar” ska vara en lista.')
  if (!Array.isArray(maltidsdata)) plan.fel.push('”maltider” ska vara en lista.')
  const standarddata = radata.standardmaltider === undefined ? [] : radata.standardmaltider
  if (!Array.isArray(standarddata)) plan.fel.push('”standardmaltider” ska vara en lista.')
  if (plan.fel.length > 0) return plan

  const biblioteket = new Map<string, Receptinfo>()
  for (const r of recept) {
    const n = normaliseraNamn(r.namn)
    const fore = biblioteket.get(n)
    if (!fore || (fore.arkiverad && !r.arkiverad)) biblioteket.set(n, r)
  }
  const iImporten = new Set(importrecept.map(normaliseraNamn))

  // Tillagningar
  const perRef = new Map<string, Tillagningsrad>()
  for (const [i, t] of (tillagningsdata as unknown[]).entries()) {
    const rad: Tillagningsrad = { ref: '', receptNamn: '', receptId: null, datum: '', portioner: 0, frys: 0, vantarPaRecept: false, finnsRedan: false, fel: null }
    plan.tillagningar.push(rad)
    if (!arObjekt(t)) {
      rad.fel = `Tillagning ${i + 1} är inte ett objekt.`
      continue
    }
    rad.ref = text(t.ref) ?? ''
    rad.receptNamn = text(t.recept) ?? ''
    rad.datum = typeof t.datum === 'string' ? t.datum : ''
    rad.portioner = heltal(t.portioner) ?? 0
    rad.frys = t.frys === undefined || t.frys === null ? 0 : (heltal(t.frys) ?? -1)
    if (rad.ref === '') rad.fel = 'Saknar ”ref”.'
    else if (perRef.has(rad.ref)) rad.fel = `”${rad.ref}” finns två gånger.`
    else if (rad.receptNamn === '') rad.fel = 'Saknar receptets namn.'
    else if (!arGiltigtDatum(rad.datum)) rad.fel = `Ogiltigt datum: ${String(t.datum)}`
    else if (rad.portioner < 1 || rad.portioner > 50) rad.fel = 'Portioner ska vara ett heltal 1–50.'
    else if (rad.frys < 0 || rad.frys > rad.portioner) rad.fel = '”frys” ska vara ett heltal från 0 till antalet portioner.'
    if (rad.ref !== '' && !perRef.has(rad.ref)) perRef.set(rad.ref, rad)
    if (rad.fel) continue

    const match = biblioteket.get(normaliseraNamn(rad.receptNamn))
    if (match) {
      rad.receptId = match.id
      rad.receptNamn = match.namn
      rad.finnsRedan = lage.tillagningar.some((f) => f.receptId === match.id && f.datum === rad.datum && f.status !== 'struken')
    } else if (iImporten.has(normaliseraNamn(rad.receptNamn))) {
      rad.vantarPaRecept = true
    } else {
      rad.fel = `Receptet ”${rad.receptNamn}” finns inte i biblioteket.`
    }
  }

  // Måltider
  const standardPerNamn = new Map<string, Standardmaltid>()
  for (const s of lage.standardmaltider) {
    const n = normaliseraNamn(s.namn)
    const fore = standardPerNamn.get(n)
    if (!fore || (fore.arkiverad && !s.arkiverad)) standardPerNamn.set(n, s)
  }
  // Standardmåltider med näring i menyn. De som redan finns i appen rörs inte.
  const definierade = new Map<string, { namn: string; typ: Maltidstyp | null; beskrivning: string | null; naring: Naring; varningar: string[] }>()
  for (const [i, d] of (standarddata as unknown[]).entries()) {
    const namn = arObjekt(d) ? text(d.namn) : null
    if (!arObjekt(d) || !namn) {
      plan.fel.push(`Standardmåltid ${i + 1} saknar namn.`)
      continue
    }
    const n = normaliseraNamn(namn)
    if (standardPerNamn.has(n)) {
      if (!plan.befintligaStandard.includes(standardPerNamn.get(n)!.namn)) plan.befintligaStandard.push(standardPerNamn.get(n)!.namn)
      continue
    }
    if (definierade.has(n)) {
      plan.fel.push(`Standardmåltiden ”${namn}” finns två gånger. Den andra används inte.`)
      continue
    }
    const typ = d.typ === undefined || d.typ === null ? null : (d.typ as Maltidstyp)
    const varningar: string[] = []
    if (typ !== null && !MALTIDSTYPER.includes(typ)) varningar.push(`Okänd måltidstyp ”${String(d.typ)}” – typen tas från menyn.`)
    const naring = tolkaNaring(d.naring, varningar)
    definierade.set(n, { namn, typ: typ !== null && MALTIDSTYPER.includes(typ) ? typ : null, beskrivning: text(d.beskrivning), naring, varningar })
  }
  const nyaStandard = new Map<string, NyStandardmaltid>()
  const nyStandard = (namn: string, typ: Maltidstyp | null): NyStandardmaltid => {
    const d = definierade.get(normaliseraNamn(namn))
    return {
      namn: d?.namn ?? namn,
      typ: d?.typ ?? typ ?? 'frukost',
      beskrivning: d?.beskrivning ?? null,
      naring: d?.naring ?? { kcal: null, protein: null, kolhydrater: null, fett: null, fiber: null },
      varningar: d?.varningar ?? [],
    }
  }
  const upptagna = new Set<string>()
  const antalPerRef = new Map<string, number>()

  for (const [i, m] of (maltidsdata as unknown[]).entries()) {
    const rad: Maltidsrad = { nummer: i + 1, plats: { datum: '', typ: 'middag' }, innehall: null, text: '', krock: null, hoppasOver: null, fel: null }
    plan.maltider.push(rad)
    if (!arObjekt(m)) {
      rad.fel = 'Inte ett objekt.'
      continue
    }
    const datum = typeof m.datum === 'string' ? m.datum : ''
    const typ = m.typ as Maltidstyp
    const sort = m.sort as (typeof SORTER)[number]
    rad.plats = { datum, typ }
    if (!arGiltigtDatum(datum)) {
      rad.fel = `Ogiltigt datum: ${String(m.datum)}`
      continue
    }
    if (!MALTIDSTYPER.includes(typ)) {
      rad.fel = `Okänd måltidstyp: ${String(m.typ)}`
      continue
    }
    if (!SORTER.includes(sort)) {
      rad.fel = `Okänd sort: ${String(m.sort)}`
      continue
    }
    const beskrivning = text(m.beskrivning)

    switch (sort) {
      case 'portion': {
        const ref = text(m.tillagning) ?? ''
        const t = perRef.get(ref)
        rad.innehall = { sort: 'portion', ref }
        rad.text = t?.receptNamn || ref
        if (!t) rad.fel = `Tillagningen ”${ref}” finns inte i menyn.`
        else if (t.fel) rad.fel = 'Tillagningen kan inte importeras.'
        else if (t.finnsRedan) rad.hoppasOver = 'Tillagningen finns redan.'
        else if (datum < t.datum) rad.fel = `Äts före den lagas (${formateraDatum(t.datum, 'kort')}).`
        if (t && !rad.fel) antalPerRef.set(ref, (antalPerRef.get(ref) ?? 0) + 1)
        break
      }
      case 'standard': {
        const namn = text(m.standard)
        if (!namn) {
          rad.fel = 'Saknar standardmåltidens namn.'
          break
        }
        const finns = standardPerNamn.get(normaliseraNamn(namn))
        const visas = finns?.namn ?? definierade.get(normaliseraNamn(namn))?.namn ?? namn
        rad.innehall = { sort: 'standard', namn: visas }
        rad.text = visas
        if (!finns && !nyaStandard.has(normaliseraNamn(namn))) nyaStandard.set(normaliseraNamn(namn), nyStandard(namn, typ))
        break
      }
      case 'matsal': {
        const storlek = m.storlek === undefined ? 'normal' : (m.storlek as (typeof STORLEKAR)[number])
        if (!STORLEKAR.includes(storlek)) {
          rad.fel = `Okänd storlek: ${String(m.storlek)}`
          break
        }
        rad.innehall = { sort: 'matsal', storlek, beskrivning }
        rad.text = `Matsal, ${{ latt: 'lätt', normal: 'normal', stor: 'stor' }[storlek]}${beskrivning ? ` – ${beskrivning}` : ''}`
        break
      }
      case 'ute': {
        const kcal = typeof m.kcal === 'number' && m.kcal >= 0 ? m.kcal : null
        rad.innehall = { sort: 'ute', beskrivning, kcal }
        rad.text = `Äts ute${beskrivning ? ` – ${beskrivning}` : ''}`
        break
      }
      case 'okant':
        rad.innehall = { sort: 'okant' }
        rad.text = 'Okänt'
        break
    }
    if (rad.fel) continue

    const nyckel = `${datum}|${typ}`
    if (upptagna.has(nyckel)) {
      rad.fel = `Två måltider på ${MALTIDSNAMN[typ].toLowerCase()} samma dag.`
      if (rad.innehall?.sort === 'portion') antalPerRef.set(rad.innehall.ref, (antalPerRef.get(rad.innehall.ref) ?? 1) - 1)
      continue
    }
    upptagna.add(nyckel)
    const dar = maltidPa(lage, rad.plats)
    if (dar && dar.status !== 'planerad') rad.hoppasOver ??= 'Redan registrerad.'
    else if (dar) rad.krock = dar
  }

  // Fler måltider än portioner
  for (const t of perRef.values()) {
    const antal = antalPerRef.get(t.ref) ?? 0
    if (!t.fel && antal + t.frys > t.portioner) {
      t.fel = `${antal} måltider${t.frys > 0 ? ` och ${t.frys} i frysen` : ''}, men bara ${t.portioner} portioner.`
      for (const m of plan.maltider) {
        if (m.innehall?.sort === 'portion' && m.innehall.ref === t.ref && !m.fel) m.fel = 'Tillagningen kan inte importeras.'
      }
    }
  }
  // Standardmåltider i menyns lista som ingen måltid använder skapas också.
  for (const [n, d] of definierade) if (!nyaStandard.has(n)) nyaStandard.set(n, nyStandard(d.namn, null))
  plan.nyaStandard = [...nyaStandard.values()]
  return plan
}

/** Kan planen importeras nu? Recept i samma import måste importeras först. */
export function vantarPaRecept(plan: Veckomenyplan): string[] {
  return plan.tillagningar.filter((t) => t.vantarPaRecept && !t.fel).map((t) => t.receptNamn)
}

/** Antal tillagningar och måltider som skulle sparas med det valda krockvalet. */
export function raknaVeckomeny(plan: Veckomenyplan, krockval: Krockval): Veckomenyresultat {
  const tillagningar = plan.tillagningar.filter((t) => !t.fel && !t.finnsRedan && !t.vantarPaRecept).length
  const maltider = plan.maltider.filter((m) => !m.fel && !m.hoppasOver && (!m.krock || krockval === 'ersatt')).length
  return { tillagningar, maltider, nyaStandard: plan.nyaStandard.length }
}

/** Sparar veckomenyn i arbetskopian. Tillagningar som väntar på recept hoppas över. */
export function tillampaVeckomeny(
  kopia: Arbetskopia,
  plan: Veckomenyplan,
  krockval: Krockval,
  recept: readonly Receptinfo[],
  profil: Pick<Profil, 'matsal'> | undefined,
  nyttId: Nyttid,
): Veckomenyresultat {
  const resultat: Veckomenyresultat = { tillagningar: 0, maltider: 0, nyaStandard: 0 }
  const receptPerId = new Map(recept.map((r) => [r.id, r]))
  const anvands = (m: Maltidsrad) => !m.fel && !m.hoppasOver && (!m.krock || krockval === 'ersatt')

  // Nya standardmåltider: med näring från menyn, annars okänd.
  const standard = new Map(kopia.alla('standardmaltid').map((s) => [normaliseraNamn(s.namn), s]))
  for (const n of plan.nyaStandard) {
    if (standard.has(normaliseraNamn(n.namn))) continue
    const ny = kopia.satt('standardmaltid', { id: nyttId(), namn: n.namn, typ: n.typ, beskrivning: n.beskrivning, naring: { ...n.naring }, arkiverad: false })
    standard.set(normaliseraNamn(n.namn), ny)
    resultat.nyaStandard++
  }

  // Tillagningar med sina måltider.
  for (const t of plan.tillagningar) {
    const r = t.receptId ? receptPerId.get(t.receptId) : undefined
    if (t.fel || t.finnsRedan || !r) continue
    const platser = plan.maltider.filter((m) => anvands(m) && m.innehall?.sort === 'portion' && m.innehall.ref === t.ref).map((m) => m.plats)
    planeraTillagning(kopia, r, t.datum, t.portioner, { maltider: platser, frys: t.frys }, nyttId)
    resultat.tillagningar++
    resultat.maltider += platser.length
  }

  // Övriga måltider.
  for (const m of plan.maltider) {
    if (!anvands(m) || !m.innehall || m.innehall.sort === 'portion') continue
    let innehall: Maltidsinnehall
    switch (m.innehall.sort) {
      case 'standard': {
        const s = standard.get(normaliseraNamn(m.innehall.namn))
        if (!s) continue
        innehall = { sort: 'standard', standardmaltidId: s.id, naring: null }
        break
      }
      case 'matsal':
        innehall = matsalsinnehall(profil, m.innehall.storlek, m.innehall.beskrivning)
        break
      default:
        innehall = m.innehall
    }
    sattInnehall(kopia, m.plats, innehall, nyttId)
    resultat.maltider++
  }
  return resultat
}
