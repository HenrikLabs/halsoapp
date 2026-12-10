import { afterEach, describe, expect, it } from 'vitest'
import { angra } from '../plan/andringar'
import { byggInkopslista, flyttaIOrdning } from '../plan/inkopslista'
import { fiktivtRecept, uniktNamn } from '../test/fiktivdata'
import { oppnaDatabas, type StadigDatabas } from './databas'
import {
  aktuellPeriod,
  andraVarustatus,
  borjaOm,
  flyttaKategori,
  flyttaVara,
  laggTillBasvara,
  laggTillEgenVara,
  laggTillInkopsstartdata,
  lasInkopsindata,
  sattPeriod,
  sparaAterkommandeVara,
  sparaKategori,
  taBortKategori,
} from './inkop'

const NU = '2027-01-10T18:00:00+01:00'
const IDAG = '2027-01-10' // en söndag
const oppna: StadigDatabas[] = []
afterEach(() => {
  for (const db of oppna.splice(0)) db.close()
})
async function nyDatabas() {
  const db = await oppnaDatabas(uniktNamn())
  oppna.push(db)
  await laggTillInkopsstartdata(db, NU)
  const recept = fiktivtRecept({
    id: 'r-test',
    namn: 'Testgryta',
    portioner: 4,
    ingredienser: [
      { namn: 'gul lök', mangd: 2, enhet: 'st', kategori: 'Frukt och grönt', basvara: false, anteckning: null },
      { namn: 'salt', mangd: 1, enhet: 'tsk', kategori: 'Kryddor', basvara: true, anteckning: null },
    ],
  })
  await db.recept.add(recept)
  await db.tillagning.add({
    id: 't1',
    receptId: 'r-test',
    receptNamn: 'Testgryta',
    naringPerPortion: recept.naringPerPortion,
    datum: '2027-01-12',
    portioner: 4,
    status: 'planerad',
    lagadDatum: null,
    betyg: null,
    betygAnteckning: null,
    skapad: NU,
    andrad: NU,
  })
  return db
}
const lista = async (db: StadigDatabas) => byggInkopslista(await lasInkopsindata(db, IDAG))

describe('inköpslistan i databasen', () => {
  it('lägger in kategorier och basvaror en gång', async () => {
    const db = await nyDatabas()
    const antal = await db.kategori.count()
    expect(antal).toBeGreaterThan(5)
    await db.kategori.clear()
    await laggTillInkopsstartdata(db, NU)
    expect(await db.kategori.count()).toBe(0)
  })

  it('förvald period är i dag till nästa söndag, en passerad period byts ut', async () => {
    const db = await nyDatabas()
    expect(aktuellPeriod(undefined, IDAG)).toMatchObject({ fran: IDAG, till: '2027-01-17', sparad: false })
    await sattPeriod(db, '2027-01-01', '2027-01-05', NU)
    expect((await lasInkopsindata(db, IDAG)).till).toBe('2027-01-17')
    await sattPeriod(db, '2027-01-11', '2027-01-13', NU)
    expect((await lasInkopsindata(db, IDAG)).till).toBe('2027-01-13')
  })

  it('bockar av, ångrar och börjar om', async () => {
    const db = await nyDatabas()
    const lok = (await lista(db)).sektioner.flatMap((s) => s.rader).find((r) => r.namn === 'gul lök')!
    expect(lok.mangdtext).toBe('2 st')
    const andringar = await andraVarustatus(db, lok, { avbockad: true }, NU)
    expect((await lista(db)).iKorgen.map((r) => r.namn)).toEqual(['gul lök'])
    await angra(db, andringar)
    expect((await lista(db)).iKorgen).toHaveLength(0)

    await andraVarustatus(db, lok, { avbockad: true }, NU)
    await laggTillEgenVara(db, 'diskmedel', null, NU)
    const disk = (await lista(db)).sektioner.flatMap((s) => s.rader).find((r) => r.namn === 'diskmedel')!
    await andraVarustatus(db, disk, { avbockad: true }, NU)
    expect((await lista(db)).iKorgen).toHaveLength(2)

    const omstart = await borjaOm(db)
    const efter = await lista(db)
    expect(efter.iKorgen).toHaveLength(0)
    expect(await db.egenVara.count()).toBe(0)
    expect(efter.sektioner.flatMap((s) => s.rader).map((r) => r.namn)).toContain('gul lök')
    await angra(db, omstart)
    expect((await lista(db)).iKorgen).toHaveLength(2)
  })

  it('basvaror hamnar under Kolla hemma och kan markeras som finns hemma', async () => {
    const db = await nyDatabas()
    const salt = (await lista(db)).kollaHemma.find((r) => r.namn === 'salt')!
    expect(salt).toBeDefined()
    await andraVarustatus(db, salt, { finnsHemma: true }, NU)
    const efter = await lista(db)
    expect(efter.kollaHemma.find((r) => r.namn === 'salt')).toBeUndefined()
    expect(efter.finnsHemma.map((r) => r.namn)).toEqual(['salt'])
  })

  it('en flyttad vara hamnar i den nya kategorin även nästa gång', async () => {
    const db = await nyDatabas()
    const skafferi = (await db.kategori.toArray()).find((k) => k.namn === 'Skafferi')!
    const lok = (await lista(db)).sektioner.flatMap((s) => s.rader).find((r) => r.namn === 'gul lök')!
    await flyttaVara(db, lok, skafferi.id, NU)
    const sektion = (await lista(db)).sektioner.find((s) => s.kategoriId === skafferi.id)!
    expect(sektion.rader.map((r) => r.namn)).toContain('gul lök')
  })
})

