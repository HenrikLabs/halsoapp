/**
 * Måltider: sätta innehåll, flytta, byta plats, åt något annat, bekräfta en dag,
 * kopiera en vecka och fylla i standardveckan. Rena funktioner på en arbetskopia.
 *
 * En plats = en dag och en måltidstyp. Varje plats har högst en måltid.
 * En portion hör till högst en måltid som är planerad eller genomförd.
 */
import type { Datum } from '../lib/datum'
import { dagarMellan, formateraDatum, laggTillDagar, veckodag } from '../lib/datum'
import type { Maltid, Maltidsinnehall, Maltidstyp, Naring, Profil, Standardmaltid } from '../db/typer'
import type { Arbetskopia, Planlage } from './andringar'
import { harPortionsstorlek, maltidsnaring, PORTIONSSTORLEKAR } from './naring'

export const MALTIDSTYPER: readonly Maltidstyp[] = ['frukost', 'lunch', 'middag', 'mellanmal']

export const MALTIDSNAMN: Record<Maltidstyp, string> = {
  frukost: 'Frukost',
  lunch: 'Lunch',
  middag: 'Middag',
  mellanmal: 'Mellanmål',
}

export interface Plats {
  datum: Datum
  typ: Maltidstyp
}

export type Nyttid = () => string

/** Måltiden på en plats, om det finns någon. */
export function maltidPa(lage: Pick<Planlage, 'maltider'>, plats: Plats): Maltid | undefined {
  return lage.maltider.find((m) => m.datum === plats.datum && m.typ === plats.typ)
}

/** Den måltid som använder portionen (planerad eller genomförd). En måltid som inte åts släpper portionen. */
export function portionensMaltid(lage: Pick<Planlage, 'maltider'>, portionId: string): Maltid | undefined {
  return lage.maltider.find((m) => m.innehall.sort === 'portion' && m.innehall.portionId === portionId && m.status !== 'ej_aten')
}

/** Portioner som finns (eller kommer att finnas) och inte är bokade av någon måltid. */
export function ledigaPortioner(lage: Pick<Planlage, 'maltider' | 'portioner'>) {
  const bokade = new Set(
    lage.maltider.flatMap((m) => (m.innehall.sort === 'portion' && m.status !== 'ej_aten' ? [m.innehall.portionId] : [])),
  )
  return lage.portioner.filter((p) => (p.status === 'tillganglig' || p.status === 'kommande') && !bokade.has(p.id))
}

/** Släpper portionen från en måltid: en uppäten portion blir tillgänglig igen. */
function slappPortion(kopia: Arbetskopia, innehall: Maltidsinnehall) {
  if (innehall.sort !== 'portion') return
  const portion = kopia.hamta('portion', innehall.portionId)
  if (portion?.status === 'uppaten') kopia.andra('portion', portion.id, { status: 'tillganglig' })
}

/** Gör en portion uppäten om måltiden är genomförd. */
function atPortion(kopia: Arbetskopia, innehall: Maltidsinnehall) {
  if (innehall.sort !== 'portion') return
  const portion = kopia.hamta('portion', innehall.portionId)
  if (portion && portion.status !== 'uppaten') kopia.andra('portion', portion.id, { status: 'uppaten' })
}

/** Matsal med värden kopierade från inställningarna. */
export function matsalsinnehall(
  profil: Pick<Profil, 'matsal'> | undefined,
  storlek: 'latt' | 'normal' | 'stor',
  beskrivning: string | null,
): Maltidsinnehall {
  const varden = profil?.matsal[storlek] ?? { kcal: null, protein: null }
  return { sort: 'matsal', storlek, beskrivning, kcal: varden.kcal, protein: varden.protein }
}

/* ---------- Portionsstorlek ---------- */

/** Senaste portionsstorlek per recept (`recept:<id>`) och egen måltid (`egen:<id>`). Sparas i meta under `portionsminne`. */
export type Portionsminne = Readonly<Record<string, number>>

