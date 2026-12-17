/**
 * E1 · S1: kontroll av en säkerhetskopias innehåll innan något skrivs. Ren funktion.
 *
 * Körs två gånger vid återställning: mot filens eget schema före migreringen och mot appens schema
 * efter, och en tredje gång i skrivfunktionen. Se docs/DATAMODELL.md, avsnitt 7, och BESLUT.md.
 *
 * Stoppar: en tabell som saknas (en tom lista är giltig), en post utan nyckel, två poster med samma
 * nyckel och de referenser som appen själv alltid håller ihop (portion → tillagning, måltid → portion,
 * tillagning → recept). Övriga referenser ger bara en varning, så att en giltig kopia aldrig låses ute.
 */
import type { Tabelldata } from '../db/migreringar'
import type { Schemaversion } from '../db/schema'
import { formateraHeltal } from '../lib/tal'
import { tabellnamn } from '../lib/text'

/** Tabellernas primärnyckel: ett fält eller en sammansatt nyckel. */
export type Nyckelsokvag = string | string[]
export type Tabellnycklar = Record<string, Nyckelsokvag>

export interface Kontrollfel {
  tabell: string
  text: string
}

export interface Kontrollresultat {
  fel: Kontrollfel[]
  varningar: string[]
}

/** Tabellerna med receptbilder. En kopia utan bilder får sakna dem. */
const BILDTABELLER = ['receptbild', 'receptminiatyr']

/** Primärnyckeln ur Dexie-syntaxen: första fältet, utan ++ och med [a+b] som sammansatt nyckel. */
export function primarnyckel(spec: string): Nyckelsokvag {
  const forsta = (spec.split(',')[0] ?? '').trim().replace(/^\+\+/, '')
  const sammansatt = /^\[(.+)\]$/.exec(forsta)
  return sammansatt ? (sammansatt[1] as string).split('+').map((d) => d.trim()) : forsta
}

export function nycklarForSchema(schema: Schemaversion): Tabellnycklar {
  return Object.fromEntries(Object.entries(schema.tabeller).map(([namn, spec]) => [namn, primarnyckel(spec)]))
}

function nyckeldel(v: unknown): boolean {
  return (typeof v === 'string' && v !== '') || (typeof v === 'number' && Number.isFinite(v))
}

/** Postens nyckel som text för jämförelse, eller null om den saknas eller är ogiltig. */
function nyckelFor(post: unknown, sokvag: Nyckelsokvag): string | null {
  const p = post as Record<string, unknown>
  const delar = (Array.isArray(sokvag) ? sokvag : [sokvag]).map((d) => p[d])
  return delar.every(nyckeldel) ? JSON.stringify(delar) : null
}

const poster = (n: number) => (n === 1 ? '1 post' : `${formateraHeltal(n)} poster`)

function idn(data: Tabelldata, tabell: string): Set<unknown> {
  return new Set((data[tabell] ?? []).map((p) => (p as { id?: unknown }).id))
}

/** Portion-id som en måltids innehåll eller planerade innehåll pekar på. */
function portionsreferenser(maltid: unknown): string[] {
  const m = maltid as { innehall?: unknown; planerat?: unknown }
  return [m.innehall, m.planerat].flatMap((i) => {
    const innehall = i as { sort?: unknown; portionId?: unknown } | null | undefined
    return innehall?.sort === 'portion' && typeof innehall.portionId === 'string' ? [innehall.portionId] : []
  })
}

/** Räknar poster i `tabell` vars referens inte finns bland `mal`. Tabeller som inte finns hoppas över. */
function trasiga(data: Tabelldata, tabell: string, mal: Set<unknown>, referenser: (post: unknown) => unknown[]): number {
  return (data[tabell] ?? []).filter((p) => referenser(p).some((r) => r !== null && r !== undefined && !mal.has(r))).length
}

/**
 * Kontrollerar data mot tabellernas nycklar. `utanBilder`: kopian är märkt `"bilder": false`
 * och får sakna bildtabellerna.
 */