describe('inställningar för inköp', () => {
  it('flyttar kategorier upp och ner, längst upp händer inget', () => {
    const k = [
      { id: 'a', ordning: 0 },
      { id: 'b', ordning: 1 },
      { id: 'c', ordning: 5 },
    ]
    expect(flyttaIOrdning(k, 'c', -1).map((x) => `${x.id}${x.ordning}`)).toEqual(['a0', 'c1', 'b2'])
    expect(flyttaIOrdning(k, 'a', -1).map((x) => x.id)).toEqual(['a', 'b', 'c'])
    expect(flyttaIOrdning(k, 'c', 1).map((x) => x.id)).toEqual(['a', 'b', 'c'])
  })

  it('ny kategori hamnar sist, borttagen kategori släpper sina varor', async () => {
    const db = await nyDatabas()
    await sparaKategori(db, null, '  Apotek ', NU)
    const alla = (await db.kategori.toArray()).sort((a, b) => a.ordning - b.ordning)
    const apotek = alla.at(-1)!
    expect(apotek.namn).toBe('Apotek')
    await flyttaKategori(db, apotek.id, -1, NU)
    const efter = (await db.kategori.toArray()).sort((a, b) => a.ordning - b.ordning)
    expect(efter.at(-2)!.id).toBe(apotek.id)

    const lok = (await lista(db)).sektioner.flatMap((s) => s.rader).find((r) => r.namn === 'gul lök')!
    await flyttaVara(db, lok, apotek.id, NU)
    await taBortKategori(db, apotek.id)
    expect(await db.varukategori.count()).toBe(0)
    expect((await lista(db)).sektioner.flatMap((s) => s.rader).map((r) => r.namn)).toContain('gul lök')
  })

  it('basvaror läggs inte till två gånger, återkommande varor kommer med på listan', async () => {
    const db = await nyDatabas()
    const fore = await db.basvara.count()
    await laggTillBasvara(db, 'Salt', NU)
    expect(await db.basvara.count()).toBe(fore)
    await sparaAterkommandeVara(db, { id: null, namn: 'mellanmjölk', mangd: 3, enhet: 'l', kategori: null, aktiv: true }, NU)
    const rad = (await lista(db)).sektioner.flatMap((s) => s.rader).find((r) => r.namn === 'mellanmjölk')!
    expect(rad.aterkommande).toBe(true)
    expect(rad.mangdtext).toBe('3 l')
  })
})