export function tolkaPortionsminne(varde: unknown): Record<string, number> {
  const resultat: Record<string, number> = {}
  if (!varde || typeof varde !== 'object') return resultat
  for (const [k, v] of Object.entries(varde)) if (typeof v === 'number' && PORTIONSSTORLEKAR.includes(v)) resultat[k] = v
  return resultat
}

/** Nyckeln i portionsminnet för ett innehåll, eller null om storleken inte gäller (matsal, ute, okänt). */
export function portionsminnesnyckel(innehall: Maltidsinnehall, lage: Pick<Planlage, 'portioner' | 'tillagningar'>): string | null {
  if (innehall.sort === 'standard') return `egen:${innehall.standardmaltidId}`
  if (innehall.sort !== 'portion') return null
  const p = lage.portioner.find((x) => x.id === innehall.portionId)
  const t = p && lage.tillagningar.find((x) => x.id === p.tillagningId)
  return t ? `recept:${t.receptId}` : null
}

/** Storleken som föreslås för ett innehåll: senaste valet, annars 1. */
export function foreslagenStorlek(innehall: Maltidsinnehall, lage: Pick<Planlage, 'portioner' | 'tillagningar'>, minne: Portionsminne | undefined): number {
  const nyckel = portionsminnesnyckel(innehall, lage)
  return (nyckel && minne?.[nyckel]) || 1
}

/** Sätter portionsstorleken på en måltid. Portionsförrådet påverkas inte. */
export function sattPortionsstorlek(kopia: Arbetskopia, maltidId: string, storlek: number): Maltid | undefined {
  const m = kopia.hamta('maltid', maltidId)
  if (!m || !harPortionsstorlek(m.innehall) || !PORTIONSSTORLEKAR.includes(storlek)) return m
  return m.portionsstorlek === storlek ? m : kopia.andra('maltid', m.id, { portionsstorlek: storlek })
}

/**
 * Sätter innehållet på en plats. Finns en måltid där byts innehållet; en portion den hade blir ledig.
 * Används en portion som redan hör till en annan planerad måltid, flyttas den hit och den andra platsen töms.
 * Portionsstorleken blir den senast valda för receptet eller den egna måltiden (annars 1).
 */
export function sattInnehall(kopia: Arbetskopia, plats: Plats, innehall: Maltidsinnehall, nyttId: Nyttid, minne?: Portionsminne): Maltid {
  if (innehall.sort === 'portion') {
    const annan = portionensMaltid(kopia.lage(), innehall.portionId)
    if (annan && (annan.datum !== plats.datum || annan.typ !== plats.typ)) kopia.taBort('maltid', annan.id)
  }
  const portionsstorlek = foreslagenStorlek(innehall, kopia.lage(), minne)
  const befintlig = maltidPa(kopia.lage(), plats)
  if (befintlig) {
    if (befintlig.innehall.sort === 'portion' && !(innehall.sort === 'portion' && innehall.portionId === befintlig.innehall.portionId)) {
      slappPortion(kopia, befintlig.innehall)
    }
    const sammaKalla = portionsminnesnyckel(befintlig.innehall, kopia.lage()) === portionsminnesnyckel(innehall, kopia.lage())
    const ny = kopia.andra('maltid', befintlig.id, { innehall, portionsstorlek: sammaKalla ? befintlig.portionsstorlek : portionsstorlek })
    if (ny.status === 'genomford') atPortion(kopia, innehall)
    return ny
  }
  return kopia.satt('maltid', { id: nyttId(), datum: plats.datum, typ: plats.typ, innehall, status: 'planerad', planerat: null, portionsstorlek })
}

/** ”Åts inte” med ett tryck: känt, 0 kcal. Fungerar även på en tom plats. En portion blir ledig. */
export function atsInte(kopia: Arbetskopia, plats: Plats, nyttId: Nyttid): Maltid {
  return atNagotAnnat(kopia, plats, 'ej_aten', nyttId)
}

/* ---------- Mina måltider ---------- */