export function kontrolleraTabelldata(data: Tabelldata, nycklar: Tabellnycklar, { utanBilder = false }: { utanBilder?: boolean } = {}): Kontrollresultat {
  const fel: Kontrollfel[] = []
  const varningar: string[] = []

  for (const [tabell, sokvag] of Object.entries(nycklar)) {
    const lista = data[tabell]
    if (lista === undefined) {
      if (!(utanBilder && BILDTABELLER.includes(tabell))) fel.push({ tabell, text: `Tabellen ”${tabellnamn(tabell)}” saknas i kopian.` })
      continue
    }
    const sedda = new Set<string>()
    let utanNyckel = 0
    let dubbletter = 0
    for (const post of lista) {
      const nyckel = nyckelFor(post, sokvag)
      if (nyckel === null) utanNyckel++
      else if (sedda.has(nyckel)) dubbletter++
      else sedda.add(nyckel)
    }
    const falt = Array.isArray(sokvag) ? sokvag.join(' och ') : sokvag
    if (utanNyckel > 0) fel.push({ tabell, text: `”${tabellnamn(tabell)}”: ${poster(utanNyckel)} saknar nyckel (${falt}).` })
    if (dubbletter > 0) fel.push({ tabell, text: `”${tabellnamn(tabell)}”: ${poster(dubbletter)} har samma nyckel som en annan post.` })
  }

  // Referenser som appen själv alltid håller ihop. Kontrolleras bara när båda tabellerna finns.
  const blockerande: [string, string, (p: unknown) => unknown[], string][] = [
    ['portion', 'tillagning', (p) => [(p as { tillagningId?: unknown }).tillagningId], 'en tillagning'],
    ['maltid', 'portion', portionsreferenser, 'en portion'],
    ['tillagning', 'recept', (p) => [(p as { receptId?: unknown }).receptId], 'ett recept'],
  ]
  for (const [tabell, mal, referenser, vad] of blockerande) {
    if (!(tabell in nycklar) || !(mal in nycklar) || !data[tabell] || !data[mal]) continue
    const antal = trasiga(data, tabell, idn(data, mal), referenser)
    if (antal > 0) fel.push({ tabell, text: `”${tabellnamn(tabell)}”: ${poster(antal)} pekar på ${vad} som saknas i kopian.` })
  }

  // Varningar: kan finnas i äldre data utan att något blir fel.
  const recept = idn(data, 'recept')
  for (const tabell of BILDTABELLER) {
    if (!data[tabell] || !data.recept) continue
    const antal = trasiga(data, tabell, recept, (p) => [(p as { receptId?: unknown }).receptId])
    if (antal > 0) varningar.push(`”${tabellnamn(tabell)}”: ${poster(antal)} hör till recept som saknas i kopian.`)
  }
  if (data.vanregistrering && data.vana) {
    const antal = trasiga(data, 'vanregistrering', idn(data, 'vana'), (p) => [(p as { vanaId?: unknown }).vanaId])
    if (antal > 0) varningar.push(`”${tabellnamn('vanregistrering')}”: ${poster(antal)} hör till en vana som saknas i kopian.`)
  }

  return { fel, varningar }
}

export interface Jamforelserad {
  namn: string
  nu: number
  efter: number
}

/** Förhandsgranskningen: antal nu och efter återställningen per tabell, och vilka som minskar. */
export function jamforAterstallning(nu: Record<string, number>, efter: Record<string, number>): { rader: Jamforelserad[]; fallerBort: Jamforelserad[] } {
  const namn = [...new Set([...Object.keys(nu), ...Object.keys(efter)])].sort((a, b) => a.localeCompare(b, 'sv'))
  const rader = namn.map((n) => ({ namn: n, nu: nu[n] ?? 0, efter: efter[n] ?? 0 })).filter((r) => r.nu > 0 || r.efter > 0)
  return { rader, fallerBort: rader.filter((r) => r.efter < r.nu) }
}
