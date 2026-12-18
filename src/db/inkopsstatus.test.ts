/**
 * E4 · V2 och V3 i databasen: att titta på en annan period ändrar inte den aktiva listan, bockar
 * behåller rätt status när perioden byts och appen laddas om, ett ökat behov kommer tillbaka, och
 * det nya fältet klarar säkerhetskopian utan ny databasversion. Påhittad data.
 */
import { afterEach, describe, expect, it } from 'vitest'
import { angra, korPlanandring } from '../plan/andringar'
import { byggInkopslista, type Inkopslista, type Varurad } from '../plan/inkopslista'
import { andraPortioner, markeraLagad, taBortTillagning } from '../plan/tillagning'
import { aterstallSakerhetskopia, skapaSakerhetskopia } from '../sakerhetskopia/databaskopia'
import { tillText, tolkaSakerhetskopia } from '../sakerhetskopia/format'
import { FIKTIV_TESTGRYTA, uniktNamn } from '../test/fiktivdata'
import { oppnaDatabas, type StadigDatabas } from './databas'
import { andraVarustatus, laggTillInkopsstartdata, lasInkopsindata, sattPeriod } from './inkop'
import { SCHEMAVERSIONER } from './schema'
import type { Inkopsstatus, Tillagning } from './typer'

const NU = '2027-01-10T18:00:00+01:00'
const IDAG = '2027-01-14' // torsdag: aktiv lista 14–17 januari
const NASTA = { fran: '2027-01-18', till: '2027-01-24' }

const oppna: StadigDatabas[] = []
afterEach(() => {
  for (const db of oppna.splice(0)) db.close()
})

function tillagning(id: string, datum: string): Tillagning {
  return {
    id,
    receptId: FIKTIV_TESTGRYTA.id,
    receptNamn: FIKTIV_TESTGRYTA.namn,
    naringPerPortion: FIKTIV_TESTGRYTA.naringPerPortion,
    datum,
    portioner: 4,
    status: 'planerad',
    lagadDatum: null,
    betyg: null,
    betygAnteckning: null,
    skapad: NU,
    andrad: NU,
  }
}

/** Testgryta torsdag 14 januari (t1) och måndag 18 januari (t2). */
async function nyDatabas() {
  const db = await oppnaDatabas(uniktNamn())
  oppna.push(db)
  await laggTillInkopsstartdata(db, NU)
  await db.recept.add(FIKTIV_TESTGRYTA)
  await db.tillagning.bulkAdd([tillagning('t1', '2027-01-14'), tillagning('t2', '2027-01-18')])
  return db
}

const lista = async (db: StadigDatabas, visa?: { fran: string; till: string }) => byggInkopslista(await lasInkopsindata(db, IDAG, visa))
const rad = (l: Inkopslista, namn: string): Varurad => {
  const r = [...l.sektioner.flatMap((s) => s.rader), ...l.kollaHemma, ...l.iKorgen, ...l.finnsHemma].find((x) => x.namn === namn)
  if (!r) throw new Error(`${namn} saknas`)
  return r
}
const bekraftad = (r: Varurad) => r.avbockad || r.finnsHemma

describe('V2: att visa en annan period ändrar inte den aktiva listan', () => {
  it('lasInkopsindata med en visad period ger den perioden och den aktiva för sig', async () => {
    const db = await nyDatabas()
    const indata = await lasInkopsindata(db, IDAG, NASTA)
    expect(indata).toMatchObject({ fran: NASTA.fran, till: NASTA.till, aktiv: { fran: IDAG, till: '2027-01-17' } })
    expect(await db.inkopsperiod.get('inkopsperiod')).toBeUndefined()
    await sattPeriod(db, '2027-01-14', '2027-01-16', NU)
    await lasInkopsindata(db, IDAG, NASTA)
    expect(await db.inkopsperiod.get('inkopsperiod')).toMatchObject({ fran: '2027-01-14', till: '2027-01-16' })
    expect((await lasInkopsindata(db, IDAG)).aktiv).toEqual({ fran: '2027-01-14', till: '2027-01-16' })
  })

  it('byt period fram och tillbaka och ladda om: varje period behåller sina bockar', async () => {
    const db = await nyDatabas()
    await andraVarustatus(db, rad(await lista(db), 'testkött'), { avbockad: true }, NU)
    expect(rad(await lista(db), 'testkött').avbockad).toBe(true)
    // Nästa vecka: testköttet till t2 är inte köpt.
    expect(bekraftad(rad(await lista(db, NASTA), 'testkött'))).toBe(false)
    await andraVarustatus(db, rad(await lista(db, NASTA), 'gul lök'), { finnsHemma: true, avbockad: false }, NU)
    // Tillbaka, och ”omladdning” (allt läses på nytt från databasen).
    expect(rad(await lista(db), 'testkött').avbockad).toBe(true)
    expect(bekraftad(rad(await lista(db), 'gul lök'))).toBe(false)
    expect(rad(await lista(db, NASTA), 'gul lök').finnsHemma).toBe(true)
    // Bocken tas bort i nästa vecka: den aktiva listans bock står kvar.
    await andraVarustatus(db, rad(await lista(db, NASTA), 'testkött'), { avbockad: true }, NU)
    await andraVarustatus(db, rad(await lista(db, NASTA), 'testkött'), { avbockad: false }, NU)
    expect(rad(await lista(db), 'testkött').avbockad).toBe(true)
    expect(bekraftad(rad(await lista(db, NASTA), 'testkött'))).toBe(false)
  })
})