function skalaNaring(n: Naring, faktor: number): Naring {
  const s = (x: number | null) => (x === null ? null : Math.round(x * faktor * 10) / 10)
  return { kcal: s(n.kcal), protein: s(n.protein), kolhydrater: s(n.kolhydrater), fett: s(n.fett), fiber: s(n.fiber) }
}

/** Näringen för en måltid som egen måltid: per portion × storlek, med alla fält som finns. */
export function naringForEgenMaltid(maltid: Pick<Maltid, 'innehall' | 'portionsstorlek'>, lage: Planlage): Naring {
  const i = maltid.innehall
  const tom: Naring = { kcal: null, protein: null, kolhydrater: null, fett: null, fiber: null }
  if (i.sort === 'portion') {
    const p = lage.portioner.find((x) => x.id === i.portionId)
    const t = p && lage.tillagningar.find((x) => x.id === p.tillagningId)
    return t ? skalaNaring(t.naringPerPortion, maltid.portionsstorlek) : tom
  }
  if (i.sort === 'standard') {
    const s = lage.standardmaltider.find((x) => x.id === i.standardmaltidId)
    const n = i.naring ?? s?.naring
    return n ? skalaNaring(n, maltid.portionsstorlek) : tom
  }
  if (i.sort === 'matsal') return { ...tom, kcal: i.kcal, protein: i.protein }
  if (i.sort === 'ute') return { ...tom, kcal: i.kcal }
  return tom
}

/** ”Spara som min måltid”: ny egen måltid med namn, typ och näring. Ger den. */
export function sparaSomMinMaltid(
  kopia: Arbetskopia,
  falt: { namn: string; typ: Maltidstyp; beskrivning: string | null; naring: Naring },
  nyttId: Nyttid,
): Standardmaltid | null {
  const namn = falt.namn.trim()
  if (namn === '') return null
  return kopia.satt('standardmaltid', { id: nyttId(), namn, typ: falt.typ, beskrivning: falt.beskrivning?.trim() || null, naring: { ...falt.naring }, arkiverad: false })
}

/** Förslag på namn när en måltid sparas som egen. */
export function namnForEgenMaltid(maltid: Pick<Maltid, 'innehall'>, lage: Planlage): string {
  const i = maltid.innehall
  if (i.sort === 'matsal') return i.beskrivning ?? `Matsal, ${i.storlek === 'latt' ? 'lätt' : i.storlek}`
  if (i.sort === 'ute') return i.beskrivning ?? 'Äts ute'
  if (i.sort === 'okant') return ''
  return maltidsnaring(maltid, lage).namn
}

/**
 * Ändrar näringen på en egen måltid. Med `franDatum` behåller måltider före den dagen sina gamla
 * värden (de låses på måltiden); utan gäller de nya värdena alla dagar, även bakåt.
 * Måltider som redan har låsta värden ändras aldrig.
 */
export function andraEgenMaltid(kopia: Arbetskopia, standardmaltidId: string, naring: Naring, franDatum: Datum | null): void {
  const s = kopia.hamta('standardmaltid', standardmaltidId)
  if (!s) return
  if (franDatum !== null) {
    for (const m of kopia.alla('maltid')) {
      if (m.datum >= franDatum || m.innehall.sort !== 'standard' || m.innehall.standardmaltidId !== s.id || m.innehall.naring !== null) continue
      kopia.andra('maltid', m.id, { innehall: { ...m.innehall, naring: { ...s.naring } } })
    }
  }
  kopia.andra('standardmaltid', s.id, { naring: { ...naring } })
}

/** Måltider som använder den egna måltiden utan låsta värden före ett datum – de som påverkas av ”även bakåt”. */
export function egenMaltidAnvandBakat(lage: Pick<Planlage, 'maltider'>, standardmaltidId: string, fore: Datum): number {
  return lage.maltider.filter(
    (m) => m.datum < fore && m.innehall.sort === 'standard' && m.innehall.standardmaltidId === standardmaltidId && m.innehall.naring === null && m.status !== 'ej_aten',
  ).length
}

