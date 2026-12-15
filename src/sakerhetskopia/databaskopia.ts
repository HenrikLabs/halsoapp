/** Export och återställning mot databasen. */
import { lasAllaTabeller, sattMeta, type StadigDatabas } from '../db/databas'
import type { Tabelldata } from '../db/migreringar'
import { markeraOgonblicksbildKlar, sparaOgonblicksbild } from '../db/ogonblicksbild'
import { tidpunkt } from '../lib/datum'
import { BILDTABELLER, byggSakerhetskopia, medBehallnaBilder, utanBilder, type Sakerhetskopia } from './format'

export const META_SENASTE_SAKERHETSKOPIA = 'senasteSakerhetskopia'

export async function skapaSakerhetskopia(db: StadigDatabas, nu: Date = new Date(), medBilder = true): Promise<Sakerhetskopia> {
  const kopia = byggSakerhetskopia(await lasAllaTabeller(db), db.verno, tidpunkt(nu))
  return medBilder ? kopia : utanBilder(kopia)
}

/** Anropas när användaren har delat eller laddat ner kopian. */
export async function markeraSakerhetskopiaSparad(db: StadigDatabas, nu: Date = new Date()): Promise<void> {
  await sattMeta(db, META_SENASTE_SAKERHETSKOPIA, tidpunkt(nu))
}

/**
 * Ersätter hela databasens innehåll med en tolkad och migrerad säkerhetskopia.
 * Tar först en ögonblicksbild av nuvarande innehåll. Allt skrivs i en transaktion:
 * misslyckas något blir ingenting ändrat. En kopia utan bilder behåller appens bilder
 * för de recept som finns i kopian.
 */
export async function aterstallSakerhetskopia(db: StadigDatabas, kopia: Sakerhetskopia): Promise<void> {
  if (kopia.schemaversion !== db.verno) {
    throw new Error('Säkerhetskopian måste migreras till databasens version innan den återställs.')
  }
  const bildId = await sparaOgonblicksbild(db.name, {
    orsak: 'fore-aterstallning',
    schemaversion: db.verno,
    data: await lasAllaTabeller(db),
  })
  await ersattAllt(db, kopia)
  await markeraOgonblicksbildKlar(db.name, bildId)
}

async function ersattAllt(db: StadigDatabas, kopia: Sakerhetskopia): Promise<void> {
  await db.transaction('rw', db.tables, async () => {
    const befintliga: Tabelldata = {}
    if (kopia.bilder === false) {
      for (const t of BILDTABELLER) befintliga[t] = await db.table(t).toArray()
    }
    const data = medBehallnaBilder(kopia, befintliga)
    for (const tabell of db.tables) {
      await tabell.clear()
      const poster = data[tabell.name]
      if (poster && poster.length > 0) await tabell.bulkAdd(poster)
    }
  })
}
