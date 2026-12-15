/**
 * Räddningskopia från felskärmen vid start (GRANSKNING.md, B1).
 *
 * Läser databasen med vanlig IndexedDB, utan version och utan Dexie-schemat, så att den går att läsa
 * även när appen inte kan öppna den. Går det inte används den senaste ögonblicksbilden. Resultatet är
 * en vanlig säkerhetskopia som återställningen förstår.
 */
import type { Tabelldata } from '../db/migreringar'
import { ogonblicksbildDatabasnamn } from '../db/ogonblicksbild'
import { tidpunkt } from '../lib/datum'
import { byggSakerhetskopia, type Sakerhetskopia } from './format'

/** Dexie sparar schemaversionen × 10 som IndexedDB-version. */
export function schemaversionFranIdb(idbVersion: number): number {
  return Math.round(idbVersion / 10)
}

interface Radata {
  idbVersion: number
  data: Tabelldata
}

function begaran<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error ?? new Error('Okänt fel i IndexedDB'))
  })
}

/**
 * Öppnar en befintlig databas utan att ange version. Finns den inte avbryts öppningen,
 * så att ingen tom databas skapas. null = databasen finns inte.
 */
function oppnaBefintlig(namn: string, idb: IDBFactory): Promise<IDBDatabase | null> {
  return new Promise((resolve, reject) => {
    let fanns = true
    const req = idb.open(namn)
    req.onupgradeneeded = (e) => {
      // Version 0 → databasen fanns inte. Avbryt, så att den inte skapas.
      if (e.oldVersion === 0) {
        fanns = false
        req.transaction?.abort()
      }
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = (e) => {
      if (!fanns) {
        e.preventDefault()
        resolve(null)
      } else reject(req.error ?? new Error('Databasen gick inte att öppna'))
    }
    req.onblocked = () => reject(new Error('Databasen är upptagen av en annan flik. Stäng andra flikar med appen och försök igen.'))
  })
}

/** Läser alla tabeller i huvuddatabasen direkt. null = databasen finns inte. */
export async function lasDatabasDirekt(namn: string, idb: IDBFactory = indexedDB): Promise<Radata | null> {
  const db = await oppnaBefintlig(namn, idb)
  if (!db) return null
  try {
    const tabeller = [...db.objectStoreNames]
    const data: Tabelldata = {}
    if (tabeller.length > 0) {
      // Alla läsningar startas på en gång, så att transaktionen inte hinner avslutas mellan dem.
      const tx = db.transaction(tabeller, 'readonly')
      const resultat = await Promise.all(tabeller.map((tabell) => begaran(tx.objectStore(tabell).getAll())))
      tabeller.forEach((tabell, i) => (data[tabell] = resultat[i] as unknown[]))
    }
    return { idbVersion: db.version, data }
  } finally {
    db.close()
  }
}

export interface DirektOgonblicksbild {
  tidpunkt: string
  schemaversion: number
  data: Tabelldata
}

/** Den nyaste ögonblicksbilden, läst direkt. null = ingen finns. */
export async function lasSenasteOgonblicksbildDirekt(huvudnamn: string, idb: IDBFactory = indexedDB): Promise<DirektOgonblicksbild | null> {
  const db = await oppnaBefintlig(ogonblicksbildDatabasnamn(huvudnamn), idb)
  if (!db) return null
  try {
    if (!db.objectStoreNames.contains('bilder')) return null
    const tx = db.transaction('bilder', 'readonly')
    const markor = await begaran(tx.objectStore('bilder').openCursor(null, 'prev'))
    const bild = markor?.value as Partial<DirektOgonblicksbild> | undefined
    if (!bild || typeof bild.schemaversion !== 'number' || !bild.data) return null
    return { tidpunkt: bild.tidpunkt ?? '', schemaversion: bild.schemaversion, data: bild.data }
  } finally {
    db.close()
  }
}

export type Raddningsresultat =
  | { ok: true; kalla: 'databas'; kopia: Sakerhetskopia; poster: number }
  | { ok: true; kalla: 'ogonblicksbild'; kopia: Sakerhetskopia; poster: number; tidpunkt: string }
  | { ok: false; fel: string }

const antalPoster = (data: Tabelldata) => Object.values(data).reduce((s, p) => s + p.length, 0)

/**
 * Databasen först. Går den inte att läsa, eller är den tom, används den senaste ögonblicksbilden.
 * Kopian får databasens egen schemaversion; återställningen migrerar den som vanligt.
 */
export async function raddningskopia(namn: string, nu: Date = new Date(), idb: IDBFactory = indexedDB): Promise<Raddningsresultat> {
  let databasfel: string | null = null
  try {
    const radata = await lasDatabasDirekt(namn, idb)
    if (radata && antalPoster(radata.data) > 0) {
      return {
        ok: true,
        kalla: 'databas',
        kopia: byggSakerhetskopia(radata.data, schemaversionFranIdb(radata.idbVersion), tidpunkt(nu)),
        poster: antalPoster(radata.data),
      }
    }
  } catch (e) {
    databasfel = e instanceof Error ? e.message : String(e)
  }
  try {
    const bild = await lasSenasteOgonblicksbildDirekt(namn, idb)
    if (bild) {
      return {
        ok: true,
        kalla: 'ogonblicksbild',
        kopia: byggSakerhetskopia(bild.data, bild.schemaversion, tidpunkt(nu)),
        poster: antalPoster(bild.data),
        tidpunkt: bild.tidpunkt,
      }
    }
  } catch (e) {
    databasfel ??= e instanceof Error ? e.message : String(e)
  }
  return {
    ok: false,
    fel: databasfel ? `Datan gick inte att läsa: ${databasfel}` : 'Det finns ingen data att spara i den här webbläsaren.',
  }
}
