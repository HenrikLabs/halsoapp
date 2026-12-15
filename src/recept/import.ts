/**
 * Import från AI-coachen: tolerant tolkning, validering, rimlighetskontroll och dubbletter.
 * Rena funktioner – ingenting sparas här. Se docs/IMPORTFORMAT.md.
 */
import type { Ingrediens, Maltid, Naring, Naringsstatus, Portion, Recept, Skala, Tillagning } from '../db/typer'
import { arGiltigtDatum, type Datum } from '../lib/datum'
import { orimligVikt, tolkaRadformat, type Radformatrad, type Radfel, STEGINTERVALL, VIKTINTERVALL } from '../lib/radformat'
import { formateraDecimal, tolkaDecimal } from '../lib/tal'
import { bildfilVarning } from './bildfil'
import { tolkaEnhet } from './enhet'
import { KATEGORIER, KATEGORINAMN, tolkaKategori } from './kategori'
import { tolkaIngrediensrad } from './ingrediensrad'
import { rimlighetskontroll, rimlighetstext } from './naring'
import { normaliseraNamn } from './sok'
import { TAGGLISTA, taggarUtanforListan } from './taggar'

export const IMPORTFORMAT = 'halsoapp'
export const IMPORTVERSION = 1

export const IMPORTTYPER = ['recept', 'veckomeny', 'program', 'traningsprogram', 'dagslogg'] as const
export type Importtyp = (typeof IMPORTTYPER)[number]

export interface Kuvert {
  typ: Importtyp
  data: unknown[]
  /** Var i texten kuvertet hittades, t.ex. ”kodblock 2”. */
  kalla: string
}

export interface Texttolkning {
  kuvert: Kuvert[]
  /** Text i radformat (datum;vikt;steg), om sådan hittades. */
  radformat: string[]
  /** Rättningar som gjordes för att kunna läsa texten. */
  rattningar: string[]
  varningar: string[]
  fel: string[]
}

/* ---------- 1. Tolerant tolkning ---------- */

function arObjekt(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}

const RADFORMAT = /^\s*\d{4}-\d{2}-\d{2}\s*;/m

function serUtSomRadformat(text: string): boolean {
  const rader = text.split(/\r?\n/).filter((r) => r.trim() !== '' && !r.trim().startsWith('#'))
  return rader.length > 0 && RADFORMAT.test(text) && !/[{}[\]]/.test(text)
}

/** Försiktiga rättningar: typografiska citattecken och avslutande kommatecken. */
function ratta(json: string): { text: string; rattningar: string[] } {
  const rattningar: string[] = []
  let text = json
  const citat = text.replace(/[“”„‟″]/g, '"')
  if (citat !== text) {
    rattningar.push('Typografiska citattecken (” “) har ersatts med raka (").')
    text = citat
  }
  const komma = text.replace(/,(\s*[}\]])/g, '$1')
  if (komma !== text) {
    rattningar.push('Kommatecken före } eller ] har tagits bort.')
    text = komma
  }
  return { text, rattningar }
}

