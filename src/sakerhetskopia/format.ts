/**
 * Säkerhetskopians filformat och rena funktioner för att bygga, tolka,
 * migrera och sammanfatta den. Se docs/DATAMODELL.md, avsnitt 7.
 */
import { arGiltigtDatum, type Datum } from '../lib/datum'
import { MIGRERINGAR, migreraData, type Migrering, type Tabelldata } from '../db/migreringar'
import { SCHEMAVERSIONER, TABELLER_MED_DATUM, senasteVersion, type Schemaversion } from '../db/schema'

export const FORMAT = 'halsoapp-sakerhetskopia'
export const FORMATVERSION = 1

export interface Sakerhetskopia {
  format: typeof FORMAT
  version: number
  schemaversion: number
  exporterad: string
  data: Tabelldata
  /** false: kopian sparades utan receptbilder (fas 8a). Saknas i kopior med bilder och i äldre kopior. */
  bilder?: false
}

/** Tabellerna med receptbilder. En kopia utan bilder saknar dem. */
export const BILDTABELLER = ['receptbild', 'receptminiatyr'] as const

export function byggSakerhetskopia(data: Tabelldata, schemaversion: number, exporterad: string): Sakerhetskopia {
  return { format: FORMAT, version: FORMATVERSION, schemaversion, exporterad, data }
}

export function tillText(kopia: Sakerhetskopia): string {
  return JSON.stringify(kopia, null, 1)
}

/** Samma kopia utan receptbilder, märkt `"bilder": false`. */
export function utanBilder(kopia: Sakerhetskopia): Sakerhetskopia {
  const data: Tabelldata = { ...kopia.data }
  for (const t of BILDTABELLER) delete data[t]
  return { ...kopia, bilder: false, data }
}

/** Filens storlek i byte, som den sparas. */
export function filstorlek(kopia: Sakerhetskopia): number {
  return new TextEncoder().encode(tillText(kopia)).length
}

/**
 * Vid återställning av en kopia utan bilder: appens egna bilder behålls för de recept som finns i
 * kopian. Bilder för recept som inte finns i kopian följer inte med. Kopior med bilder ändras inte.
 */
export function medBehallnaBilder(kopia: Sakerhetskopia, befintliga: Tabelldata): Tabelldata {
  if (kopia.bilder !== false) return kopia.data
  const recept = new Set((kopia.data.recept ?? []).map((r) => (r as { id?: unknown }).id))
  const data: Tabelldata = { ...kopia.data }
  for (const t of BILDTABELLER) data[t] = (befintliga[t] ?? []).filter((b) => recept.has((b as { receptId?: unknown }).receptId))
  return data
}

export function filnamn(datum: Datum): string {
  return `stadig-${datum}.backup.txt`
}

export type Tolkningsresultat =
  | { ok: true; kopia: Sakerhetskopia; varningar: string[] }
  | { ok: false; fel: string }

function arObjekt(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}

/**
 * Tolkar och kontrollerar en säkerhetskopia och migrerar den till aktuell schemaversion.
 * Ändrar ingenting i databasen.
 */
export function tolkaSakerhetskopia(
  text: string,
  versioner: Schemaversion[] = SCHEMAVERSIONER,
  migreringar: Migrering[] = MIGRERINGAR,
): Tolkningsresultat {
  let radata: unknown
  try {
    radata = JSON.parse(text)
  } catch {
    return { ok: false, fel: 'Filen är ingen giltig säkerhetskopia (kan inte läsas som JSON).' }
  }
  if (!arObjekt(radata) || radata.format !== FORMAT) {
    return { ok: false, fel: 'Filen är ingen säkerhetskopia från Stadig.' }
  }
  const { version, schemaversion, exporterad, data, bilder } = radata
  if (typeof version !== 'number' || typeof schemaversion !== 'number' || !Number.isInteger(schemaversion)) {
    return { ok: false, fel: 'Säkerhetskopian saknar versionsnummer.' }
  }
  const aktuellSchema = senasteVersion(versioner)
  if (version > FORMATVERSION || schemaversion > aktuellSchema.version) {
    return { ok: false, fel: 'Säkerhetskopian kommer från en nyare version av appen. Uppdatera appen och försök igen.' }
  }
  if (schemaversion < 1) return { ok: false, fel: 'Säkerhetskopian har ett ogiltigt versionsnummer.' }
  if (!arObjekt(data)) return { ok: false, fel: 'Säkerhetskopian saknar data.' }

  const tabelldata: Tabelldata = {}
  for (const [namn, poster] of Object.entries(data)) {
    if (!Array.isArray(poster)) return { ok: false, fel: `Tabellen ”${namn}” är skadad.` }
    if (!poster.every(arObjekt)) return { ok: false, fel: `Tabellen ”${namn}” innehåller skadade poster.` }
    tabelldata[namn] = poster
  }

  // En kopia utan bilder: bildtabellerna tas bort även om en migrering skapat dem tomma.
  const utan = bilder === false
  let migrerad: Tabelldata
  try {
    migrerad = migreraData(tabelldata, schemaversion, aktuellSchema.version, migreringar)
  } catch (e) {
    return { ok: false, fel: `Säkerhetskopian kunde inte uppdateras till appens version: ${(e as Error).message}` }
  }

  const varningar: string[] = []
  const kanda = new Set(Object.keys(aktuellSchema.tabeller))
  const resultat: Tabelldata = {}
  for (const [namn, poster] of Object.entries(migrerad)) {
    if (utan && (BILDTABELLER as readonly string[]).includes(namn)) continue
    if (kanda.has(namn)) resultat[namn] = poster
    else varningar.push(`Okänd tabell ”${namn}” hoppas över (${poster.length} poster).`)
  }

  return {
    ok: true,
    kopia: {
      format: FORMAT,
      version: FORMATVERSION,
      schemaversion: aktuellSchema.version,
      exporterad: typeof exporterad === 'string' ? exporterad : '',
      data: resultat,
      ...(utan ? { bilder: false as const } : {}),
    },
    varningar,
  }
}

export interface Sammanfattning {
  exporterad: string
  tabeller: { namn: string; antal: number }[]
  totalt: number
  datumintervall: { fran: Datum; till: Datum } | null
  /** Kopian sparades utan receptbilder. */
  utanBilder: boolean
}

/** Underlag för förhandsgranskningen före återställning. */
export function sammanfatta(kopia: Sakerhetskopia): Sammanfattning {
  const tabeller = Object.entries(kopia.data)
    .map(([namn, poster]) => ({ namn, antal: poster.length }))
    .filter((t) => t.antal > 0)
    .sort((a, b) => a.namn.localeCompare(b.namn, 'sv'))
  let fran: Datum | null = null
  let till: Datum | null = null
  for (const namn of TABELLER_MED_DATUM) {
    for (const post of kopia.data[namn] ?? []) {
      // Markerade dagar (dagstagg) har fran och till i stället för datum.
      const p = post as { datum?: unknown; fran?: unknown; till?: unknown }
      for (const datum of [p.datum, p.fran, p.till]) {
        if (typeof datum !== 'string' || !arGiltigtDatum(datum)) continue
        if (fran === null || datum < fran) fran = datum
        if (till === null || datum > till) till = datum
      }
    }
  }
  return {
    exporterad: kopia.exporterad,
    tabeller,
    totalt: tabeller.reduce((s, t) => s + t.antal, 0),
    datumintervall: fran !== null && till !== null ? { fran, till } : null,
    utanBilder: kopia.bilder === false,
  }
}