/** Tar bort en måltid. En uppäten portion blir tillgänglig igen. */
export function taBortMaltid(kopia: Arbetskopia, maltidId: string): void {
  const maltid = kopia.hamta('maltid', maltidId)
  if (!maltid) return
  slappPortion(kopia, maltid.innehall)
  kopia.taBort('maltid', maltidId)
}

/** Flyttar en måltid till en annan plats. Är platsen upptagen byter måltiderna plats. */
export function flyttaMaltid(kopia: Arbetskopia, maltidId: string, till: Plats): void {
  const maltid = kopia.hamta('maltid', maltidId)
  if (!maltid || (maltid.datum === till.datum && maltid.typ === till.typ)) return
  const dar = maltidPa(kopia.lage(), till)
  if (dar) kopia.andra('maltid', dar.id, { datum: maltid.datum, typ: maltid.typ })
  kopia.andra('maltid', maltid.id, { datum: till.datum, typ: till.typ })
}

export type Avsteg = Maltidsinnehall | 'ej_aten'

/**
 * ”Åt något annat”: måltiden får nytt innehåll och räknas som genomförd. Det som var planerat sparas
 * i `planerat` (det ursprungliga, om det ändras flera gånger). En portion som var planerad blir ledig
 * och ligger kvar i kylen eller frysen. ”Åts inte” behåller innehållet men räknas inte.
 */
export function atNagotAnnat(kopia: Arbetskopia, plats: Plats, avsteg: Avsteg, nyttId: Nyttid): Maltid {
  const befintlig = maltidPa(kopia.lage(), plats)
  if (!befintlig) {
    if (avsteg === 'ej_aten') {
      return kopia.satt('maltid', { id: nyttId(), ...plats, innehall: { sort: 'okant' }, status: 'ej_aten', planerat: null, portionsstorlek: 1 })
    }
    const ny = kopia.satt('maltid', { id: nyttId(), ...plats, innehall: avsteg, status: 'genomford', planerat: null, portionsstorlek: 1 })
    atPortion(kopia, avsteg)
    return ny
  }
  slappPortion(kopia, befintlig.innehall)
  if (avsteg === 'ej_aten') return kopia.andra('maltid', befintlig.id, { status: 'ej_aten' })
  const planerat = befintlig.planerat ?? befintlig.innehall
  const ny = kopia.andra('maltid', befintlig.id, { innehall: avsteg, status: 'genomford', planerat })
  atPortion(kopia, avsteg)
  return ny
}

/** Bekräftar en måltid som genomförd enligt planen. */
export function bekraftaMaltid(kopia: Arbetskopia, maltidId: string, idag: Datum): void {
  const maltid = kopia.hamta('maltid', maltidId)
  if (!maltid || maltid.status === 'genomford') return
  if (maltid.innehall.sort === 'portion') {
    const portion = kopia.hamta('portion', maltid.innehall.portionId)
    const tillagning = portion && kopia.hamta('tillagning', portion.tillagningId)
    // Portionen åts – då lagades rätten, även om det inte markerades.
    if (tillagning?.status === 'planerad') {
      markeraLagadIKopia(kopia, tillagning.id, tillagning.datum <= idag ? tillagning.datum : idag)
    }
  }
  kopia.andra('maltid', maltid.id, { status: 'genomford' })
  atPortion(kopia, maltid.innehall)
}

/**
 * ”Följde du kostplanen?” – Ja: alla planerade måltider dagen blir genomförda och
 * tillagningar som skulle lagas den dagen blir lagade.
 */
export function bekraftaDag(kopia: Arbetskopia, datum: Datum): void {
  for (const t of kopia.alla('tillagning')) {
    if (t.status === 'planerad' && t.datum === datum) markeraLagadIKopia(kopia, t.id, datum)
  }
  for (const m of kopia.alla('maltid')) {
    if (m.datum === datum && m.status === 'planerad') bekraftaMaltid(kopia, m.id, datum)
  }
}

