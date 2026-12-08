/**
 * Ögonblicksbilder: en kopia av hela databasen som sparas i en egen databas
 * före varje migrering och återställning. En egen databas överlever även om
 * uppgraderingen av huvuddatabasen skulle misslyckas.
 */
import { Dexie, type Table } from 'dexie'
import { tidpunkt } from '../lib/datum'
import type { Tabelldata } from './migreringar'
import type { Tidpunkt } from './typer'

export const BEHALL_ANTAL = 3

export interface Ogonblicksbild {
  id?: number
  tidpunkt: Tidpunkt
  orsak: 'fore-migrering' | 'fore-aterstallning'
  schemaversion: number
  data: Tabelldata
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

/** Sparar en ögonblicksbild och behåller bara de senaste. */
export async function sparaOgonblicksbild(
  huvudnamn: string,
  bild: Omit<Ogonblicksbild, 'id' | 'tidpunkt'>,
  nu: Date = new Date(),
): Promise<void> {
  await medDatabas(huvudnamn, async (db) => {
    await db.transaction('rw', db.bilder, async () => {
      await db.bilder.add({ ...bild, tidpunkt: tidpunkt(nu) })
      const alla = await db.bilder.orderBy('id').primaryKeys()
      const overskott = alla.slice(0, Math.max(0, alla.length - BEHALL_ANTAL))
      await db.bilder.bulkDelete(overskott)
    })
  })
}

/** Alla sparade ögonblicksbilder, nyast först. */
export async function listaOgonblicksbilder(huvudnamn: string): Promise<Ogonblicksbild[]> {
  return medDatabas(huvudnamn, async (db) => (await db.bilder.orderBy('id').toArray()).reverse())
}
