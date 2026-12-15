/**
 * Huvuddatabasen (IndexedDB via Dexie).
 * Öppnas via oppnaDatabas(), som tar en ögonblicksbild innan en äldre databas uppgraderas.
 */
import { Dexie, type Table, type Transaction } from 'dexie'
import { MIGRERINGAR, type Migrering, type Tabelldata } from './migreringar'
import { markeraOgonblicksbildKlar, rensaOgonblicksbilder, sparaOgonblicksbild } from './ogonblicksbild'
import { SCHEMAVERSIONER, senasteVersion, type Schemaversion } from './schema'
import type * as T from './typer'

export const DATABASNAMN = 'halsoapp'

export class StadigDatabas extends Dexie {
  meta!: Table<T.Meta, string>
  profil!: Table<T.Profil, string>
  program!: Table<T.Program, string>
  dagslogg!: Table<T.Dagslogg, string>
  kroppsmatt!: Table<T.Kroppsmatt, string>
  recept!: Table<T.Recept, string>
  receptbild!: Table<T.Receptbild, string>
  receptminiatyr!: Table<T.Receptminiatyr, string>
  tillagning!: Table<T.Tillagning, string>
  portion!: Table<T.Portion, string>
  maltid!: Table<T.Maltid, string>
  standardmaltid!: Table<T.Standardmaltid, string>
  inkopsperiod!: Table<T.Inkopsperiod, string>
  inkopsstatus!: Table<T.Inkopsstatus, string>
  egenVara!: Table<T.EgenVara, string>
  aterkommandeVara!: Table<T.AterkommandeVara, string>
  basvara!: Table<T.Basvara, string>
  kategori!: Table<T.Kategori, string>
  varukategori!: Table<T.Varukategori, string>
  traningsprogram!: Table<T.Traningsprogram, string>
  pass!: Table<T.Pass, string>
  fysisktTest!: Table<T.FysisktTest, string>
  vana!: Table<T.Vana, string>
  vanregistrering!: Table<T.Vanregistrering, [string, string]>
  handelse!: Table<T.Handelse, string>
  extra!: Table<T.Extra, string>
  dagstagg!: Table<T.Dagstagg, string>
  forslag!: Table<T.Forslag, string>

  readonly schemaversion: number

  constructor(
    namn: string = DATABASNAMN,
    versioner: Schemaversion[] = SCHEMAVERSIONER,
    migreringar: Migrering[] = MIGRERINGAR,
  ) {
    super(namn)
    this.schemaversion = senasteVersion(versioner).version
    for (const v of versioner) {
      const version = this.version(v.version).stores(v.tabeller)
      const steg = migreringar.find((m) => m.till === v.version)
      const tabeller = Object.keys(v.tabeller)
      if (steg) version.upgrade((tx) => korMigrering(tx, steg, tabeller))
    }
  }
}

/**
 * Kör en ren migrering inne i Dexies uppgraderingstransaktion.
 *
 * Läser och skriver bara `tabeller` – de som finns i *den här* versionens schema. Transaktionen
 * (`tx.storeNames`) omfattar alla tabeller i den senaste versionen, också sådana som en senare
 * version skapar och som inte finns än när en databas hoppar över versioner (GRANSKNING.md, K1).
 * Bara tabeller som migreringen ändrat skrivs om; orörda tabeller är samma lista som förut.
 */
async function korMigrering(tx: Transaction, steg: Migrering, tabeller: readonly string[]): Promise<void> {
  const data: Tabelldata = {}
  for (const namn of tabeller) data[namn] = await tx.table(namn).toArray()
  const migrerad = steg.migrera(data)
  for (const namn of tabeller) {
    if (migrerad[namn] === data[namn]) continue
    const tabell = tx.table(namn)
    await tabell.clear()
    const poster = migrerad[namn]
    if (poster && poster.length > 0) await tabell.bulkAdd(poster)
  }
}

/** Läser hela databasens innehåll som vanliga objekt. */
export async function lasAllaTabeller(db: Dexie): Promise<Tabelldata> {
  const data: Tabelldata = {}
  await db.transaction('r', db.tables, async () => {
    for (const tabell of db.tables) data[tabell.name] = await tabell.toArray()
  })
  return data
}

/**
 * Öppnar databasen. Finns en äldre version sparas först en ögonblicksbild
 * av hela innehållet, och sedan körs migreringarna. Lyckas uppgraderingen markeras bilden
 * som klar, och bilder som blev klara för mer än 30 dagar sedan tas bort (den senaste sparas alltid).
 */
export async function oppnaDatabas(
  namn: string = DATABASNAMN,
  versioner: Schemaversion[] = SCHEMAVERSIONER,
  migreringar: Migrering[] = MIGRERINGAR,
  nu: Date = new Date(),
): Promise<StadigDatabas> {
  const mal = senasteVersion(versioner).version
  let bildId: number | null = null
  if (await Dexie.exists(namn)) {
    const befintlig = new Dexie(namn)
    try {
      await befintlig.open()
      if (befintlig.verno < mal) {
        bildId = await sparaOgonblicksbild(namn, {
          orsak: 'fore-migrering',
          schemaversion: befintlig.verno,
          data: await lasAllaTabeller(befintlig),
        })
      }
    } finally {
      befintlig.close()
    }
  }
  const db = new StadigDatabas(namn, versioner, migreringar)
  await db.open()
  // Uppgraderingen lyckades. Städningen får aldrig hindra appen från att starta.
  try {
    if (bildId !== null) await markeraOgonblicksbildKlar(namn, bildId, nu)
    await rensaOgonblicksbilder(namn, db.verno, nu)
  } catch (fel) {
    console.warn('Ögonblicksbilderna kunde inte städas', fel)
  }
  return db
}

let delad: Promise<StadigDatabas> | null = null

/** Appens gemensamma databas. Öppnas första gången den behövs. */
export function hamtaDatabas(): Promise<StadigDatabas> {
  delad ??= oppnaDatabas()
  return delad
}

export async function lasMeta<V>(db: StadigDatabas, nyckel: string): Promise<V | undefined> {
  return (await db.meta.get(nyckel))?.varde as V | undefined
}

export async function sattMeta(db: StadigDatabas, nyckel: string, varde: unknown): Promise<void> {
  await db.meta.put({ nyckel, varde })
}