/** Texten från första { eller [ till sista } eller ]. */
function utdragJson(text: string): string | null {
  const start = text.search(/[{[]/)
  if (start < 0) return null
  const slut = Math.max(text.lastIndexOf('}'), text.lastIndexOf(']'))
  return slut > start ? text.slice(start, slut + 1) : null
}

type Lasning = { ok: true; varde: unknown; rattningar: string[] } | { ok: false; fel: string }

function lasJson(text: string): Lasning {
  const utdrag = utdragJson(text)
  if (utdrag === null) return { ok: false, fel: 'Ingen JSON hittades.' }
  try {
    return { ok: true, varde: JSON.parse(utdrag), rattningar: [] }
  } catch {
    const rattad = ratta(utdrag)
    try {
      return { ok: true, varde: JSON.parse(rattad.text), rattningar: rattad.rattningar }
    } catch (e) {
      return { ok: false, fel: `Texten kunde inte läsas som JSON (${(e as Error).message}).` }
    }
  }
}

/** Gissar typen för ett objekt utan kuvert. */
function gissaTyp(post: unknown): Importtyp | null {
  if (!arObjekt(post)) return null
  if ('ingredienser' in post) return 'recept'
  if ('tillagningar' in post || 'maltider' in post) return 'veckomeny'
  if ('pass' in post && 'namn' in post) return 'traningsprogram'
  if ('datum' in post && ('vikt' in post || 'steg' in post)) return 'dagslogg'
  if ('mal' in post && 'namn' in post) return 'program'
  return null
}

function arKuvert(v: unknown): v is Record<string, unknown> {
  return arObjekt(v) && ('typ' in v || 'format' in v) && 'data' in v
}

function lasKuvert(varde: unknown, kalla: string, ut: Texttolkning): void {
  if (Array.isArray(varde) && varde.length > 0 && varde.every(arKuvert)) {
    varde.forEach((k, i) => lasKuvert(k, `${kalla}, kuvert ${i + 1}`, ut))
    return
  }
  if (arKuvert(varde)) {
    if (varde.format !== undefined && varde.format !== IMPORTFORMAT) {
      ut.varningar.push(`${stor(kalla)}: okänt format ”${String(varde.format)}” – tolkas ändå.`)
    }
    if (typeof varde.version === 'number' && varde.version > IMPORTVERSION) {
      ut.fel.push(`${stor(kalla)}: formatet är nyare än appen. Uppdatera appen och försök igen.`)
      return
    }
    const typ = varde.typ
    if (typeof typ !== 'string' || !(IMPORTTYPER as readonly string[]).includes(typ)) {
      ut.fel.push(`${stor(kalla)}: okänd typ ”${String(typ)}”.`)
      return
    }
    const data = Array.isArray(varde.data) ? varde.data : [varde.data]
    ut.kuvert.push({ typ: typ as Importtyp, data, kalla })
    return
  }
  // Utan kuvert: gissa typen per objekt.
  const poster = Array.isArray(varde) ? varde : [varde]
  const grupper = new Map<Importtyp, unknown[]>()
  let okanda = 0
  for (const p of poster) {
    const typ = gissaTyp(p)
    if (!typ) okanda++
    else grupper.set(typ, [...(grupper.get(typ) ?? []), p])
  }
  for (const [typ, data] of grupper) {
    ut.varningar.push(`${stor(kalla)}: kuvertet saknas – ${data.length === 1 ? 'tolkat' : `${data.length} poster tolkade`} som ${TYPNAMN[typ].toLowerCase()}.`)
    ut.kuvert.push({ typ, data, kalla })
  }
  if (okanda > 0) ut.fel.push(`${stor(kalla)}: ${okanda === 1 ? 'en post' : `${okanda} poster`} gick inte att känna igen.`)
}

function stor(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1)
}

/**
 * Tolkar inklistrad text eller filinnehåll (IMPORTFORMAT.md, avsnitt 9):
 * kodblock → JSON i texten → försiktiga rättningar → radformat → gissad typ.
 */
export function tolkaImporttext(text: string): Texttolkning {
  const ut: Texttolkning = { kuvert: [], radformat: [], rattningar: [], varningar: [], fel: [] }
  if (text.trim() === '') return ut
  const traffar = [...text.matchAll(/```[^\n`]*\n([\s\S]*?)```/g)]
  const block = traffar.map((m) => m[1] ?? '')
  const delar = block.length > 0 ? block.map((b, i) => ({ text: b, kalla: block.length > 1 ? `kodblock ${i + 1}` : 'texten' })) : [{ text, kalla: 'texten' }]
  if (block.length > 0) lasUtanforKodblock(textUtanforKodblock(text, traffar), ut)

  for (const del of delar) {
    if (serUtSomRadformat(del.text)) {
      ut.radformat.push(del.text)
      continue
    }
    const lasning = lasJson(del.text)
    if (!lasning.ok) {
      ut.fel.push(`${stor(del.kalla)}: ${lasning.fel}`)
      continue
    }
    for (const r of lasning.rattningar) if (!ut.rattningar.includes(r)) ut.rattningar.push(r)
    lasKuvert(lasning.varde, del.kalla, ut)
  }
  return ut
}

/** Texten före, mellan och efter kodblocken, en del per stycke. */
function textUtanforKodblock(text: string, traffar: readonly RegExpExecArray[]): string[] {
  const delar: string[] = []
  let fran = 0
  for (const t of traffar) {
    delar.push(text.slice(fran, t.index))
    fran = t.index + t[0].length
  }
  delar.push(text.slice(fran))
  return delar.map((d) => d.trim()).filter((d) => d !== '')
}

/**
 * Text utanför kodblocken som ser ut som JSON (GRANSKNING.md, B2). Går den att läsa och känna igen
 * tas den med, med en varning. Annars en varning om att den inte lästes. Vanlig text utan { eller [ påverkar inget.
 */
function lasUtanforKodblock(delar: readonly string[], ut: Texttolkning): void {
  let lastes = 0
  let olast = 0
  for (const del of delar) {
    if (!/[{[]/.test(del)) continue
    const lasning = lasJson(del)
    const prov: Texttolkning = { kuvert: [], radformat: [], rattningar: [], varningar: [], fel: [] }
    if (lasning.ok) lasKuvert(lasning.varde, 'texten utanför kodblocken', prov)
    if (!lasning.ok || prov.kuvert.length === 0 || prov.fel.length > 0) {
      olast++
      continue
    }
    lastes++
    ut.kuvert.push(...prov.kuvert)
    ut.varningar.push(...prov.varningar)
    if (lasning.ok) for (const r of lasning.rattningar) if (!ut.rattningar.includes(r)) ut.rattningar.push(r)
  }
  if (lastes > 0) ut.varningar.push('Text utanför kodblocken lästes också. Kontrollera att inget kommer med två gånger.')
  if (olast > 0) ut.varningar.push('Det finns text utanför kodblocken som inte lästes.')
}

/** Slår ihop tolkningar av flera filer. */
export function slaIhop(tolkningar: readonly Texttolkning[]): Texttolkning {
  const ut: Texttolkning = { kuvert: [], radformat: [], rattningar: [], varningar: [], fel: [] }
  for (const t of tolkningar) {
    ut.kuvert.push(...t.kuvert)
    ut.radformat.push(...t.radformat)
    for (const r of t.rattningar) if (!ut.rattningar.includes(r)) ut.rattningar.push(r)
    ut.varningar.push(...t.varningar)
    ut.fel.push(...t.fel)
  }
  return ut
}

export const TYPNAMN: Record<Importtyp, string> = {
  recept: 'Recept',
  veckomeny: 'Veckomeny',
  program: 'Program',
  traningsprogram: 'Träningsprogram',
  dagslogg: 'Dagslogg',
}

/* ---------- 2. Validering av recept ---------- */

export interface Receptvalidering {
  /** Ordningsnummer i importen, från 1. */
  nummer: number
  namn: string
  recept: Recept | null
  fel: string[]
  varningar: string[]
  /** Fält som appen inte känner till. De ignoreras. */
  okandaFalt: string[]
}

const RECEPTFALT = new Set([
  'namn', 'beskrivning', 'portioner', 'ingredienser', 'instruktioner', 'aktivTidMin', 'totalTidMin',
  'naringPerPortion', 'tillagningssatt', 'forvaring', 'infrysning', 'uppvarmning', 'alternativ',
  'taggar', 'kalla', 'anteckningar', 'betyg', 'favorit',
  'upphovsperson', 'receptUrl', 'naringskalla', 'anpassning', 'kategori', 'bildfil', 'bildkalla', 'naringsstatus',
])
/** Fält som appen själv sätter. Ignoreras utan att nämnas. */
const INTERNA_FALT = new Set(['id', 'skapad', 'andrad', 'arExempel', 'arkiverad'])
const INGREDIENSFALT = new Set(['namn', 'mangd', 'enhet', 'kategori', 'basvara', 'anteckning'])
const NARINGSFALT = ['kcal', 'protein', 'kolhydrater', 'fett', 'fiber'] as const

/** Receptfälten som importen känner till. Används också av testet som jämför med docs/import-schema.json. */
export const KANDA_RECEPTFALT: ReadonlySet<string> = RECEPTFALT
export const KANDA_INGREDIENSFALT: ReadonlySet<string> = INGREDIENSFALT

export const NARINGSSTATUSAR: readonly Naringsstatus[] = ['uppskattat', 'beraknat', 'kontrollerat']

/** Länk till originalet: bara http och https. Allt annat blir null (med en varning). */
export function tolkaReceptUrl(v: string | null): { url: string | null; varning: string | null } {
  if (v === null) return { url: null, varning: null }
  try {
    const url = new URL(v)
    // Adressen sparas som den skrevs; den öppnas bara när användaren trycker.
    if (url.protocol === 'http:' || url.protocol === 'https:') return { url: v, varning: null }
  } catch {
    // Faller igenom till varningen.
  }
  return { url: null, varning: `Länken ”${v}” är ingen webbadress (http eller https) och sparas inte.` }
}

/** Näringsstatus ur importen. Saknas den blir den uppskattat; okänt värde ger en varning. */
export function tolkaNaringsstatus(v: unknown, varningar: string[]): Naringsstatus {
  if (v === undefined || v === null || v === '') return 'uppskattat'
  const t = typeof v === 'string' ? sokformEnkel(v) : ''
  const hit = NARINGSSTATUSAR.find((s) => s === t)
  if (hit) return hit
  varningar.push(`Näringsstatus ”${String(v)}” är okänd (uppskattat, beraknat eller kontrollerat) och sparas som uppskattat.`)
  return 'uppskattat'
}

function sokformEnkel(t: string): string {
  return t.trim().toLocaleLowerCase('sv').replace(/ä/g, 'a').replace(/å/g, 'a').replace(/ö/g, 'o')
}

/**
 * Läser näringsvärden (recept och standardmåltider). Saknade eller oläsliga värden blir okända (null),
 * aldrig 0, och ger en varning. Går värdena inte ihop läggs en varning till.
 */
export function tolkaNaring(radata: unknown, varningar: string[]): Naring {
  const naring: Naring = { kcal: null, protein: null, kolhydrater: null, fett: null, fiber: null }
  if (radata === undefined || radata === null) return naring
  if (!arObjekt(radata)) {
    varningar.push('Näringsvärdena kan inte läsas och sparas som okända.')
    return naring
  }
  for (const f of NARINGSFALT) {
    const v = tal(radata[f])
    if (Number.isNaN(v) || (v !== null && v < 0)) varningar.push(`Näring: ${f} ”${String(radata[f])}” kan inte läsas och sparas som okänt.`)
    else naring[f] = v
  }
  const rimlighet = rimlighetskontroll(naring)
  if (rimlighet.status === 'avviker') varningar.push(`Näringen går inte ihop: ${rimlighetstext(rimlighet)}`)
  // IMPORTFORMAT.md, avsnitt 8 (S6). Stoppar aldrig importen.
  else if (rimlighet.status === 'kanInteKontrolleras') varningar.push(rimlighetstext(rimlighet))
  return naring
}

/** Tal ur JSON-tal eller text (”80,5”, ”6 500”). undefined = saknas, NaN = ogiltigt. */
function tal(v: unknown): number | null | typeof NaN {
  if (v === undefined || v === null || v === '') return null
  if (typeof v === 'number') return Number.isFinite(v) ? v : NaN
  if (typeof v === 'string') {
    const t = tolkaDecimal(v)
    return t.ok ? t.varde : NaN
  }
  return NaN
}

function text(v: unknown): string | null {
  if (typeof v === 'string') return v.trim() === '' ? null : v.trim()
  if (typeof v === 'number') return String(v)
  return null
}

function ingrediensFran(v: unknown, nr: number, varningar: string[], fel: string[]): Ingrediens | null {
  if (typeof v === 'string') {
    const rad = tolkaIngrediensrad(v)
    if (!rad) return null
    varningar.push(`Ingrediens ${nr} var skriven som text (”${v.trim()}”) och har tolkats.`, ...rad.varningar.map((w) => `Ingrediens ${nr}: ${w}`))
    return rad.ingrediens
  }
  if (!arObjekt(v)) {
    fel.push(`Ingrediens ${nr} kan inte läsas.`)
    return null
  }
  const namn = text(v.namn)
  if (!namn) {
    fel.push(`Ingrediens ${nr} saknar namn.`)
    return null
  }
  let mangd = tal(v.mangd)
  if (Number.isNaN(mangd) || (mangd !== null && mangd < 0)) {
    varningar.push(`${namn}: mängden ”${String(v.mangd)}” kan inte läsas och sparas som okänd.`)
    mangd = null
  }
  let anteckning = text(v.anteckning)
  let enhet: Ingrediens['enhet'] = null
  const enhetstext = text(v.enhet)
  if (enhetstext !== null) {
    const tolkad = tolkaEnhet(enhetstext)
    if (tolkad) {
      enhet = tolkad.enhet
      if (tolkad.faktor !== 1 && mangd !== null) {
        varningar.push(`${namn}: ${formateraDecimal(mangd, 1).replace(/,0$/, '')} ${enhetstext} är omräknat till ${formateraDecimal(mangd * tolkad.faktor, 0)} ml.`)
        mangd *= tolkad.faktor
      }
    } else {
      // Okänd enhet gissas aldrig: mängden blir okänd och originaltexten sparas.
      const original = [mangd !== null ? formateraDecimal(mangd, 2).replace(/,?0+$/, '') : null, enhetstext].filter(Boolean).join(' ')
      varningar.push(`${namn}: okänd enhet ”${enhetstext}”. Mängden sparas som anteckning (”${original}”).`)
      anteckning = [original, anteckning].filter(Boolean).join(', ')
      mangd = null
    }
  }
  return {
    namn,
    mangd,
    enhet,
    kategori: text(v.kategori),
    basvara: v.basvara === true,
    anteckning,
  }
}

/**
 * Kontrollerar ett recept från importen. Fel stoppar receptet, varningar gör det inte.
 * `nyttId` och `nu` skickas in så att funktionen är ren och testbar.
 */
export function valideraRecept(radata: unknown, nummer: number, nu: string, nyttId: () => string): Receptvalidering {
  const fel: string[] = []
  const varningar: string[] = []
  const okandaFalt: string[] = []
  if (!arObjekt(radata)) {
    return { nummer, namn: `Recept ${nummer}`, recept: null, fel: ['Receptet kan inte läsas.'], varningar, okandaFalt }
  }
  for (const nyckel of Object.keys(radata)) {
    if (!RECEPTFALT.has(nyckel) && !INTERNA_FALT.has(nyckel)) okandaFalt.push(nyckel)
  }

  const namn = text(radata.namn)
  if (!namn) fel.push('Namn saknas.')

  const portioner = tal(radata.portioner)
  if (portioner === null) fel.push('Antal portioner saknas.')
  else if (Number.isNaN(portioner) || portioner <= 0) fel.push(`Antal portioner ”${String(radata.portioner)}” är inget giltigt tal.`)
  else if (portioner < 1 || portioner > 50) varningar.push(`${formateraDecimal(portioner, 1).replace(/,0$/, '')} portioner ser orimligt ut.`)

  const ingredienser: Ingrediens[] = []
  if (!Array.isArray(radata.ingredienser) || radata.ingredienser.length === 0) {
    fel.push('Ingredienser saknas.')
  } else {
    radata.ingredienser.forEach((v, i) => {
      if (arObjekt(v)) {
        const okanda = Object.keys(v).filter((k) => !INGREDIENSFALT.has(k))
        for (const k of okanda) if (!okandaFalt.includes(`ingredienser.${k}`)) okandaFalt.push(`ingredienser.${k}`)
      }
      const ingrediens = ingrediensFran(v, i + 1, varningar, fel)
      if (ingrediens) ingredienser.push(ingrediens)
    })
  }

  let instruktioner: string[] = []
  if (typeof radata.instruktioner === 'string') {
    instruktioner = radata.instruktioner.split(/\r?\n/).map((s) => s.trim()).filter(Boolean)
    if (instruktioner.length > 0) varningar.push('Instruktionerna var en enda text och har delats upp per rad.')
  } else if (Array.isArray(radata.instruktioner)) {
    instruktioner = radata.instruktioner.map(text).filter((s): s is string => s !== null)
  }
  if (instruktioner.length === 0) fel.push('Instruktioner saknas.')

  const naring = tolkaNaring(radata.naringPerPortion, varningar)
  if (radata.naringPerPortion === undefined || radata.naringPerPortion === null) varningar.push('Näring saknas och sparas som okänd.')

  const tid = (falt: 'aktivTidMin' | 'totalTidMin', etikett: string): number | null => {
    const v = tal(radata[falt])
    if (Number.isNaN(v)) {
      varningar.push(`${etikett} ”${String(radata[falt])}” kan inte läsas och sparas som okänd.`)
      return null
    }
    if (v !== null && v < 0) {
      varningar.push(`${etikett} kan inte vara negativ och sparas som okänd.`)
      return null
    }
    return v
  }
  const aktivTidMin = tid('aktivTidMin', 'Aktiv tid')
  const totalTidMin = tid('totalTidMin', 'Total tid')

  let taggar: string[] = []
  if (Array.isArray(radata.taggar)) taggar = radata.taggar.map(text).filter((t): t is string => t !== null)
  else if (typeof radata.taggar === 'string') taggar = radata.taggar.split(',').map((t) => t.trim()).filter(Boolean)
  const settaTaggar = new Set<string>()
  taggar = taggar.map((t) => t.toLocaleLowerCase('sv')).filter((t) => !settaTaggar.has(t) && settaTaggar.add(t))
  const utanfor = taggarUtanforListan(taggar)
  if (utanfor.length > 0) {
    const lista = utanfor.map((t) => `”${t}”`).join(', ')
    varningar.push(
      `${utanfor.length === 1 ? `Taggen ${lista} står` : `Taggarna ${lista} står`} inte i listan över taggar (${TAGGLISTA.join(', ')}). Receptet importeras ändå.`,
    )
  }

  let betyg: Skala | null = null
  const betygTal = tal(radata.betyg)
  if (betygTal !== null) {
    if (Number.isInteger(betygTal) && betygTal >= 1 && betygTal <= 5) betyg = betygTal as Skala
    else varningar.push(`Betyget ”${String(radata.betyg)}” är inte 1–5 och hoppas över.`)
  }

  const receptUrl = tolkaReceptUrl(text(radata.receptUrl))
  if (receptUrl.varning) varningar.push(receptUrl.varning)
  const naringsstatus = tolkaNaringsstatus(radata.naringsstatus, varningar)
  const kategoritext = text(radata.kategori)
  const kategori = kategoritext === null ? null : tolkaKategori(kategoritext)
  if (kategoritext !== null && kategori === null) {
    varningar.push(`Kategorin ”${kategoritext}” är okänd och räknas fram ur namn och taggar. Tillåtna: ${KATEGORIER.map((k) => KATEGORINAMN[k].toLocaleLowerCase('sv')).join(', ')}.`)
  }
  const bildfil = text(radata.bildfil)
  const bildvarning = bildfil === null ? null : bildfilVarning(bildfil)
  if (bildvarning) varningar.push(bildvarning)

  if (fel.length > 0 || !namn || portioner === null || Number.isNaN(portioner)) {
    return { nummer, namn: namn ?? `Recept ${nummer}`, recept: null, fel, varningar, okandaFalt }
  }

  return {
    nummer,
    namn,
    recept: {
      id: nyttId(),
      namn,
      beskrivning: text(radata.beskrivning),
      portioner,
      ingredienser,
      instruktioner,
      aktivTidMin,
      totalTidMin,
      naringPerPortion: naring,
      tillagningssatt: text(radata.tillagningssatt),
      forvaring: text(radata.forvaring),
      infrysning: text(radata.infrysning),
      uppvarmning: text(radata.uppvarmning),
      alternativ: text(radata.alternativ),
      taggar,
      anteckningar: text(radata.anteckningar),
      betyg,
      favorit: radata.favorit === true,
      kalla: text(radata.kalla),
      upphovsperson: text(radata.upphovsperson),
      receptUrl: receptUrl.url,
      naringskalla: text(radata.naringskalla),
      anpassning: text(radata.anpassning),
      kategori,
      bildfil,
      bildkalla: text(radata.bildkalla),
      naringsstatus,
      arExempel: false,
      arkiverad: false,
      skapad: nu,
      andrad: nu,
    },
    fel,
    varningar,
    okandaFalt,
  }
}

/* ---------- 3. Dubbletter och förhandsgranskning ---------- */

export type Dubblettval = 'hoppaOver' | 'ersatt' | 'kopia'

export type Receptpost =
  | { grupp: 'laggsTill'; validering: Receptvalidering; recept: Recept }
  | { grupp: 'dubblett'; validering: Receptvalidering; recept: Recept; befintligt: Recept; andradeFalt: string[]; planerat: Planeradpaverkan }
  | { grupp: 'hoppasOver'; validering: Receptvalidering; recept: Recept; orsak: string }
  | { grupp: 'fel'; validering: Receptvalidering }

/** Fält som jämförs mellan importerat och befintligt recept, med namn för förhandsgranskningen. */
const JAMFORDA_FALT: [keyof Recept, string][] = [
  ['namn', 'namn'],
  ['beskrivning', 'beskrivning'],
  ['portioner', 'portioner'],
  ['ingredienser', 'ingredienser'],
  ['instruktioner', 'instruktioner'],
  ['aktivTidMin', 'aktiv tid'],
  ['totalTidMin', 'total tid'],
  ['naringPerPortion', 'näring'],
  ['tillagningssatt', 'tillagningssätt'],
  ['forvaring', 'förvaring'],
  ['infrysning', 'infrysning'],
  ['uppvarmning', 'uppvärmning'],
  ['alternativ', 'alternativ'],
  ['taggar', 'taggar'],
  ['kalla', 'källa'],
  ['upphovsperson', 'upphovsperson'],
  ['receptUrl', 'länk'],
  ['naringskalla', 'näringskälla'],
  ['anpassning', 'anpassning'],
  ['kategori', 'kategori'],
  ['bildfil', 'bildfil'],
  ['bildkalla', 'bildkälla'],
  ['naringsstatus', 'näringsstatus'],
]

function lika(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b)
}

/** Fält som behålls vid Ersätt när importen saknar dem (null). */
const BEHALLS_OM_TOMT = new Set<keyof Recept>(['bildfil', 'bildkalla', 'kategori'])

/** Vilka fält som skiljer – egna fält (betyg, favorit, anteckningar) räknas inte, och inte heller bildfil, bildkälla och kategori som importen saknar. */
export function andradeFalt(befintligt: Recept, nytt: Recept): string[] {
  return JAMFORDA_FALT.filter(([f]) => {
    if (f === 'namn') return befintligt.namn.trim().replace(/\s+/g, ' ') !== nytt.namn
    if (BEHALLS_OM_TOMT.has(f) && nytt[f] === null) return false
    return !lika(befintligt[f], nytt[f])
  }).map(([, namn]) => namn)
}

/** Planerade (ej lagade) tillagningar och måltider som får nya värden om receptet ersätts. */
export interface Planeradpaverkan {
  tillagningar: number
  maltider: number
}

/**
 * Per recept: planerade tillagningar och de planerade måltider som äter deras portioner.
 * Lagade tillagningar och bekräftade måltider räknas inte – de ändras aldrig.
 */
export function planeradPaverkan(
  tillagningar: readonly Pick<Tillagning, 'id' | 'receptId' | 'status'>[],
  portioner: readonly Pick<Portion, 'id' | 'tillagningId'>[],
  maltider: readonly Pick<Maltid, 'status' | 'innehall'>[],
): Map<string, Planeradpaverkan> {
  const ut = new Map<string, Planeradpaverkan>()
  const receptFor = new Map<string, string>()
  for (const t of tillagningar) {
    if (t.status !== 'planerad') continue
    receptFor.set(t.id, t.receptId)
    const p = ut.get(t.receptId) ?? { tillagningar: 0, maltider: 0 }
    p.tillagningar++
    ut.set(t.receptId, p)
  }
  const portionRecept = new Map<string, string>()
  for (const p of portioner) {
    const r = receptFor.get(p.tillagningId)
    if (r) portionRecept.set(p.id, r)
  }
  for (const m of maltider) {
    if (m.status !== 'planerad' || m.innehall.sort !== 'portion') continue
    const r = portionRecept.get(m.innehall.portionId)
    const p = r ? ut.get(r) : undefined
    if (p) p.maltider++
  }
  return ut
}

/** ”2 planerade tillagningar (3 måltider) får de nya värdena.” – eller null om inget planerat berörs. */
export function paverkanText(p: Planeradpaverkan | undefined): string | null {
  if (!p || p.tillagningar === 0) return null
  const t = p.tillagningar === 1 ? '1 planerad tillagning' : `${p.tillagningar} planerade tillagningar`
  const m = p.maltider === 0 ? '' : p.maltider === 1 ? ' (1 måltid)' : ` (${p.maltider} måltider)`
  return `${t}${m} får de nya värdena.`
}

/**
 * Delar upp importen i grupper (IMPORTFORMAT.md, avsnitt 8). Dubblett = samma namn
 * (gemener, utan extra mellanslag) som ett recept som inte är arkiverat.
 */
export function planeraReceptimport(
  befintliga: readonly Recept[],
  valideringar: readonly Receptvalidering[],
  paverkan: ReadonlyMap<string, Planeradpaverkan> = new Map(),
): Receptpost[] {
  const finns = new Map(befintliga.filter((r) => !r.arkiverad).map((r) => [normaliseraNamn(r.namn), r]))
  // Bildfiler som redan används, per recept (namnnyckel), för att varna för dubbletter.
  const bildfiler = new Map<string, string>()
  for (const r of befintliga) if (!r.arkiverad && r.bildfil) bildfiler.set(r.bildfil.toLowerCase(), r.namn)
  const iImporten = new Set<string>()
  const bildfilerIImporten = new Map<string, string>()
  return valideringar.map((v): Receptpost => {
    const recept = v.recept
    if (!recept) return { grupp: 'fel', validering: v }
    const nyckel = normaliseraNamn(recept.namn)
    if (iImporten.has(nyckel)) return { grupp: 'hoppasOver', validering: v, recept, orsak: 'Finns två gånger i importen – den första används.' }
    iImporten.add(nyckel)
    let validering = v
    if (recept.bildfil) {
      const fil = recept.bildfil.toLowerCase()
      const iFil = bildfilerIImporten.get(fil)
      const iAppen = bildfiler.get(fil)
      const extra: string[] = []
      if (iFil !== undefined) extra.push(`Bildfilen ”${recept.bildfil}” används också av ”${iFil}” i importen. Filnamnet ska vara unikt.`)
      else if (iAppen !== undefined && normaliseraNamn(iAppen) !== nyckel) extra.push(`Bildfilen ”${recept.bildfil}” används redan av ”${iAppen}”. Filnamnet ska vara unikt.`)
      bildfilerIImporten.set(fil, recept.namn)
      if (extra.length > 0) validering = { ...v, varningar: [...v.varningar, ...extra] }
    }
    const befintligt = finns.get(nyckel)
    if (!befintligt) return { grupp: 'laggsTill', validering, recept }
    const andrade = andradeFalt(befintligt, recept)
    if (andrade.length === 0) return { grupp: 'hoppasOver', validering, recept, orsak: 'Finns redan, likadant.' }
    const planerat = paverkan.get(befintligt.id) ?? { tillagningar: 0, maltider: 0 }
    return { grupp: 'dubblett', validering, recept, befintligt, andradeFalt: andrade, planerat }
  })
}

/** ”Kycklinggratäng (2)”, eller (3) om (2) också finns. */
export function unikKopianamn(namn: string, upptagna: ReadonlySet<string>): string {
  for (let n = 2; ; n++) {
    const forslag = `${namn} (${n})`
    if (!upptagna.has(normaliseraNamn(forslag))) return forslag
  }
}

export interface Receptskrivning {
  /** Nya recept. */
  nya: Recept[]
  /** Befintliga recept som ersätts (samma id). */
  ersatta: Recept[]
  /** Per ersatt recept (id): vilka fält som ändrades, för händelseloggen. */
  andringar?: Record<string, string[]>
}

/**
 * Det som ska skrivas efter användarens val. Ersätt behåller receptets id (och därmed bilden),
 * betyg, favorit och egna anteckningar, och bildfil, bildkälla och kategori när importen saknar dem.
 * Kopia får ett nytt namn.
 */
export function tillampaReceptval(
  plan: readonly Receptpost[],
  val: (post: Extract<Receptpost, { grupp: 'dubblett' }>) => Dubblettval,
  befintliga: readonly Recept[],
): Receptskrivning {
  const upptagna = new Set(befintliga.map((r) => normaliseraNamn(r.namn)))
  for (const p of plan) if (p.grupp === 'laggsTill') upptagna.add(normaliseraNamn(p.recept.namn))
  const nya: Recept[] = []
  const ersatta: Recept[] = []
  const andringar: Record<string, string[]> = {}
  for (const p of plan) {
    if (p.grupp === 'laggsTill') nya.push(p.recept)
    if (p.grupp !== 'dubblett') continue
    const v = val(p)
    if (v === 'ersatt') {
      const b = p.befintligt
      ersatta.push({
        ...p.recept,
        id: b.id,
        skapad: b.skapad,
        betyg: b.betyg ?? p.recept.betyg,
        favorit: b.favorit || p.recept.favorit,
        anteckningar: b.anteckningar ?? p.recept.anteckningar,
        bildfil: p.recept.bildfil ?? b.bildfil,
        bildkalla: p.recept.bildkalla ?? b.bildkalla,
        kategori: p.recept.kategori ?? b.kategori,
        arExempel: false,
        arkiverad: false,
      })
      andringar[b.id] = p.andradeFalt
    } else if (v === 'kopia') {
      const namn = unikKopianamn(p.recept.namn, upptagna)
      upptagna.add(normaliseraNamn(namn))
      nya.push({ ...p.recept, namn })
    }
  }
  return { nya, ersatta, andringar }
}

/* ---------- Dagslogg i JSON ---------- */

const DAGSLOGG_IGNORERAS = ['sovnTimmar', 'sovnKvalitet', 'energi', 'hunger', 'mattnad', 'foljsamhet', 'kommentar']

/**
 * Dagslogg i JSON → samma rader som radformatet (vikt och steg).
 * Övriga fält importeras inte än – det sägs i en varning, inget försvinner tyst.
 */
export function dagsloggFranJson(poster: readonly unknown[], idag: Datum): { rader: Radformatrad[]; fel: Radfel[] } {
  const rader: Radformatrad[] = []
  const fel: Radfel[] = []
  const sett = new Set<string>()
  poster.forEach((p, i) => {
    const radnummer = i + 1
    const nyttFel = (orsak: string) => fel.push({ radnummer, text: JSON.stringify(p), orsak })
    if (!arObjekt(p)) return nyttFel('Posten kan inte läsas.')
    const datum = typeof p.datum === 'string' ? p.datum : ''
    if (!arGiltigtDatum(datum)) return nyttFel('Datumet ska skrivas ÅÅÅÅ-MM-DD.')
    if (sett.has(datum)) return nyttFel('Datumet finns redan tidigare i importen.')
    const vikt = tal(p.vikt)
    const steg = tal(p.steg)
    if (Number.isNaN(vikt) || (vikt !== null && vikt <= 0)) return nyttFel(`Vikten ”${String(p.vikt)}” är inget giltigt tal.`)
    if (Number.isNaN(steg) || (steg !== null && (!Number.isInteger(steg) || steg < 0))) return nyttFel(`Stegen ”${String(p.steg)}” är inget giltigt heltal.`)
    const varningar: string[] = []
    const ignorerade = DAGSLOGG_IGNORERAS.filter((f) => p[f] !== undefined && p[f] !== null)
    if (ignorerade.length > 0) varningar.push(`Importeras inte än: ${ignorerade.join(', ')}.`)
    if (vikt === null && steg === null) return nyttFel(ignorerade.length > 0 ? `Bara ${ignorerade.join(', ')} – det importeras inte än.` : 'Posten saknar både vikt och steg.')
    if (vikt !== null && (vikt < VIKTINTERVALL.min || vikt > VIKTINTERVALL.max)) return nyttFel(orimligVikt(vikt))

    if (steg !== null && steg > STEGINTERVALL.max) varningar.push(`${formateraDecimal(steg, 0)} steg ser orimligt ut.`)
    if (datum > idag) varningar.push('Datumet ligger i framtiden.')
    sett.add(datum)
    rader.push({ radnummer, datum, vikt, steg, varningar })
  })
  return { rader, fel }
}

/** Radformat och JSON-dagsloggar i samma import blir en gemensam lista. Senare datum-dubbletter blir fel. */
export function samladeDagsloggar(t: Texttolkning, idag: Datum): { rader: Radformatrad[]; fel: Radfel[] } {
  const rader: Radformatrad[] = []
  const fel: Radfel[] = []
  const sett = new Set<string>()
  const lagg = (r: { rader: Radformatrad[]; fel: Radfel[] }) => {
    fel.push(...r.fel)
    for (const rad of r.rader) {
      if (sett.has(rad.datum)) fel.push({ radnummer: rad.radnummer, text: rad.datum, orsak: 'Datumet finns redan tidigare i importen.' })
      else {
        sett.add(rad.datum)
        rader.push(rad)
      }
    }
  }
  for (const text of t.radformat) lagg(tolkaRadformat(text, idag))
  for (const k of t.kuvert) if (k.typ === 'dagslogg') lagg(dagsloggFranJson(k.data, idag))
  return { rader, fel }
}

/* ---------- Export av receptbiblioteket ---------- */

/** Receptbiblioteket i importformatet, utan bilder och utan appens interna fält. */
export function exporteraRecept(recept: readonly Recept[]): string {
  const data = recept
    .filter((r) => !r.arkiverad)
    .map((r) => ({
      namn: r.namn,
      beskrivning: r.beskrivning,
      portioner: r.portioner,
      aktivTidMin: r.aktivTidMin,
      totalTidMin: r.totalTidMin,
      ingredienser: r.ingredienser,
      instruktioner: r.instruktioner,
      naringPerPortion: r.naringPerPortion,
      tillagningssatt: r.tillagningssatt,
      taggar: r.taggar,
      forvaring: r.forvaring,
      infrysning: r.infrysning,
      uppvarmning: r.uppvarmning,
      alternativ: r.alternativ,
      kategori: r.kategori,
      kalla: r.kalla,
      upphovsperson: r.upphovsperson,
      receptUrl: r.receptUrl,
      anpassning: r.anpassning,
      naringskalla: r.naringskalla,
      naringsstatus: r.naringsstatus,
      bildfil: r.bildfil,
      bildkalla: r.bildkalla,
      anteckningar: r.anteckningar,
      betyg: r.betyg,
      favorit: r.favorit,
    }))
  return JSON.stringify({ format: IMPORTFORMAT, version: IMPORTVERSION, typ: 'recept', data }, null, 1)
}