describe('V3: ökat behov, Ångra och lagning i databasen', () => {
  it('600 g → 900 g: raden kommer tillbaka; Ångra på den nya bocken ger frågan igen', async () => {
    const db = await nyDatabas()
    await andraVarustatus(db, rad(await lista(db), 'testkött'), { avbockad: true }, NU)
    let n = 0
    await korPlanandring(db, NU, (k) => void andraPortioner(k, 't1', 6, () => `ny-${++n}`))
    const r = rad(await lista(db), 'testkött')
    expect(r).toMatchObject({ avbockad: false, finnsHemma: false, andring: 'Behovet har ökat med 300 g', mangdtext: '900 g' })
    const andringar = await andraVarustatus(db, r, { avbockad: true }, NU)
    expect(rad(await lista(db), 'testkött')).toMatchObject({ avbockad: true, andring: null })
    await angra(db, andringar)
    expect(rad(await lista(db), 'testkött')).toMatchObject({ avbockad: false, andring: 'Behovet har ökat med 300 g' })
  })

  it('bocka av, markera tillagningen som lagad, ångra: bocken står kvar', async () => {
    const db = await nyDatabas()
    await andraVarustatus(db, rad(await lista(db), 'testkött'), { avbockad: true }, NU)
    const lagning = await korPlanandring(db, NU, (k) => markeraLagad(k, 't1', IDAG))
    await angra(db, lagning)
    const r = rad(await lista(db), 'testkött')
    expect(r.avbockad).toBe(true)
    expect(r.andring ?? null).toBeNull()
  })

  it('en ändring medan tillagningen är lagad tar inte bort dess bekräftelse', async () => {
    const db = await nyDatabas()
    const tva = { fran: '2027-01-14', till: '2027-01-24' }
    await andraVarustatus(db, rad(await lista(db, tva), 'testkött'), { avbockad: true }, NU)
    const lagning = await korPlanandring(db, NU, (k) => markeraLagad(k, 't1', IDAG))
    await andraVarustatus(db, rad(await lista(db, tva), 'testkött'), { finnsHemma: true, avbockad: false }, NU)
    await angra(db, lagning)
    const r = rad(await lista(db, tva), 'testkött')
    expect(bekraftad(r)).toBe(true)
    expect(r.andring).toBeNull()
  })

  it('en raderad tillagnings bekräftelse städas bort vid nästa ändring', async () => {
    const db = await nyDatabas()
    const tva = { fran: '2027-01-14', till: '2027-01-24' }
    await andraVarustatus(db, rad(await lista(db, tva), 'testkött'), { avbockad: true }, NU)
    await korPlanandring(db, NU, (k) => void taBortTillagning(k, 't1'))
    await andraVarustatus(db, rad(await lista(db, tva), 'testkött'), { finnsHemma: true, avbockad: false }, NU)
    expect(Object.keys((await db.inkopsstatus.get('testkött'))?.bekraftat ?? {})).toEqual(['t2'])
  })
})

describe('V3: mängden kräver ingen ny databasversion', () => {
  it('schemat är fortfarande version 8, och inkopsstatus har samma nyckel', () => {
    const senaste = SCHEMAVERSIONER[SCHEMAVERSIONER.length - 1]!
    expect(senaste.version).toBe(8)
    expect(senaste.tabeller.inkopsstatus).toBe('nyckel')
  })

  it('poster med och utan sparad mängd klarar säkerhetskopia, kontroll och återställning', async () => {
    const kalla = await nyDatabas()
    await andraVarustatus(kalla, rad(await lista(kalla), 'testkött'), { avbockad: true }, NU)
    const gammal: Inkopsstatus = { nyckel: 'gul lök', avbockad: true, finnsHemma: false, skapad: NU, andrad: NU }
    await kalla.inkopsstatus.put(gammal)
    const fore = await kalla.inkopsstatus.toArray()
    expect(fore.find((s) => s.nyckel === 'testkött')?.bekraftat).toBeTruthy()

    const tolkad = tolkaSakerhetskopia(tillText(await skapaSakerhetskopia(kalla, new Date(2027, 0, 14, 19, 30))))
    expect(tolkad.ok).toBe(true)
    if (!tolkad.ok) return
    const mal = await oppnaDatabas(uniktNamn())
    oppna.push(mal)
    await aterstallSakerhetskopia(mal, tolkad.kopia)
    expect(await mal.inkopsstatus.toArray()).toEqual(fore)
    expect(rad(await lista(mal), 'testkött')).toMatchObject({ avbockad: true, andring: null })
    expect(rad(await lista(mal), 'gul lök')).toMatchObject({ avbockad: false, andring: 'Kontrollera igen – mängden sparades inte förut' })
  })
})
