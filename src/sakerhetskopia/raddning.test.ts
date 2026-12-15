import { Dexie } from 'dexie'
import { afterEach, describe, expect, it } from 'vitest'
import { lasAllaTabeller, oppnaDatabas } from '../db/databas'
import { MIGRERINGAR, migreraData, type Migrering } from '../db/migreringar'
import { listaOgonblicksbilder, ogonblicksbildDatabasnamn } from '../db/ogonblicksbild'
import { SCHEMAVERSIONER, senasteVersion } from '../db/schema'
import { fiktivDataForVersion } from '../test/fiktivaTabeller'
import { uniktNamn } from '../test/fiktivdata'
import { tillText, tolkaSakerhetskopia } from './format'
import { lasDatabasDirekt, raddningskopia, schemaversionFranIdb } from './raddning'

const NU = new Date(2027, 0, 12, 8, 0)
const oppna: Dexie[] = []
afterEach(() => {
  for (const db of oppna.splice(0)) db.close()
})

async function aldreDatabas(namn: string, version: number) {
  const data = fiktivDataForVersion(version)
  const db = await oppnaDatabas(namn, SCHEMAVERSIONER.slice(0, version), MIGRERINGAR.slice(0, version - 1))
  await db.transaction('rw', db.tables, async () => {
    for (const t of db.tables) if ((data[t.name] ?? []).length > 0) await t.bulkAdd(data[t.name] ?? [])
  })
  db.close()
  return data
}

describe('räddningskopian', () => {
  it('Dexies version × 10 blir schemaversionen', () => {
    expect(schemaversionFranIdb(50)).toBe(5)
    expect(schemaversionFranIdb(80)).toBe(8)
  })

  it('läser en databas från version 5 utan Dexie-schemat, och kopian kan återställas i den senaste versionen', async () => {
    const namn = uniktNamn('raddning')
    const fore = await aldreDatabas(namn, 5)

    const r = await raddningskopia(namn, NU)
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.kalla).toBe('databas')
    expect(r.kopia.schemaversion).toBe(5)
    expect(r.kopia.data.dagslogg).toEqual(fore.dagslogg)
    expect(r.kopia.data.receptbild).toEqual(fore.receptbild)
    expect(Object.keys(r.kopia.data).sort()).toEqual(Object.keys(fore).sort())

    const tolkad = tolkaSakerhetskopia(tillText(r.kopia))
    expect(tolkad.ok).toBe(true)
    if (!tolkad.ok) return
    expect(tolkad.kopia.schemaversion).toBe(senasteVersion().version)
    expect(tolkad.kopia.data.recept).toEqual(migreraData(fore, 5, senasteVersion().version).recept)
  })

  it('får ut datan när uppgraderingen misslyckas', async () => {
    const namn = uniktNamn('raddning')
    const fore = await aldreDatabas(namn, 7)
    const trasig: Migrering = {
      fran: 7,
      till: 8,
      beskrivning: 'Trasig testmigrering',
      migrera: () => {
        throw new Error('Testfel i migreringen')
      },
    }
    await expect(oppnaDatabas(namn, SCHEMAVERSIONER, [...MIGRERINGAR.slice(0, 6), trasig])).rejects.toThrow()

    const r = await raddningskopia(namn, NU)
    expect(r.ok && r.kalla).toBe('databas')
    if (!r.ok) return
    expect(r.kopia.schemaversion).toBe(7)
    expect(r.kopia.data.dagslogg).toEqual(fore.dagslogg)
    expect(r.kopia.data.forslag).toEqual(fore.forslag)
    expect(await listaOgonblicksbilder(namn)).toHaveLength(1)
  })

  it('använder den senaste ögonblicksbilden när databasen saknas', async () => {
    const namn = uniktNamn('raddning')
    await aldreDatabas(namn, 6)
    const db = await oppnaDatabas(namn) // tar en ögonblicksbild av version 6
    const efter = await lasAllaTabeller(db)
    db.close()
    await Dexie.delete(namn)

    const r = await raddningskopia(namn, NU)
    expect(r.ok && r.kalla).toBe('ogonblicksbild')
    if (!r.ok || r.kalla !== 'ogonblicksbild') return
    expect(r.kopia.schemaversion).toBe(6)
    expect(r.kopia.data.dagslogg).toEqual(efter.dagslogg)
    expect(r.tidpunkt).not.toBe('')
  })

  it('skapar ingen tom databas och säger till när det inte finns något', async () => {
    const namn = uniktNamn('raddning')
    expect(await lasDatabasDirekt(namn)).toBeNull()
    const r = await raddningskopia(namn, NU)
    expect(r).toEqual({ ok: false, fel: 'Det finns ingen data att spara i den här webbläsaren.' })
    expect(await Dexie.exists(namn)).toBe(false)
    expect(await Dexie.exists(ogonblicksbildDatabasnamn(namn))).toBe(false)
  })
})
