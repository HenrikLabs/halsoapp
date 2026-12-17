/**
 * Ögonblicksbilder: en kopia av hela databasen som sparas i en egen databas
 * före varje migrering och återställning. En egen databas överlever även om
 * uppgraderingen av huvuddatabasen skulle misslyckas.
 */
import { Dexie, type Table } from 'dexie'
import { idag, tidpunkt } from '../lib/datum'
import { attTaBort, type Bildinfo } from './ogonblicksbildRegler'
import type { Tabelldata } from './migreringar'
import type { Tidpunkt } from './typer'

export const BEHALL_ANTAL = 3

export interface Ogonblicksbild {
  id?: number
  tidpunkt: Tidpunkt
  orsak: 'fore-migrering' | 'fore-aterstallning'
  schemaversion: number
  data: Tabelldata
  /** När uppgraderingen eller återställningen lyckades (fas 8a). Saknas på äldre bilder och när den inte lyckades. */
  klar?: Tidpunkt
  /** Ungefärlig storlek i byte (fas 8a). Räknas fram för äldre bilder. */
  bytes?: number
}

/** Bilden utan data, för listan under Lagring. */
export type Ogonblicksbildinfo = Bildinfo & { bytes: number }

/** Ungefärlig storlek: datan som JSON i UTF-8. */
export function storlekIBytes(data: Tabelldata): number {
  return new TextEncoder().encode(JSON.stringify(data)).length
}

class OgonblicksbildDatabas extends Dexie {
  bilder!: Table<Ogonblicksbild, number>

  constructor(namn: string) {
    super(namn)
    this.version(1).stores({ bilder: '++id, tidpunkt' })
  }
}

export function ogonblicksbildDatabasnamn(huvudnamn: string): string {
  return `${huvudnamn}-ogonblicksbilder`
}

async function medDatabas<T>(huvudnamn: string, gor: (db: OgonblicksbildDatabas) => Promise<T>): Promise<T> {
  const db = new OgonblicksbildDatabas(ogonblicksbildDatabasnamn(huvudnamn))
  try {
    return await gor(db)
  } finally {
    db.close()
  }
}

/** Sparar en ögonblicksbild och behåller bara de senaste. Ger bildens id. */
export async function sparaOgonblicksbild(
  huvudnamn: string,
  bild: Omit<Ogonblicksbild, 'id' | 'tidpunkt' | 'klar' | 'bytes'>,
  nu: Date = new Date(),
): Promise<number> {
  return medDatabas(huvudnamn, async (db) =>
    db.transaction('rw', db.bilder, async () => {
      const id = await db.bilder.add({ ...bild, tidpunkt: tidpunkt(nu), bytes: storlekIBytes(bild.data) })
      const alla = await db.bilder.orderBy('id').primaryKeys()
      const overskott = alla.slice(0, Math.max(0, alla.length - BEHALL_ANTAL))
      await db.bilder.bulkDelete(overskott)
      return id
    }),
  )
}

/** Markerar att uppgraderingen eller återställningen efter bilden lyckades. */
export async function markeraOgonblicksbildKlar(huvudnamn: string, id: number, nu: Date = new Date()): Promise<void> {
  await medDatabas(huvudnamn, async (db) => {
    await db.bilder.update(id, { klar: tidpunkt(nu) })
  })
}

/** Bilderna utan data, nyast först. */
export async function listaOgonblicksbildinfo(huvudnamn: string): Promise<Ogonblicksbildinfo[]> {
  const info: Ogonblicksbildinfo[] = []
  await medDatabas(huvudnamn, async (db) => {
    await db.bilder.orderBy('id').reverse().each((b) => {
      if (b.id === undefined) return
      const rad: Ogonblicksbildinfo = { id: b.id, tidpunkt: b.tidpunkt, orsak: b.orsak, schemaversion: b.schemaversion, bytes: b.bytes ?? storlekIBytes(b.data) }
      if (b.klar) rad.klar = b.klar
      info.push(rad)
    })
  })
  return info
}

/**
 * Tar bort bilder enligt reglerna i ogonblicksbildRegler.ts. Körs när appen startar.
 * Skapar ingen databas för ögonblicksbilder om det inte finns någon. Ger antalet borttagna.
 */
export async function rensaOgonblicksbilder(huvudnamn: string, databasversion: number, nu: Date = new Date()): Promise<number> {
  if (!(await Dexie.exists(ogonblicksbildDatabasnamn(huvudnamn)))) return 0
  return medDatabas(huvudnamn, async (db) =>
    db.transaction('rw', db.bilder, async () => {
      const info: Bildinfo[] = []
      await db.bilder.each((b) => {
        if (b.id === undefined) return
        const rad: Bildinfo = { id: b.id, tidpunkt: b.tidpunkt, orsak: b.orsak, schemaversion: b.schemaversion }
        if (b.klar) rad.klar = b.klar
        info.push(rad)
      })
      const bort = attTaBort(info, databasversion, idag(nu))
      await db.bilder.bulkDelete(bort)
      return bort.length
    }),
  )
}

/** En ögonblicksbild med data, eller undefined om den inte finns (S1: spara som säkerhetskopia). */
export async function hamtaOgonblicksbild(huvudnamn: string, id: number): Promise<Ogonblicksbild | undefined> {
  if (!(await Dexie.exists(ogonblicksbildDatabasnamn(huvudnamn)))) return undefined
  return medDatabas(huvudnamn, (db) => db.bilder.get(id))
}

/** Alla sparade ögonblicksbilder, nyast först. */
export async function listaOgonblicksbilder(huvudnamn: string): Promise<Ogonblicksbild[]> {
  return medDatabas(huvudnamn, async (db) => (await db.bilder.orderBy('id').toArray()).reverse())
}
