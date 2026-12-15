/** Förslag i databasen: skapas en gång, godkänns, avböjs, påminns och ångras. Påhittad data. */
import { afterEach, describe, expect, it } from 'vitest'
import type { Sondagsbeslut } from '../insikter/forslag'
import { angra } from '../plan/andringar'
import { FIKTIVT_PROGRAM, uniktNamn } from '../test/fiktivdata'
import { oppnaDatabas, type StadigDatabas } from './databas'
import { avbojForslag, godkannForslag, lasForslag, lasInsiktsinstallningar, paminnForslag, sparaInsiktsinstallningar, verkstallSondagsbeslut } from './forslag'
import { sparaMalvikt, sparaNaringsmal } from './mal'
import { kommandeMal, malVid, naringsmal, sattNaringsmal } from './program'
import type { Program } from './typer'

const NU = '2027-03-14T19:00:00+01:00'
const IDAG = '2027-03-14'

const oppna: StadigDatabas[] = []
afterEach(() => {
  for (const db of oppna.splice(0)) db.close()
})

async function ny() {
  const db = await oppnaDatabas(uniktNamn())
  oppna.push(db)
  return db
}

const program: Program = {
  ...FIKTIVT_PROGRAM,
  mal: [
    { id: 'k', typ: 'kcal', varde: null, min: 2000, max: 2200, fran: null, enhet: 'kcal/dag', text: '' },
    { id: 'p', typ: 'protein', varde: null, min: 140, max: null, fran: null, enhet: 'g protein/dag', text: '' },
    { id: 'v', typ: 'vikt', varde: 85, min: null, max: null, fran: null, enhet: 'kg', text: '' },
  ],
}

const beslut = (nytt: Sondagsbeslut['nytt']): Sondagsbeslut => ({ inaktuella: [], utvarderingar: [], nytt })
const intagsforslag: NonNullable<Sondagsbeslut['nytt']> = {
  sort: 'intag',
  rubrik: 'Sänk energimålet',
  text: 'Ett alternativ är att sänka energimålet med 150 kcal.',
  underlag: [],
  andring: { programId: program.id, kcalFore: { min: 2000, max: 2200 }, steg: [{ fran: IDAG, kcal: { min: 1850, max: 2050 } }] },
  taktFore: { kgPerVecka: -0.1, lag: -0.2, hog: 0 },
}

describe('förslag i databasen', () => {
  it('söndagsbeslutet skapar ett förslag en gång, även om det körs två gånger', async () => {
    const db = await ny()
    const a = await verkstallSondagsbeslut(db, beslut(intagsforslag), IDAG, NU)
    const b = await verkstallSondagsbeslut(db, beslut(intagsforslag), IDAG, NU)
    expect(a?.status).toBe('aktivt')
    expect(b).toBeNull()
    expect(await lasForslag(db)).toHaveLength(1)
  })

  it('godkänn ändrar energimålet men inte proteinet, och kan ångras', async () => {
    const db = await ny()
    await db.program.put(program)
    const f = await verkstallSondagsbeslut(db, beslut(intagsforslag), IDAG, NU)
    const g = await godkannForslag(db, f?.id ?? '', IDAG, NU)
    const efter = await db.program.get(program.id)
    expect(naringsmal(efter ?? null, IDAG)).toEqual({ kcal: { min: 1850, max: 2050 }, protein: { min: 140, max: null } })
    expect((await db.forslag.get(f?.id ?? ''))?.status).toBe('godkant')
    expect(await db.handelse.count()).toBe(1)
    await angra(db, g?.andringar ?? [])
    expect(await db.program.get(program.id)).toEqual(program)
    expect((await db.forslag.get(f?.id ?? ''))?.status).toBe('aktivt')
    expect(await db.handelse.count()).toBe(0)
  })

  it('godkänn räknar om mot golvet i inställningarna (B3)', async () => {
    const db = await ny()
    await db.program.put(program)
    const f = await verkstallSondagsbeslut(db, beslut(intagsforslag), IDAG, NU)
    await sparaInsiktsinstallningar(db, { golvKcal: 1900, milstolpar: true })
    const g = await godkannForslag(db, f?.id ?? '', IDAG, NU)
    expect(naringsmal((await db.program.get(program.id)) ?? null, IDAG).kcal).toEqual({ min: 1900, max: 2100 })
    expect(g?.text).toMatch(/^Förslaget räknades om/)
  })

  it('avböj och påminn nästa vecka', async () => {
    const db = await ny()
    const f = await verkstallSondagsbeslut(db, beslut(intagsforslag), IDAG, NU)
    const p = await paminnForslag(db, f?.id ?? '', IDAG, NU)
    expect((await db.forslag.get(f?.id ?? ''))).toMatchObject({ status: 'paminn', paminnFran: '2027-03-21' })
    await angra(db, p)
    await avbojForslag(db, f?.id ?? '', IDAG, NU)
    expect((await db.forslag.get(f?.id ?? ''))).toMatchObject({ status: 'avbojt', besvarad: IDAG })
    expect(await godkannForslag(db, f?.id ?? '', IDAG, NU)).toBeNull()
  })

  it('markerar inaktuella och sparar utvärderingar en gång', async () => {
    const db = await ny()
    const f = await verkstallSondagsbeslut(db, beslut(intagsforslag), '2027-02-01', NU)
    if (!f) throw new Error('inget förslag')
    const utv = { datum: IDAG, text: 'Takten ändrades.', underlagSvagt: false, taktEfter: null }
    await verkstallSondagsbeslut(db, { inaktuella: [f], utvarderingar: [{ forslag: f, utvardering: utv }], nytt: null }, IDAG, NU)
    expect(await db.forslag.get(f.id)).toMatchObject({ status: 'inaktuellt', utvardering: utv })
    await verkstallSondagsbeslut(db, { inaktuella: [], utvarderingar: [{ forslag: f, utvardering: { ...utv, text: 'Annan' } }], nytt: null }, IDAG, NU)
    expect((await db.forslag.get(f.id))?.utvardering?.text).toBe('Takten ändrades.')
  })

  it('inställningarna för insikter sparas och tolkas', async () => {
    const db = await ny()
    expect(await lasInsiktsinstallningar(db)).toEqual({ golvKcal: 1500, milstolpar: true })
    await sparaInsiktsinstallningar(db, { golvKcal: 1700, milstolpar: false })
    expect(await lasInsiktsinstallningar(db)).toEqual({ golvKcal: 1700, milstolpar: false })
    await sparaInsiktsinstallningar(db, { golvKcal: 100, milstolpar: true })
    expect((await lasInsiktsinstallningar(db)).golvKcal).toBe(1500)
    // B4: ett golv under 1 500 som sparats av en äldre version läses som 1 500.
    await db.meta.put({ nyckel: 'insikter', varde: { golvKcal: 1200, milstolpar: true } })
    expect((await lasInsiktsinstallningar(db)).golvKcal).toBe(1500)
  })
})