/** Markerar en tillagning som lagad: portionerna blir tillgängliga, frysportionerna får frysdatum. */
export function markeraLagadIKopia(kopia: Arbetskopia, tillagningId: string, datum: Datum): void {
  const t = kopia.hamta('tillagning', tillagningId)
  if (!t || t.status === 'lagad') return
  kopia.andra('tillagning', t.id, { status: 'lagad', lagadDatum: datum })
  for (const p of kopia.alla('portion')) {
    if (p.tillagningId !== t.id || p.status !== 'kommande') continue
    kopia.andra('portion', p.id, { status: 'tillganglig', frystDatum: p.plats === 'frys' ? datum : p.frystDatum })
  }
}

/* ---------- Kopiera vecka och standardvecka ---------- */

export interface Kopieringsresultat {
  tillagningar: number
  maltider: number
  /** Måltider som inte kopierades eftersom platsen redan var upptagen. */
  upptagna: number
  /** Tillagningar som inte kopierades eftersom samma recept redan finns samma dag. */
  finnsRedan: number
  /** Platser som var fyllda i källveckan men står tomma efter kopieringen (V1). */
  saknarMat: Plats[]
  /** Tillagningar utan måltider och utan frysportioner, som därför inte kopierades. */
  ejKopierade: string[]
}

const sorteraPlatser = (a: Plats, b: Plats) => a.datum.localeCompare(b.datum) || MALTIDSTYPER.indexOf(a.typ) - MALTIDSTYPER.indexOf(b.typ)

/**
 * Kopierar en vecka (från måndag till måndag) till samma veckodagar. Bara tomma platser fylls (V1):
 * 1. Måltiderna som faktiskt kan fyllas tas först. Det som var planerat räknas, inte ett avsteg.
 * 2. En tillagning i källveckan kopieras (planerad, lika många portioner) bara om minst en av dess
 *    måltider får plats eller den hade lediga frysportioner. Finns samma recept redan samma dag i
 *    målveckan hoppas den över med sina måltider, som vid import av veckomeny. Därför ger en ny
 *    körning aldrig dubbla satser eller dubbla inköp.
 * 3. En måltid med en portion från en tillagning före veckan (matlådor från söndagen före) kan inte
 *    kopieras. Platsen lämnas tom och står i `saknarMat`, liksom platser vars tillagning hoppades över.
 * 4. En tillagning utan måltider och utan frysportioner kopieras inte, men nämns i `ejKopierade`.
 * Matsal får dagens värden från inställningarna.
 */
