/**
 * Import av träningsprogram (IMPORTFORMAT.md, avsnitt 6). Rena funktioner – ingenting sparas här.
 * Tolerant: okända fält ignoreras, ogiltiga värden blir okända (null) med en varning, och
 * ett pass med okänd typ blir ”annat”. Ett program utan namn eller utan giltiga pass hoppas över.
 */
import { arGiltigtDatum } from '../lib/datum'
import { tolkaDecimal } from '../lib/tal'
import type { Ovning, Passmall, Passtyp, Traningsprogram } from '../db/typer'
import { PASSTYPER } from './pass'

export interface Programvalidering {
  nummer: number
  namn: string
  program: Traningsprogram | null
  fel: string[]
  varningar: string[]
}

const arObjekt = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

function text(v: unknown): string | null {
  return typeof v === 'string' && v.trim() !== '' ? v.trim() : null
}

/** Tal ur JSON: number eller text med komma. Ogiltigt eller utanför gränserna ger null och en varning. */
function tal(v: unknown, falt: string, min: number, max: number, heltal: boolean, varningar: string[]): number | null {
  if (v === null || v === undefined || v === '') return null
  const t = typeof v === 'number' ? { ok: Number.isFinite(v), varde: v } : typeof v === 'string' ? tolkaDecimal(v) : { ok: false, varde: null }
  if (!t.ok || t.varde === null || t.varde < min || t.varde > max || (heltal && !Number.isInteger(t.varde))) {
    varningar.push(`${falt}: ”${String(v)}” kunde inte läsas och lämnas tomt.`)
    return null
  }
  return t.varde
}

function passtyp(v: unknown, namn: string, varningar: string[]): Passtyp {
  const t = typeof v === 'string' ? v.trim().toLowerCase() : ''
  if ((PASSTYPER as readonly string[]).includes(t)) return t as Passtyp
  if (t === 'sim' || t === 'simma') return 'simning'
  varningar.push(`${namn}: okänd passtyp ”${String(v ?? '')}” – sparas som annat.`)
  return 'annat'
}

function ovning(v: unknown, pass: string, varningar: string[]): Ovning | null {
  if (typeof v === 'string' && v.trim() !== '') return { namn: v.trim(), set: null, reps: null, sekunder: null, belastningKg: null }
  if (!arObjekt(v)) return null
  const namn = text(v.namn)
  if (!namn) {
    varningar.push(`${pass}: en övning utan namn hoppas över.`)
    return null
  }
  return {
    namn,
    set: tal(v.set, `${namn}, set`, 1, 20, true, varningar),
    reps: tal(v.reps, `${namn}, reps`, 1, 500, true, varningar),
    sekunder: tal(v.sekunder, `${namn}, sekunder`, 1, 3600, true, varningar),
    belastningKg: tal(v.belastningKg, `${namn}, belastning`, 0, 500, false, varningar),
  }
}

function passmall(v: unknown, nummer: number, nyttId: () => string, varningar: string[]): Passmall | null {
  if (!arObjekt(v)) {
    varningar.push(`Pass ${nummer} kunde inte läsas och hoppas över.`)
    return null
  }
  const typ = passtyp(v.typ, text(v.namn) ?? `Pass ${nummer}`, varningar)
  const namn = text(v.namn) ?? (typ === 'annat' ? `Pass ${nummer}` : typ[0]!.toUpperCase() + typ.slice(1))
  const dagar = Array.isArray(v.veckodagar) ? v.veckodagar : []
  const veckodagar = [...new Set(dagar.filter((d): d is number => typeof d === 'number' && Number.isInteger(d) && d >= 1 && d <= 7))].sort((a, b) => a - b)
  if (dagar.length !== veckodagar.length) varningar.push(`${namn}: veckodagar ska vara 1–7 (1 = måndag). Ogiltiga dagar hoppas över.`)
  if (veckodagar.length === 0) varningar.push(`${namn}: inga veckodagar – passet läggs inte ut i veckan.`)
  return {
    id: nyttId(),
    namn,
    typ,
    veckodagar,
    varaktighetMin: tal(v.varaktighetMin, `${namn}, tid`, 1, 600, true, varningar),
    ovningar: (Array.isArray(v.ovningar) ? v.ovningar : []).map((o) => ovning(o, namn, varningar)).filter((o): o is Ovning => o !== null),
  }
}

export function valideraTraningsprogram(data: unknown, nummer: number, nu: string, nyttId: () => string): Programvalidering {
  const fel: string[] = []
  const varningar: string[] = []
  if (!arObjekt(data)) return { nummer, namn: `Program ${nummer}`, program: null, fel: ['Programmet kunde inte läsas.'], varningar }
  const namn = text(data.namn)
  if (!namn) fel.push('Programmet saknar namn.')
  const datum = (v: unknown, falt: string) => {
    if (v === null || v === undefined || v === '') return null
    if (typeof v === 'string' && arGiltigtDatum(v)) return v
    varningar.push(`${falt}: ”${String(v)}” är inget giltigt datum (ÅÅÅÅ-MM-DD) och lämnas tomt.`)
    return null
  }
  const startdatum = datum(data.startdatum, 'Startdatum')
  let slutdatum = datum(data.slutdatum, 'Slutdatum')
  if (startdatum && slutdatum && slutdatum < startdatum) {
    varningar.push('Slutdatum är före startdatum och lämnas tomt (tills vidare).')
    slutdatum = null
  }
  const rapass = Array.isArray(data.pass) ? data.pass : []
  const pass = rapass.map((p, i) => passmall(p, i + 1, nyttId, varningar)).filter((p): p is Passmall => p !== null)
  if (pass.length === 0) fel.push('Programmet har inga pass.')
  const visatNamn = namn ?? `Program ${nummer}`
  if (fel.length > 0) return { nummer, namn: visatNamn, program: null, fel, varningar }
  return {
    nummer,
    namn: visatNamn,
    program: { id: nyttId(), namn: visatNamn, startdatum, slutdatum, pass, arkiverad: false, skapad: nu, andrad: nu },
    fel,
    varningar,
  }
}

const normalisera = (s: string) => s.trim().toLocaleLowerCase('sv').replace(/\s+/g, ' ')

/** Ett aktivt program med samma namn – importen frågar då om det ska hoppas över eller ersättas. */
export function hittaDubblett(befintliga: readonly Traningsprogram[], namn: string): Traningsprogram | null {
  return befintliga.find((p) => !p.arkiverad && normalisera(p.namn) === normalisera(namn)) ?? null
}