describe('mål som ändras för hand', () => {
  it('ett eget energimål tar bort kommande steg i en upptrappning', async () => {
    const db = await ny()
    let p = program
    let n = 0
    for (const [fran, min] of [['2027-03-21', 2150], ['2027-03-28', 2300]] as const) {
      p = sattNaringsmal(p, 'kcal', { min, max: min + 200 }, fran, () => `steg-${++n}`, NU)
    }
    await db.program.put(p)
    expect(kommandeMal(p, 'kcal', IDAG)).toHaveLength(2)
    await sparaNaringsmal(db, p.id, { kcal: { min: 2100, max: 2300 }, protein: { min: 140, max: null } }, IDAG, NU)
    const efter = await db.program.get(p.id)
    expect(kommandeMal(efter as Program, 'kcal', IDAG)).toHaveLength(0)
    expect(naringsmal(efter ?? null, '2027-03-30').kcal).toEqual({ min: 2100, max: 2300 })
    expect((await db.handelse.toArray())[0]?.text).toMatch(/2 kommande steg togs bort\.$/)
  })

  it('ett ändrat proteinmål rör inte kommande energisteg', async () => {
    const db = await ny()
    const p = sattNaringsmal(program, 'kcal', { min: 2150, max: 2350 }, '2027-03-21', () => 'steg', NU)
    await db.program.put(p)
    await sparaNaringsmal(db, p.id, { kcal: { min: 2000, max: 2200 }, protein: { min: 150, max: null } }, IDAG, NU)
    expect(kommandeMal((await db.program.get(p.id)) as Program, 'kcal', IDAG)).toHaveLength(1)
  })

  it('målvikten sparas med historik och händelse', async () => {
    const db = await ny()
    await db.program.put(program)
    expect(await sparaMalvikt(db, program.id, 82.5, IDAG, NU)).toBe(true)
    expect(await sparaMalvikt(db, program.id, 82.5, IDAG, NU)).toBe(false)
    const p = (await db.program.get(program.id)) as Program
    expect(malVid(p, 'vikt', '2027-03-13')?.varde).toBe(85)
    expect(malVid(p, 'vikt', IDAG)?.varde).toBe(82.5)
    expect((await db.handelse.toArray()).map((h) => h.text.replace(/\s/g, ' '))).toEqual(['Ändrat mål: målvikt 82,5 kg (tidigare 85,0 kg)'])
  })
})
