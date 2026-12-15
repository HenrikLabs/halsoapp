/**
 * K1: en databas från varje äldre schemaversion öppnas direkt med det senaste schemat.
 * Testet går igenom alla versioner i SCHEMAVERSIONER, så en ny version testas automatiskt.
 * Får versionen en ny tabell måste den få påhittade poster i src/test/fiktivaTabeller.ts.
 */
import { Dexie } from 'dexie'
import { afterEach, describe, expect, it } from 'vitest'
import { FIKTIVA_TABELLER, fiktivDataForVersion } from '../test/fiktivaTabeller'
import { uniktNamn } from '../test/fiktivdata'
import { lasAllaTabeller, oppnaDatabas, type StadigDatabas } from './databas'
import { MIGRERINGAR, migreraData, type Tabelldata } from './migreringar'
import { listaOgonblicksbilder } from './ogonblicksbild'
import { SCHEMAVERSIONER, senasteVersion } from './schema'

const SENASTE = senasteVersion().version
const AldreVersioner = SCHEMAVERSIONER.filter((v) => v.version < SENASTE)

const oppna: Dexie[] = []
afterEach(() => {
  for (const db of oppna.splice(0)) db.close()
})

/** Skapar en databas med exakt den äldre versionens schema och data, och stänger den. */
async function skapaAldreDatabas(namn: string, version: number, data: Tabelldata): Promise<void> {
  const db = await oppnaDatabas(namn, SCHEMAVERSIONER.slice(0, version), MIGRERINGAR.slice(0, version - 1))
  expect(db.verno).toBe(version)
  await db.transaction('rw', db.tables, async () => {
    for (const tabell of db.tables) {
      const poster = data[tabell.name] ?? []
      if (poster.length > 0) await tabell.bulkAdd(poster)
    }
  })
  db.close()
}

describe('uppgradering från varje äldre version direkt till den senaste', () => {
  it('alla tabeller i det senaste schemat har påhittade poster', () => {
    for (const tabell of Object.keys(senasteVersion().tabeller)) {
      expect(FIKTIVA_TABELLER[tabell]?.poster.length ?? 0, `${tabell} saknar poster i fiktivaTabeller.ts`).toBeGreaterThan(0)
    }
  })

  it('testdatan har exakt varje versions tabeller', () => {
    for (const v of SCHEMAVERSIONER) {
      expect(Object.keys(fiktivDataForVersion(v.version)).sort(), `version ${v.version}`).toEqual(Object.keys(v.tabeller).sort())
    }
  })

  it('det finns äldre versioner att testa', () => {
    expect(AldreVersioner.map((v) => v.version)).toEqual(Array.from({ length: SENASTE - 1 }, (_, i) => i + 1))
  })

  for (const { version } of AldreVersioner) {
    it(`version ${version} → ${SENASTE}`, async () => {
      const namn = uniktNamn(`uppgradering-v${version}`)
      const fore = fiktivDataForVersion(version)
      await skapaAldreDatabas(namn, version, fore)

      const db: StadigDatabas = await oppnaDatabas(namn)
      oppna.push(db)
      expect(db.verno).toBe(SENASTE)

      const efter = await lasAllaTabeller(db)
      expect(Object.keys(efter).sort()).toEqual(Object.keys(senasteVersion().tabeller).sort())
      const forvantat = migreraData(fore, version, SENASTE)
      for (const tabell of Object.keys(senasteVersion().tabeller)) {
        const sortera = (p: unknown[]) => [...p].sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)))
        expect(sortera(efter[tabell] ?? []), tabell).toEqual(sortera(forvantat[tabell] ?? []))
      }

      // Några värden kontrolleras direkt, så att testet inte bara jämför migreringen med sig själv.
      expect(efter.dagslogg).toHaveLength(2)
      expect(await db.dagslogg.get('2027-01-11')).toMatchObject({ vikt: 99.9, steg: 1234, kommentar: 'Testkommentar' })
      expect(await db.dagslogg.get('2027-01-12')).toMatchObject({ vikt: null, steg: null })
      expect(await db.recept.get('recept-test-a')).toMatchObject({ namn: 'Testrätt A', betyg: 4, favorit: true, naringsstatus: 'uppskattat' })
      expect(await db.maltid.get('maltid-test-1')).toMatchObject({ portionsstorlek: 1 })
      expect(await db.maltid.where('innehall.portionId').equals('portion-test-1').count()).toBe(1)
      expect(await db.program.get('prog-test-huvud')).toMatchObject({ sort: 'huvud' })
      expect(await db.receptbild.count()).toBe(version >= 2 ? 1 : 0)
      expect(await db.forslag.count()).toBe(version >= 7 ? 1 : 0)
      expect(await db.extra.count()).toBe(version >= 6 ? 1 : 0)
      if (version < 8) {
        expect(await db.recept.get('recept-test-a')).toMatchObject({ kalla: 'Testkälla', naringskalla: 'Livsmedelsverket' })
      }

      const bilder = await listaOgonblicksbilder(namn)
      expect(bilder).toHaveLength(1)
      expect(bilder[0]?.orsak).toBe('fore-migrering')
      expect(bilder[0]?.schemaversion).toBe(version)
      expect(bilder[0]?.data.dagslogg).toHaveLength(2)
    })
  }
})