export function kopieraVecka(
  kopia: Arbetskopia,
  franMandag: Datum,
  tillMandag: Datum,
  profil: Pick<Profil, 'matsal'> | undefined,
  nyttId: Nyttid,
): Kopieringsresultat {
  const forskjut = dagarMellan(franMandag, tillMandag)
  const franSondag = laggTillDagar(franMandag, 6)
  const iVeckan = (d: Datum) => d >= franMandag && d <= franSondag
  const lage = kopia.lage()
  const resultat: Kopieringsresultat = { tillagningar: 0, maltider: 0, upptagna: 0, finnsRedan: 0, saknarMat: [], ejKopierade: [] }
  const tillagningPerId = new Map(lage.tillagningar.map((t) => [t.id, t]))
  const portionTillTillagning = new Map(lage.portioner.map((p) => [p.id, p.tillagningId]))

  // 1. Måltiderna i källveckan och om deras platser är lediga.
  const kallor = lage.maltider.filter((m) => iVeckan(m.datum) && m.status !== 'ej_aten').sort(sorteraPlatser)
  const perTillagning = new Map<string, Plats[]>()
  const ovriga: { plats: Plats; innehall: Maltidsinnehall }[] = []
  for (const m of kallor) {
    const plats: Plats = { datum: laggTillDagar(m.datum, forskjut), typ: m.typ }
    if (maltidPa(lage, plats)) {
      resultat.upptagna++
      continue
    }
    const kalla = m.planerat ?? m.innehall
    if (kalla.sort !== 'portion') {
      ovriga.push({ plats, innehall: kalla.sort === 'matsal' ? matsalsinnehall(profil, kalla.storlek, kalla.beskrivning) : kalla })
      continue
    }
    const tillagningId = portionTillTillagning.get(kalla.portionId)
    const t = tillagningId ? tillagningPerId.get(tillagningId) : undefined
    if (!t || !iVeckan(t.datum) || t.status === 'struken') {
      resultat.saknarMat.push(plats)
      continue
    }
    perTillagning.set(t.id, [...(perTillagning.get(t.id) ?? []), plats])
  }

  // 2. Tillagningarna som behövs, med sina portioner.
  for (const t of lage.tillagningar.filter((x) => iVeckan(x.datum) && x.status !== 'struken').sort((a, b) => a.datum.localeCompare(b.datum))) {
    const platser = perTillagning.get(t.id) ?? []
    const gamla = lage.portioner.filter((p) => p.tillagningId === t.id)
    const frysAntal = gamla.filter((p) => p.plats === 'frys' && !portionensMaltid(lage, p.id)).length
    const bokade = gamla.filter((p) => portionensMaltid(lage, p.id)).length
    if (platser.length === 0 && frysAntal === 0) {
      // Måltider som inte fick plats räknas redan som upptagna. Utan några alls nämns tillagningen.
      if (bokade === 0) resultat.ejKopierade.push(t.receptNamn)
      continue
    }
    const datum = laggTillDagar(t.datum, forskjut)
    if (kopia.alla('tillagning').some((f) => f.receptId === t.receptId && f.datum === datum && f.status !== 'struken')) {
      resultat.finnsRedan++
      resultat.saknarMat.push(...platser)
      continue
    }
    const ny = kopia.satt('tillagning', {
      id: nyttId(),
      receptId: t.receptId,
      receptNamn: t.receptNamn,
      naringPerPortion: t.naringPerPortion,
      datum,
      portioner: t.portioner,
      status: 'planerad',
      lagadDatum: null,
      betyg: null,
      betygAnteckning: null,
    })
    const antal = Math.max(t.portioner, gamla.length)
    // Måltiderna får de första portionerna, lediga frysportioner i originalet blir frysportioner (de sista).
    for (let i = 0; i < antal; i++) {
      const portion = kopia.satt('portion', { id: nyttId(), tillagningId: ny.id, plats: i >= antal - frysAntal ? 'frys' : 'kyl', status: 'kommande', frystDatum: null, tinadDatum: null })
      const plats = i < antal - frysAntal ? platser[i] : undefined
      if (plats) {
        kopia.satt('maltid', { id: nyttId(), ...plats, innehall: { sort: 'portion', portionId: portion.id }, status: 'planerad', planerat: null, portionsstorlek: 1 })
        resultat.maltider++
      } else if (i < platser.length) {
        resultat.saknarMat.push(platser[i]!)
      }
    }
    for (const plats of platser.slice(antal)) resultat.saknarMat.push(plats)
    resultat.tillagningar++
  }

  // 3. Övriga måltider: egna, matsal, ute och okänt.
  for (const { plats, innehall } of ovriga) {
    kopia.satt('maltid', { id: nyttId(), ...plats, innehall, status: 'planerad', planerat: null, portionsstorlek: 1 })
    resultat.maltider++
  }
  resultat.saknarMat.sort(sorteraPlatser)
  return resultat
}

/** Platserna som saknar mat, per dag: ”mån 18 jan (middag), tis 19 jan (lunch, middag)”. */
function saknarMatText(platser: readonly Plats[]): string {
  const perDag = new Map<Datum, Maltidstyp[]>()
  for (const p of [...platser].sort(sorteraPlatser)) perDag.set(p.datum, [...(perDag.get(p.datum) ?? []), p.typ])
  return [...perDag].map(([d, typer]) => `${formateraDatum(d, 'kort')} (${typer.map((t) => MALTIDSNAMN[t].toLocaleLowerCase('sv')).join(', ')})`).join(', ')
}

