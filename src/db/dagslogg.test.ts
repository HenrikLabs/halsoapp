import { afterEach, describe, expect, it } from 'vitest'
import { tolkaRadformat } from '../lib/radformat'
import { fiktivDagslogg, uniktNamn } from '../test/fiktivdata'
import {
  angraAndringar,
  byggMorgonregistrering,
  importeraDagsloggar,
  morgonDatum,
  planeraDagsloggimport,
  sammanfogaDagslogg,
  sparaAndringar,
  tillampaDagsloggimport,
} from './dagslogg'
import { oppnaDatabas, type StadigDatabas } from './databas'
import { SCHEMA_V1 } from './schema'

const NU = '2027-01-11T07:12:00+01:00'

const oppna: StadigDatabas[] = []
afterEach(() => {
  for (const db of oppna.splice(0)) db.close()
})
async function nyDatabas(): Promise<StadigDatabas> {
  const db = await oppnaDatabas(uniktNamn(), [SCHEMA_V1], [])
  oppna.push(db)
  return db
}

describe('morgonregistreringens datum', () => {
  it('steg gäller gårdagen, vikt gäller i dag', () => {
    expect(morgonDatum('2027-01-11')).toEqual({ imorse: '2027-01-11', igar: '2027-01-10' })
  })

  it('över månads- och årsskifte', () => {
    expect(morgonDatum('2027-01-01').igar).toBe('2026-12-31')
    expect(morgonDatum('2027-03-01').igar).toBe('2027-02-28')
  })

  it('sparar vikt på dagens datum och steg på gårdagens', () => {
    const a = byggMorgonregistrering('2027-01-11', undefined, undefined, { vikt: 80.2, steg: 6500 }, NU)
    expect(a.map((x) => [x.datum, x.efter?.vikt, x.efter?.steg])).toEqual([
      ['2027-01-11', 80.2, null],
      ['2027-01-10', null, 6500],
    ])
  })

  it('tomma fält sparas som okänt och skapar inga tomma poster', () => {
    const a = byggMorgonregistrering('2027-01-11', undefined, undefined, { vikt: 80.2, steg: null }, NU)
    expect(a).toHaveLength(1)
    expect(a[0]?.efter?.steg).toBeNull()
  })

  it('behåller gårdagens vikt när stegen läggs till', () => {
    const igar = fiktivDagslogg('2027-01-10', 80.6, null)
    const a = byggMorgonregistrering('2027-01-11', undefined, igar, { vikt: 80.2, steg: 6500 }, NU)
    const efterIgar = a.find((x) => x.datum === '2027-01-10')?.efter
    expect(efterIgar?.vikt).toBe(80.6)
    expect(efterIgar?.steg).toBe(6500)
    expect(efterIgar?.skapad).toBe(igar.skapad)
  })

  it('oförändrade poster sparas inte om', () => {
    const idag = fiktivDagslogg('2027-01-11', 80.2, null)
    const a = byggMorgonregistrering('2027-01-11', idag, undefined, { vikt: 80.2 }, NU)
    expect(a).toEqual([])
  })

  it('att tömma det enda värdet tar bort posten', () => {
    const idag = fiktivDagslogg('2027-01-11', 80.2, null)
    const a = byggMorgonregistrering('2027-01-11', idag, undefined, { vikt: null }, NU)
    expect(a).toEqual([{ datum: '2027-01-11', fore: idag, efter: null }])
  })

  it('spara och ångra återställer databasen', async () => {
    const db = await nyDatabas()
    const igar = fiktivDagslogg('2027-01-10', 80.6, null)
    await db.dagslogg.put(igar)
    const a = byggMorgonregistrering('2027-01-11', undefined, igar, { vikt: 80.2, steg: 6500 }, NU)
    await sparaAndringar(db, a)
    expect((await db.dagslogg.get('2027-01-10'))?.steg).toBe(6500)
    expect((await db.dagslogg.get('2027-01-11'))?.vikt).toBe(80.2)
    await angraAndringar(db, a)
    expect(await db.dagslogg.get('2027-01-10')).toEqual(igar)
    expect(await db.dagslogg.get('2027-01-11')).toBeUndefined()
  })
})

describe('sammanfogaDagslogg', () => {
  it('ändrar bara angivna fält', () => {
    const fore = { ...fiktivDagslogg('2027-01-10', 80, 5000), energi: 3 as const }
    const efter = sammanfogaDagslogg(fore, '2027-01-10', { steg: 6000 }, NU)
    expect(efter).toEqual({ ...fore, steg: 6000, andrad: NU })
  })
})

describe('dagsloggimport', () => {
  const befintliga = new Map([
    ['2027-01-11', fiktivDagslogg('2027-01-11', 80, null)],
    ['2027-01-12', fiktivDagslogg('2027-01-12', 79.8, 7000)],
  ])
  const { rader } = tolkaRadformat('2027-01-10;80,4;6500\n2027-01-11;80,0;6200\n2027-01-12;79,5;\n2027-01-13;;', '2027-01-20')
  const fullaRader = [...rader, ...tolkaRadformat('2027-01-12;79,8;7000', '2027-01-20').rader.map((r) => ({ ...r, datum: '2027-01-12' }))]

  it('grupperar i läggs till, ändras och hoppas över', () => {
    const plan = planeraDagsloggimport(befintliga, fullaRader)
    expect(plan.map((p) => [p.rad.datum, p.grupp])).toEqual([
      ['2027-01-10', 'laggsTill'],
      ['2027-01-11', 'laggsTill'], // vikt lika, steg fylls i
      ['2027-01-12', 'andras'],
      ['2027-01-12', 'hoppasOver'],
    ])
    expect(plan[2]?.andringar).toEqual([{ falt: 'vikt', fran: 79.8, till: 79.5 }])
  })

  it('skriver inte över utan bekräftelse', () => {
    const plan = planeraDagsloggimport(befintliga, rader)
    const poster = tillampaDagsloggimport(befintliga, plan, false, NU)
    expect(poster.map((p) => [p.datum, p.vikt, p.steg])).toEqual([
      ['2027-01-10', 80.4, 6500],
      ['2027-01-11', 80, 6200],
    ])
  })

  it('skriver över efter bekräftelse, men ett tomt fält i importen raderar aldrig', () => {
    const plan = planeraDagsloggimport(befintliga, rader)
    const poster = tillampaDagsloggimport(befintliga, plan, true, NU)
    const d12 = poster.find((p) => p.datum === '2027-01-12')
    expect(d12?.vikt).toBe(79.5)
    expect(d12?.steg).toBe(7000)
  })

  it('importerar till databasen', async () => {
    const db = await nyDatabas()
    await db.dagslogg.bulkPut([...befintliga.values()])
    const plan = planeraDagsloggimport(befintliga, rader)
    expect(await importeraDagsloggar(db, plan, false, NU)).toBe(2)
    expect(await db.dagslogg.count()).toBe(3)
    expect((await db.dagslogg.get('2027-01-12'))?.vikt).toBe(79.8)
  })
})
