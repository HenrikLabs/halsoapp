import { Dexie } from 'dexie'
import { afterEach, describe, expect, it } from 'vitest'
import { FIKTIVT_RECEPT, fiktivDagslogg, uniktNamn } from '../test/fiktivdata'
import { lasAllaTabeller, oppnaDatabas, type StadigDatabas } from './databas'
import { MIGRERINGAR, MIGRERING_1_TILL_2, MIGRERING_2_TILL_3, MIGRERING_3_TILL_4, MIGRERING_4_TILL_5, MIGRERING_5_TILL_6, MIGRERING_6_TILL_7, MIGRERING_7_TILL_8, type Migrering } from './migreringar'
import { BEHALL_ANTAL, listaOgonblicksbilder, listaOgonblicksbildinfo, rensaOgonblicksbilder, sparaOgonblicksbild } from './ogonblicksbild'
import { SCHEMA_V1, SCHEMA_V2, SCHEMA_V3, SCHEMA_V4, SCHEMA_V5, SCHEMA_V6, SCHEMA_V7, SCHEMA_V8, SCHEMAVERSIONER, type Schemaversion } from './schema'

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

  it('S15: en lyckad uppgradering markerar bilden klar, och den tas bort efter 30 dagar om en nyare finns', async () => {
    const namn = uniktNamn()
    const v1 = await oppnaDatabas(namn, [SCHEMA_V1], [])
    await v1.dagslogg.put(fiktivDagslogg('2027-01-11', 80, 6500))
    v1.close()
    const v2 = await oppnaDatabas(namn, [SCHEMA_V1, TEST_V2], [TEST_MIGRERING], new Date('2027-01-12T08:00:00'))
    v2.close()

    const [forsta] = await listaOgonblicksbildinfo(namn)
    expect(forsta).toMatchObject({ orsak: 'fore-migrering', schemaversion: 1, klar: expect.stringMatching(/^2027-01-12T08:00/) })
    expect(forsta?.bytes).toBeGreaterThan(0)

    // Den senaste sparas alltid, även långt senare.
    ;(await oppnaDatabas(namn, [SCHEMA_V1, TEST_V2], [TEST_MIGRERING], new Date('2027-06-01T08:00:00'))).close()
    expect(await listaOgonblicksbildinfo(namn)).toHaveLength(1)

    // En nyare bild finns: den gamla tas bort på dag 30, inte före.
    await sparaOgonblicksbild(namn, { orsak: 'fore-aterstallning', schemaversion: 2, data: {} }, new Date('2027-02-01T08:00:00'))
    expect(await rensaOgonblicksbilder(namn, 2, new Date('2027-02-10T08:00:00'))).toBe(0)
    expect(await rensaOgonblicksbilder(namn, 2, new Date('2027-02-11T08:00:00'))).toBe(1)
    expect((await listaOgonblicksbildinfo(namn)).map((b) => b.orsak)).toEqual(['fore-aterstallning'])
  })

  it('S15: en uppgradering som misslyckas lämnar bilden kvar utan klar, och den tas inte bort', async () => {
    const namn = uniktNamn()
    const v1 = await oppnaDatabas(namn, [SCHEMA_V1], [])
    await v1.dagslogg.put(fiktivDagslogg('2027-01-11', 80, 6500))
    v1.close()
    const trasig: Migrering = { ...TEST_MIGRERING, migrera: () => { throw new Error('Testfel') } }
    await expect(oppnaDatabas(namn, [SCHEMA_V1, TEST_V2], [trasig])).rejects.toThrow()
    await sparaOgonblicksbild(namn, { orsak: 'fore-aterstallning', schemaversion: 1, data: {} })

    expect(await rensaOgonblicksbilder(namn, 1, new Date('2030-01-01T08:00:00'))).toBe(0)
    const info = await listaOgonblicksbildinfo(namn)
    expect(info).toHaveLength(2)
    expect(info[1]).toMatchObject({ orsak: 'fore-migrering', schemaversion: 1 })
    expect(info[1]?.klar).toBeUndefined()
  })

  it('S15: städningen skapar ingen databas för ögonblicksbilder', async () => {
    const namn = uniktNamn()
    expect(await rensaOgonblicksbilder(namn, 8)).toBe(0)
    expect(await Dexie.exists(`${namn}-ogonblicksbilder`)).toBe(false)
  })

  it('riktiga version 2: migrerar recept och dagsloggar från version 1 utan att något försvinner', async () => {
    const namn = uniktNamn()
    const v1 = await oppnaDatabas(namn, [SCHEMA_V1], [])
    await v1.recept.put(FIKTIVT_RECEPT)
    await v1.dagslogg.put(fiktivDagslogg('2027-01-11', 80, 6500))
    await v1.meta.put({ nyckel: 'onboardingKlar', varde: true })
    const fore = await lasAllaTabeller(v1)
    v1.close()

    const v2 = await oppnaDatabas(namn, [SCHEMA_V1, SCHEMA_V2], [MIGRERING_1_TILL_2])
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

  it('riktiga version 3: migrerar portioner och måltider från version 2 utan att något försvinner', async () => {
    const namn = uniktNamn()
    const v2 = await oppnaDatabas(namn, [SCHEMA_V1, SCHEMA_V2], [MIGRERING_1_TILL_2])
    const nu = '2027-01-10T18:00:00+01:00'
    await v2.recept.put(FIKTIVT_RECEPT)
    await v2.dagslogg.put(fiktivDagslogg('2027-01-11', 80, 6500))
    await v2.tillagning.put({
      id: 't1', receptId: FIKTIVT_RECEPT.id, receptNamn: FIKTIVT_RECEPT.namn, naringPerPortion: FIKTIVT_RECEPT.naringPerPortion,
      datum: '2027-01-10', portioner: 2, status: 'lagad', lagadDatum: '2027-01-10', betyg: null, betygAnteckning: null, skapad: nu, andrad: nu,
    })
    const gammalPortion = { id: 'p1', tillagningId: 't1', plats: 'frys', status: 'tillganglig', frystDatum: '2027-01-10', skapad: nu, andrad: nu }
    const gammalMaltid = { id: 'm1', datum: '2027-01-11', typ: 'middag', innehall: { sort: 'portion', portionId: 'p1' }, status: 'planerad', skapad: nu, andrad: nu }
    await v2.portion.put(gammalPortion as never)
    await v2.maltid.put(gammalMaltid as never)
    const fore = await lasAllaTabeller(v2)
    v2.close()

    const v3 = await oppnaDatabas(namn, [SCHEMA_V1, SCHEMA_V2, SCHEMA_V3], [MIGRERING_1_TILL_2, MIGRERING_2_TILL_3])
    oppna.push(v3)
    expect(v3.verno).toBe(3)
    const efter = await lasAllaTabeller(v3)
    for (const tabell of Object.keys(SCHEMA_V2.tabeller).filter((t) => t !== 'portion' && t !== 'maltid')) {
      expect(efter[tabell], tabell).toEqual(fore[tabell])
    }
    expect(efter.portion).toEqual([{ ...gammalPortion, tinadDatum: null }])
    expect(efter.maltid).toEqual([{ ...gammalMaltid, planerat: null }])
    expect(Object.keys(efter).sort()).toEqual(Object.keys(SCHEMA_V3.tabeller).sort())
    expect(await v3.maltid.where('innehall.portionId').equals('p1').count()).toBe(1)

    const bilder = await listaOgonblicksbilder(namn)
    expect(bilder[0]?.schemaversion).toBe(2)
    expect(bilder[0]?.data.portion).toEqual([gammalPortion])
  })

  it('migreringen 2 → 3 är en ren funktion som inte skriver över befintliga värden', () => {
    const data = { portion: [{ id: 'p', tinadDatum: '2027-01-02' }, { id: 'q' }], maltid: [{ id: 'm' }] }
    expect(MIGRERING_2_TILL_3.migrera(data)).toEqual({
      portion: [{ id: 'p', tinadDatum: '2027-01-02' }, { id: 'q', tinadDatum: null }],
      maltid: [{ id: 'm', planerat: null }],
    })
    expect(MIGRERING_2_TILL_3.migrera({})).toEqual({ portion: [], maltid: [] })
  })

  it('riktiga version 4: migrerar programmens mål från version 3 utan att något försvinner', async () => {
    const namn = uniktNamn()
    const v3 = await oppnaDatabas(namn, [SCHEMA_V1, SCHEMA_V2, SCHEMA_V3], [MIGRERING_1_TILL_2, MIGRERING_2_TILL_3])
    const nu = '2027-01-10T18:00:00+01:00'
    const gammaltProgram = {
      id: 'prog-1', sort: 'huvud', namn: 'Testprogram', beskrivning: null, startdatum: '2027-01-04', slutdatum: null,
      mal: [{ id: 'mal-a', typ: 'kcal', varde: 1900, enhet: 'kcal', text: 'Testmål' }], vanaId: null, arkiverad: false,
      skapad: nu, andrad: nu,
    }
    const programUtanMal = { ...gammaltProgram, id: 'prog-2', mal: [] }
    await v3.program.bulkPut([gammaltProgram, programUtanMal] as never)
    await v3.dagslogg.put(fiktivDagslogg('2027-01-11', 80, 6500))
    await v3.recept.put(FIKTIVT_RECEPT)
    const fore = await lasAllaTabeller(v3)
    v3.close()

    const v4 = await oppnaDatabas(namn, SCHEMAVERSIONER.slice(0, 4), MIGRERINGAR.slice(0, 3))
    oppna.push(v4)
    expect(v4.verno).toBe(4)
    const efter = await lasAllaTabeller(v4)
    for (const tabell of Object.keys(SCHEMA_V3.tabeller).filter((t) => t !== 'program')) {
      expect(efter[tabell], tabell).toEqual(fore[tabell])
    }
    expect(await v4.program.get('prog-1')).toEqual({
      ...gammaltProgram,
      mal: [{ ...gammaltProgram.mal[0], min: null, max: null, fran: null }],
    })
    expect(await v4.program.get('prog-2')).toEqual(programUtanMal)
    expect(Object.keys(efter).sort()).toEqual(Object.keys(SCHEMA_V4.tabeller).sort())

    const bilder = await listaOgonblicksbilder(namn)
    expect(bilder[0]?.schemaversion).toBe(3)
    expect(bilder[0]?.data.program).toHaveLength(2)
  })

  it('migreringen 3 → 4 är en ren funktion som inte skriver över befintliga värden', () => {
    const data = { program: [{ id: 'p', mal: [{ id: 'a', min: 1800, max: 2000, fran: '2027-01-04' }, { id: 'b' }] }, { id: 'q' }] }
    expect(MIGRERING_3_TILL_4.migrera(data)).toEqual({
      program: [
        { id: 'p', mal: [{ id: 'a', min: 1800, max: 2000, fran: '2027-01-04' }, { id: 'b', min: null, max: null, fran: null }] },
        { id: 'q', mal: [] },
      ],
    })
    expect(MIGRERING_3_TILL_4.migrera({})).toEqual({ program: [] })
  })

  it('riktiga version 5: migrerar pass och tester från version 4 utan att något försvinner', async () => {
    const namn = uniktNamn()
    const v4 = await oppnaDatabas(namn, SCHEMAVERSIONER.slice(0, 4), MIGRERINGAR.slice(0, 3))
    const nu = '2027-01-10T18:00:00+01:00'
    const egetPass = {
      id: 'pass-1', datum: '2027-01-11', typ: 'promenad', namn: 'Testpromenad', status: 'genomford',
      varaktighetMin: 30, distansKm: 2.5, anstrangning: 2, ovningar: [], passmallId: null, anteckning: null,
      skapad: nu, andrad: nu,
    }
    const programpass = { ...egetPass, id: 'pass-2', status: 'planerad', passmallId: 'mall-1' }
    const test = { id: 'test-1', datum: '2027-01-11', namn: 'Testövning', varde: 12, enhet: 'st', skapad: nu, andrad: nu }
    await v4.pass.bulkPut([egetPass, programpass] as never)
    await v4.fysisktTest.put(test as never)
    await v4.dagslogg.put(fiktivDagslogg('2027-01-11', 80, 6500))
    const fore = await lasAllaTabeller(v4)
    v4.close()

    const v5 = await oppnaDatabas(namn, SCHEMAVERSIONER.slice(0, 5), MIGRERINGAR.slice(0, 4))
    oppna.push(v5)
    expect(v5.verno).toBe(5)
    const efter = await lasAllaTabeller(v5)
    for (const tabell of Object.keys(SCHEMA_V4.tabeller).filter((t) => t !== 'pass' && t !== 'fysisktTest')) {
      expect(efter[tabell], tabell).toEqual(fore[tabell])
    }
    expect(await v5.pass.get('pass-1')).toEqual({ ...egetPass, simning: null, kalla: 'eget' })
    expect(await v5.pass.get('pass-2')).toEqual({ ...programpass, simning: null, kalla: 'program' })
    expect(await v5.fysisktTest.get('test-1')).toEqual({ ...test, typ: 'annat' })
    expect(await v5.pass.where('typ').equals('promenad').count()).toBe(2)
    expect(Object.keys(efter).sort()).toEqual(Object.keys(SCHEMA_V5.tabeller).sort())

    const bilder = await listaOgonblicksbilder(namn)
    expect(bilder[0]?.schemaversion).toBe(4)
    expect(bilder[0]?.data.pass).toHaveLength(2)
  })

  it('migreringen 4 → 5 är en ren funktion som inte skriver över befintliga värden', () => {
    const data = {
      pass: [{ id: 'a', simning: { langder: 20, bassangM: 25 }, kalla: 'import' }, { id: 'b', passmallId: 'm' }],
      fysisktTest: [{ id: 't', typ: 'planka' }],
    }
    expect(MIGRERING_4_TILL_5.migrera(data)).toEqual({
      pass: [
        { id: 'a', simning: { langder: 20, bassangM: 25 }, kalla: 'import' },
        { id: 'b', passmallId: 'm', simning: null, kalla: 'program' },
      ],
      fysisktTest: [{ id: 't', typ: 'planka' }],
    })
    expect(MIGRERING_4_TILL_5.migrera({})).toEqual({ pass: [], fysisktTest: [] })
  })

  it('riktiga version 6: migrerar måltider, tillagningar och vanor från version 5 utan att något försvinner', async () => {
    const namn = uniktNamn()
    const v5 = await oppnaDatabas(namn, SCHEMAVERSIONER.slice(0, 5), MIGRERINGAR.slice(0, 4))
    const nu = '2027-01-10T18:00:00+01:00'
    const tillagning = {
      id: 't1', receptId: FIKTIVT_RECEPT.id, receptNamn: FIKTIVT_RECEPT.namn, naringPerPortion: FIKTIVT_RECEPT.naringPerPortion,
      datum: '2027-01-10', portioner: 2, status: 'lagad', lagadDatum: '2027-01-10', skapad: nu, andrad: nu,
    }
    const egen = { id: 'm1', datum: '2027-01-11', typ: 'frukost', innehall: { sort: 'standard', standardmaltidId: 's1' }, status: 'genomford', planerat: null, skapad: nu, andrad: nu }
    const avsteg = {
      id: 'm2', datum: '2027-01-11', typ: 'lunch', innehall: { sort: 'okant' }, status: 'genomford',
      planerat: { sort: 'standard', standardmaltidId: 's1' }, skapad: nu, andrad: nu,
    }
    const vana = { id: 'v1', namn: 'Testvana', fraga: 'Testfråga?', aktivFran: '2027-01-01', aktivTill: null, ordning: 0, arkiverad: false, skapad: nu, andrad: nu }
    await v5.tillagning.put(tillagning as never)
    await v5.maltid.bulkPut([egen, avsteg] as never)
    await v5.vana.put(vana as never)
    await v5.dagslogg.put(fiktivDagslogg('2027-01-11', 80, 6500))
    const fore = await lasAllaTabeller(v5)
    v5.close()

    const v6 = await oppnaDatabas(namn, SCHEMAVERSIONER.slice(0, 6), MIGRERINGAR.slice(0, 5))
    oppna.push(v6)
    expect(v6.verno).toBe(6)
    const efter = await lasAllaTabeller(v6)
    for (const tabell of Object.keys(SCHEMA_V5.tabeller).filter((t) => !['maltid', 'tillagning', 'vana'].includes(t))) {
      expect(efter[tabell], tabell).toEqual(fore[tabell])
    }
    expect(await v6.tillagning.get('t1')).toEqual({ ...tillagning, betyg: null, betygAnteckning: null })
    expect(await v6.maltid.get('m1')).toEqual({ ...egen, portionsstorlek: 1, innehall: { sort: 'standard', standardmaltidId: 's1', naring: null } })
    expect(await v6.maltid.get('m2')).toEqual({ ...avsteg, portionsstorlek: 1, planerat: { sort: 'standard', standardmaltidId: 's1', naring: null } })
    expect(await v6.vana.get('v1')).toEqual({ ...vana, koppling: null })
    expect(efter.extra).toEqual([])
    expect(efter.dagstagg).toEqual([])
    expect(Object.keys(efter).sort()).toEqual(Object.keys(SCHEMA_V6.tabeller).sort())

    const bilder = await listaOgonblicksbilder(namn)
    expect(bilder[0]?.schemaversion).toBe(5)
  })

  it('migreringen 5 → 6 är en ren funktion som inte skriver över befintliga värden', () => {
    const lasta = { kcal: 300, protein: 20, kolhydrater: null, fett: null, fiber: null }
    const data = {
      maltid: [
        { id: 'a', portionsstorlek: 1.25, innehall: { sort: 'standard', standardmaltidId: 's', naring: lasta }, planerat: null },
        { id: 'b', innehall: { sort: 'portion', portionId: 'p' }, planerat: null },
      ],
      tillagning: [{ id: 't', betyg: 4, betygAnteckning: 'Testanteckning' }],
      vana: [{ id: 'v', koppling: 'alkoholfri' }],
      extra: [{ id: 'e' }],
    }
    expect(MIGRERING_5_TILL_6.migrera(data)).toEqual({
      maltid: [
        { id: 'a', portionsstorlek: 1.25, innehall: { sort: 'standard', standardmaltidId: 's', naring: lasta }, planerat: null },
        { id: 'b', portionsstorlek: 1, innehall: { sort: 'portion', portionId: 'p' }, planerat: null },
      ],
      tillagning: [{ id: 't', betyg: 4, betygAnteckning: 'Testanteckning' }],
      vana: [{ id: 'v', koppling: 'alkoholfri' }],
      extra: [{ id: 'e' }],
      dagstagg: [],
    })
    expect(MIGRERING_5_TILL_6.migrera({})).toEqual({ extra: [], dagstagg: [], maltid: [], tillagning: [], vana: [] })
  })

  it('riktiga version 7: migrerar profil och program från version 6 utan att något försvinner', async () => {
    const namn = uniktNamn()
    const v6 = await oppnaDatabas(namn, SCHEMAVERSIONER.slice(0, 6), MIGRERINGAR.slice(0, 5))
    const nu = '2027-01-10T18:00:00+01:00'
    const profil = { id: 'profil', langdCm: 180, fodelsear: 1990, matsal: { latt: { kcal: 500, protein: 30 }, normal: { kcal: 700, protein: 40 }, stor: { kcal: 900, protein: 50 } }, sondagsdag: 7, kylHallbarhetDagar: 3, skapad: nu, andrad: nu }
    const huvud = { id: 'p1', sort: 'huvud', namn: 'Testprogram', beskrivning: null, startdatum: '2027-01-11', slutdatum: null, mal: [], vanaId: null, arkiverad: false, skapad: nu, andrad: nu }
    const utmaning = { ...huvud, id: 'p2', sort: 'utmaning', namn: 'Testutmaning' }
    await v6.profil.put(profil as never)
    await v6.program.bulkPut([huvud, utmaning] as never)
    await v6.dagslogg.put(fiktivDagslogg('2027-01-11', 80, 6500))
    const fore = await lasAllaTabeller(v6)
    v6.close()

    const v7 = await oppnaDatabas(namn, SCHEMAVERSIONER.slice(0, 7), MIGRERINGAR.slice(0, 6))
    oppna.push(v7)
    expect(v7.verno).toBe(7)
    const efter = await lasAllaTabeller(v7)
    for (const tabell of Object.keys(SCHEMA_V6.tabeller).filter((t) => !['profil', 'program'].includes(t))) {
      expect(efter[tabell], tabell).toEqual(fore[tabell])
    }
    expect(await v7.profil.get('profil')).toEqual({ ...profil, kon: null })
    expect(await v7.program.get('p1')).toEqual({ ...huvud, typ: 'viktnedgang', stabiliseringsbandKg: null })
    expect(await v7.program.get('p2')).toEqual({ ...utmaning, typ: null, stabiliseringsbandKg: null })
    expect(efter.forslag).toEqual([])
    expect(Object.keys(efter).sort()).toEqual(Object.keys(SCHEMA_V7.tabeller).sort())

    const bilder = await listaOgonblicksbilder(namn)
    expect(bilder[0]?.schemaversion).toBe(6)
  })

  it('migreringen 6 → 7 är en ren funktion som inte skriver över befintliga värden', () => {
    const data = {
      profil: [{ id: 'profil', kon: 'kvinna' }],
      program: [{ id: 'a', sort: 'huvud', typ: 'stabilisering', stabiliseringsbandKg: 2 }, { id: 'b', sort: 'huvud' }],
      forslag: [{ id: 'f' }],
    }
    expect(MIGRERING_6_TILL_7.migrera(data)).toEqual({
      profil: [{ id: 'profil', kon: 'kvinna' }],
      program: [
        { id: 'a', sort: 'huvud', typ: 'stabilisering', stabiliseringsbandKg: 2 },
        { id: 'b', sort: 'huvud', typ: 'viktnedgang', stabiliseringsbandKg: null },
      ],
      forslag: [{ id: 'f' }],
    })
    expect(MIGRERING_6_TILL_7.migrera({})).toEqual({ forslag: [], profil: [], program: [] })
  })

  it('en ny databas finns inte förrän den öppnats', async () => {
    expect(await Dexie.exists(uniktNamn())).toBe(false)
  })

  it('riktiga version 8: delar receptens källa och lägger till de nya fälten utan att något annat ändras', async () => {
    const namn = uniktNamn()
    const v7 = await oppnaDatabas(namn, SCHEMAVERSIONER.slice(0, 7), MIGRERINGAR.slice(0, 6))
    const nu = '2027-01-10T18:00:00+01:00'
    const nyaFalt = ['upphovsperson', 'receptUrl', 'naringskalla', 'anpassning', 'kategori', 'bildfil', 'bildkalla', 'naringsstatus']
    const gammalt = Object.fromEntries(Object.entries(FIKTIVT_RECEPT).filter(([f]) => !nyaFalt.includes(f)))
    const recept = [
      { ...gammalt, id: 'r1', kalla: 'AI-coach, näring från Livsmedelsverket' },
      { ...gammalt, id: 'r2', namn: 'Testsoppa', kalla: 'AI-coach' },
      { ...gammalt, id: 'r3', namn: 'Testpaj', kalla: 'Matvaretabellen' },
      { ...gammalt, id: 'r4', namn: 'Testsallad', kalla: null },
    ]
    await v7.recept.bulkPut(recept as never)
    await v7.dagslogg.put(fiktivDagslogg('2027-01-11', 80, 6500))
    await v7.tillagning.put({ id: 't1', receptId: 'r1', receptNamn: 'Testgratäng', naringPerPortion: FIKTIVT_RECEPT.naringPerPortion, datum: '2027-01-10', portioner: 4, status: 'lagad', lagadDatum: '2027-01-10', betyg: null, betygAnteckning: null, skapad: nu, andrad: nu })
    const fore = await lasAllaTabeller(v7)
    v7.close()

    const v8 = await oppnaDatabas(namn, SCHEMAVERSIONER, MIGRERINGAR)
    oppna.push(v8)
    expect(v8.verno).toBe(8)
    const efter = await lasAllaTabeller(v8)
    for (const tabell of Object.keys(SCHEMA_V7.tabeller).filter((t) => t !== 'recept')) {
      expect(efter[tabell], tabell).toEqual(fore[tabell])
    }
    const nya = { upphovsperson: null, receptUrl: null, anpassning: null, kategori: null, bildfil: null, bildkalla: null, naringsstatus: 'uppskattat' }
    expect(await v8.recept.get('r1')).toEqual({ ...recept[0], ...nya, kalla: 'AI-coach', naringskalla: 'Livsmedelsverket' })
    expect(await v8.recept.get('r2')).toEqual({ ...recept[1], ...nya, kalla: 'AI-coach', naringskalla: null })
    expect(await v8.recept.get('r3')).toEqual({ ...recept[2], ...nya, kalla: null, naringskalla: 'Matvaretabellen' })
    expect(await v8.recept.get('r4')).toEqual({ ...recept[3], ...nya, kalla: null, naringskalla: null })
    expect(Object.keys(efter).sort()).toEqual(Object.keys(SCHEMA_V8.tabeller).sort())

    const bilder = await listaOgonblicksbilder(namn)
    expect(bilder[0]?.schemaversion).toBe(7)
  })

  it('migreringen 7 → 8 är en ren funktion som inte skriver över befintliga värden', () => {
    const redan = { id: 'a', kalla: 'Påhittade köket', naringskalla: 'Matvaretabellen', kategori: 'gryta', naringsstatus: 'kontrollerat', bildfil: 'a.jpg' }
    const data = { recept: [redan, { id: 'b', kalla: 'Egen' }], dagslogg: [{ datum: '2027-01-11' }] }
    const ut = MIGRERING_7_TILL_8.migrera(structuredClone(data))
    expect(ut.recept?.[0]).toMatchObject(redan)
    expect(ut.recept?.[1]).toMatchObject({ kalla: 'Egen', naringskalla: null, naringsstatus: 'uppskattat', kategori: null })
    expect(ut.dagslogg).toEqual(data.dagslogg)
  })
})