/**
 * Kvittot efter ”Kopiera vecka” i Vecka och i söndagsflödet (V1). `kopierat` är falskt när inget
 * kopierades; då visas texten utan Ångra.
 */
export function kopieringstext(
  r: Kopieringsresultat,
  ord: { klar: string; redanPlanerad: string; ingenPlan: string },
): { kopierat: boolean; text: string } {
  const saknar = r.saknarMat.length > 0 ? `Saknar mat: ${saknarMatText(r.saknarMat)}.` : null
  if (r.tillagningar + r.maltider > 0) {
    const ej = r.ejKopierade.length > 0 ? `Kopierades inte, saknar måltider: ${r.ejKopierade.join(', ')}.` : null
    return { kopierat: true, text: [`${ord.klar}.`, saknar, ej].filter(Boolean).join(' ') }
  }
  // En ny körning: platserna är redan fyllda. Det som fortfarande saknar mat nämns ändå.
  if (r.upptagna + r.finnsRedan > 0) return { kopierat: false, text: [ord.redanPlanerad, saknar].filter(Boolean).join(' ') }
  return { kopierat: false, text: saknar ? `Inget kunde kopieras. ${saknar}` : ord.ingenPlan }
}

/** Veckomallen: standardfrukost varje dag, matsalslunch och rester som lunch vissa veckodagar. Sparas i meta. */
export interface Veckomall {
  frukostId: string | null
  /** ISO-veckodagar (1 = måndag) med matsalslunch. */
  matsalDagar: number[]
  matsalStorlek: 'latt' | 'normal' | 'stor'
  /** ISO-veckodagar då lunchen normalt är rester hemifrån. En dag är aldrig både matsal och rester. */
  resterDagar: number[]
}

export const STANDARD_VECKOMALL: Veckomall = { frukostId: null, matsalDagar: [1, 2, 3, 4, 5], matsalStorlek: 'normal', resterDagar: [] }

/** Fyller tomma platser i veckan enligt mallen. Fyllda platser lämnas orörda. Ger antal nya måltider. */
export function fyllStandardvecka(
  kopia: Arbetskopia,
  mandag: Datum,
  mall: Veckomall,
  profil: Pick<Profil, 'matsal'> | undefined,
  standardmaltider: readonly Standardmaltid[],
  nyttId: Nyttid,
): number {
  const frukost = standardmaltider.find((s) => s.id === mall.frukostId && !s.arkiverad)
  let antal = 0
  for (let i = 0; i < 7; i++) {
    const datum = laggTillDagar(mandag, i)
    if (frukost && !maltidPa(kopia.lage(), { datum, typ: 'frukost' })) {
      kopia.satt('maltid', { id: nyttId(), datum, typ: 'frukost', innehall: { sort: 'standard', standardmaltidId: frukost.id, naring: null }, status: 'planerad', planerat: null, portionsstorlek: 1 })
      antal++
    }
    if (mall.matsalDagar.includes(veckodag(datum)) && !maltidPa(kopia.lage(), { datum, typ: 'lunch' })) {
      kopia.satt('maltid', { id: nyttId(), datum, typ: 'lunch', innehall: matsalsinnehall(profil, mall.matsalStorlek, null), status: 'planerad', planerat: null, portionsstorlek: 1 })
      antal++
    }
  }
  return antal
}

/**
 * Nästa måltid i dag för rutan på Idag: den första planerade och inte ätna måltiden i ordningen frukost,
 * lunch, middag, mellanmål. Okänd måltid räknas som planerad (den ska ätas). undefined när allt är ätet
 * eller inget är planerat.
 */
export function nastaMaltid(lage: Pick<Planlage, 'maltider'>, idag: Datum): Maltid | undefined {
  for (const typ of MALTIDSTYPER) {
    const m = maltidPa(lage, { datum: idag, typ })
    if (m && m.status === 'planerad') return m
  }
  return undefined
}
