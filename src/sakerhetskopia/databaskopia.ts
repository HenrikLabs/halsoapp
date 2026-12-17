/** Export och återställning mot databasen. */
import { lasAllaTabeller, sattMeta, type StadigDatabas } from '../db/databas'
import type { Tabelldata } from '../db/migreringar'
import { hamtaOgonblicksbild, markeraOgonblicksbildKlar, sparaOgonblicksbild } from '../db/ogonblicksbild'
import { tidpunkt } from '../lib/datum'
import { BILDTABELLER, KONTROLLFEL, byggSakerhetskopia, medBehallnaBilder, tillText, tolkaSakerhetskopia, utanBilder, type Sakerhetskopia } from './format'
import { kontrolleraTabelldata, type Tabellnycklar } from './kontroll'

export const META_SENASTE_SAKERHETSKOPIA = 'senasteSakerhetskopia'

export async function skapaSakerhetskopia(db: StadigDatabas, nu: Date = new Date(), medBilder = true): Promise<Sakerhetskopia> {
  const kopia = byggSakerhetskopia(await lasAllaTabeller(db), db.verno, tidpunkt(nu))
  return medBilder ? kopia : utanBilder(kopia)
}

/** Anropas när användaren har delat eller laddat ner kopian. */
export async function markeraSakerhetskopiaSparad(db: StadigDatabas, nu: Date = new Date()): Promise<void> {
  await sattMeta(db, META_SENASTE_SAKERHETSKOPIA, tidpunkt(nu))
}

/** Databasens tabeller och deras primärnycklar, som Dexie har dem. */
function databasensNycklar(db: StadigDatabas): Tabellnycklar {
  return Object.fromEntries(db.tables.map((t) => [t.name, t.schema.primKey.keyPath ?? t.schema.primKey.name]))
}

/**
 * Ersätter hela databasens innehåll med en tolkad och migrerad säkerhetskopia.
 * Kontrollerar först innehållet mot databasens tabeller (S1) – vid fel skrivs ingenting, inte ens
 * en ögonblicksbild. Tar sedan en ögonblicksbild av nuvarande innehåll. Allt skrivs i en transaktion:
 * misslyckas något blir ingenting ändrat. En kopia utan bilder behåller appens bilder
 * för de recept som finns i kopian.
 */
export async function aterstallSakerhetskopia(db: StadigDatabas, kopia: Sakerhetskopia): Promise<void> {
  if (kopia.schemaversion !== db.verno) {
    throw new Error('Säkerhetskopian måste migreras till databasens version innan den återställs.')
  }
  const { fel } = kontrolleraTabelldata(kopia.data, databasensNycklar(db), { utanBilder: kopia.bilder === false })
  if (fel.length > 0) throw new Error(`${KONTROLLFEL} ${fel.map((f) => f.text).join(' ')}`)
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

export type Ogonblickskopia = { ok: true; text: string } | { ok: false; fel: string; detaljer: string[] }

/**
 * S1: en sparad ögonblicksbild som säkerhetskopia, för räddning. Bilden får sin egen databasversion,
 * och texten går igenom samma tolkning och kontroll som en återställning innan den lämnas ut.
 */
export async function kopiaFranOgonblicksbild(huvudnamn: string, id: number, nu: Date = new Date()): Promise<Ogonblickskopia> {
  const bild = await hamtaOgonblicksbild(huvudnamn, id)
  if (!bild) return { ok: false, fel: 'Ögonblicksbilden finns inte längre.', detaljer: [] }
  const text = tillText(byggSakerhetskopia(bild.data, bild.schemaversion, tidpunkt(nu)))
  const kontroll = tolkaSakerhetskopia(text)
  return kontroll.ok ? { ok: true, text } : { ok: false, fel: kontroll.fel, detaljer: kontroll.detaljer }
}
