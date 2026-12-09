import { Dexie } from 'dexie'
import { afterEach, describe, expect, it } from 'vitest'
import { FIKTIVT_RECEPT, fiktivDagslogg, uniktNamn } from '../test/fiktivdata'
import { lasAllaTabeller, oppnaDatabas, type StadigDatabas } from './databas'
import { MIGRERINGAR, MIGRERING_1_TILL_2, type Migrering } from './migreringar'
import { BEHALL_ANTAL, listaOgonblicksbilder, sparaOgonblicksbild } from './ogonblicksbild'
import { SCHEMA_V1, SCHEMA_V2, SCHEMAVERSIONER, type Schemaversion } from './schema'

/** Låtsad version 2 som bara finns i testerna: ny tabell och nytt fält i dagsloggen. */
const TEST_V2: Schemaversion = {
  version: 2,
  tabeller: { ...SCHEMA_V1.tabeller, anteckning: 'id, datum' },
}
const TEST_MIGRERING: Migrering = {
  fran: 1,
  till: 2,
  beskrivning: 'Testmigrering',
  migrera: (data) => ({
    ...data,
    dagslogg: (data.dagslogg ?? []).map((p) => ({ ...(p as object), testfalt: 'migrerad' })),
    anteckning: [{ id: 'ny-1', datum: '2027-01-11' }],
  }),
}

const oppna: StadigDatabas[] = []
afterEach(() => {
  for (const db of oppna.splice(0)) db.close()
})

describe('databasen', () => {
  it('skapar version 1 med alla tabeller', async () => {
    const db = await oppnaDatabas(uniktNamn(), [SCHEMA_V1], [])
    oppna.push(db)
    expect(db.verno).toBe(1)
    expect(db.tables.map((t) => t.name).sort()).toEqual(Object.keys(SCHEMA_V1.tabeller).sort())
  })

  it('sparar och läser en dagslogg med okända värden som null', async () => {
    const db = await oppnaDatabas(uniktNamn(), [SCHEMA_V1], [])
    oppna.push(db)
    await db.dagslogg.put(fiktivDagslogg('2027-01-11', null, 6500))
    const post = await db.dagslogg.get('2027-01-11')
    expect(post?.vikt).toBeNull()
    expect(post?.steg).toBe(6500)
  })

  it('migrerar data från version 1 till 2 och tar en ögonblicksbild först', async () => {
    const namn = uniktNamn()
    const v1 = await oppnaDatabas(namn, [SCHEMA_V1], [])
    await v1.dagslogg.bulkPut([fiktivDagslogg('2027-01-11', 80, 6500), fiktivDagslogg('2027-01-12', null, null)])
    v1.close()

    const v2 = await oppnaDatabas(namn, [SCHEMA_V1, TEST_V2], [TEST_MIGRERING])
    oppna.push(v2)
    expect(v2.verno).toBe(2)

    const data = await lasAllaTabeller(v2)
    expect(data.dagslogg).toHaveLength(2)
    expect(data.dagslogg?.[0]).toMatchObject({ datum: '2027-01-11', vikt: 80, testfalt: 'migrerad' })
    expect(data.dagslogg?.[1]).toMatchObject({ vikt: null, steg: null })
    expect(data.anteckning).toEqual([{ id: 'ny-1', datum: '2027-01-11' }])

    const bilder = await listaOgonblicksbilder(namn)
    expect(bilder).toHaveLength(1)
    expect(bilder[0]?.orsak).toBe('fore-migrering')
    expect(bilder[0]?.schemaversion).toBe(1)
    expect(bilder[0]?.data.dagslogg).toEqual([
      fiktivDagslogg('2027-01-11', 80, 6500),
      fiktivDagslogg('2027-01-12', null, null),
    ])
  })

  it('tar ingen ögonblicksbild när versionen redan är aktuell', async () => {
    const namn = uniktNamn()
    ;(await oppnaDatabas(namn, [SCHEMA_V1], [])).close()
    const db = await oppnaDatabas(namn, [SCHEMA_V1], [])
    oppna.push(db)
    expect(await listaOgonblicksbilder(namn)).toEqual([])
  })

  it('behåller bara de senaste ögonblicksbilderna', async () => {
    const namn = uniktNamn()
    for (let i = 1; i <= BEHALL_ANTAL + 2; i++) {
      await sparaOgonblicksbild(namn, { orsak: 'fore-aterstallning', schemaversion: 1, data: { nummer: [i] } })
    }
    const bilder = await listaOgonblicksbilder(namn)
    expect(bilder).toHaveLength(BEHALL_ANTAL)
    expect(bilder.map((b) => b.data.nummer?.[0])).toEqual([5, 4, 3])
  })

  it('riktiga version 2: migrerar recept och dagsloggar från version 1 utan att något försvinner', async () => {
    const namn = uniktNamn()
    const v1 = await oppnaDatabas(namn, [SCHEMA_V1], [])
    await v1.recept.put(FIKTIVT_RECEPT)
    await v1.dagslogg.put(fiktivDagslogg('2027-01-11', 80, 6500))
    await v1.meta.put({ nyckel: 'onboardingKlar', varde: true })
    const fore = await lasAllaTabeller(v1)
    v1.close()

    const v2 = await oppnaDatabas(namn, SCHEMAVERSIONER, MIGRERINGAR)
    oppna.push(v2)
    expect(v2.verno).toBe(2)
    const efter = await lasAllaTabeller(v2)
    for (const tabell of Object.keys(SCHEMA_V1.tabeller)) expect(efter[tabell], tabell).toEqual(fore[tabell])
    expect(efter.receptbild).toEqual([])
    expect(efter.receptminiatyr).toEqual([])
    expect(Object.keys(efter).sort()).toEqual(Object.keys(SCHEMA_V2.tabeller).sort())

    const bilder = await listaOgonblicksbilder(namn)
    expect(bilder[0]?.schemaversion).toBe(1)
    expect(bilder[0]?.data.recept).toEqual([FIKTIVT_RECEPT])
  })

  it('migreringen 1 → 2 är en ren funktion som lägger till tomma bildtabeller', () => {
    const data = { recept: [FIKTIVT_RECEPT] }
    expect(MIGRERING_1_TILL_2.migrera(data)).toEqual({ recept: [FIKTIVT_RECEPT], receptbild: [], receptminiatyr: [] })
    expect(data).toEqual({ recept: [FIKTIVT_RECEPT] })
  })

  it('en ny databas finns inte förrän den öppnats', async () => {
    expect(await Dexie.exists(uniktNamn())).toBe(false)
  })
})
