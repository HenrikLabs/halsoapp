import { afterEach, describe, expect, it } from 'vitest'
import { FIKTIVT_PROGRAM, uniktNamn } from '../test/fiktivdata'
import { angra, tillampa } from '../plan/andringar'
import { progressionsforslag } from '../traning/progression'
import { stegmalVid } from '../traning/stegmal'
import { oppnaDatabas, type StadigDatabas } from './databas'
import {
  avslutaVana,
  godkannProgression,
  importeraTraningsprogram,
  laggTillVana,
  markeraPass,
  registreraPass,
  sakerstallVeckansPass,
  sparaStegmal,
  taBortPass,
  vanandringar,
} from './traning'
import type { Traningsprogram } from './typer'

const NU = '2027-01-10T19:30:00+01:00'
const MANDAG = '2027-01-11'
const oppna: StadigDatabas[] = []
afterEach(() => {
  for (const db of oppna.splice(0)) db.close()
})

async function ny() {
  const db = await oppnaDatabas(uniktNamn())
  oppna.push(db)
  return db
}

const PROGRAM: Traningsprogram = {
  id: 'tp',
  namn: 'Fiktivt träningsprogram',
  startdatum: null,
  slutdatum: null,
  pass: [
    {
      id: 'mall-k',
      namn: 'Testcirkel',
      typ: 'kroppsvikt',
      veckodagar: [1, 4],
      varaktighetMin: 20,
      ovningar: [{ namn: 'Testknäböj', set: 2, reps: 10, sekunder: null, belastningKg: null }],
    },
  ],
  arkiverad: false,
  skapad: NU,
  andrad: NU,
}

describe('pass i databasen', () => {
  it('lägger ut programmets pass en gång per vecka – borttagna pass kommer inte tillbaka', async () => {
    const db = await ny()
    await db.traningsprogram.put(PROGRAM)
    expect(await sakerstallVeckansPass(db, MANDAG, MANDAG, NU)).toBe(2)
    const [forsta] = await db.pass.orderBy('datum').toArray()
    await taBortPass(db, forsta?.id ?? '')
    expect(await sakerstallVeckansPass(db, MANDAG, MANDAG, NU)).toBe(0)
    expect(await db.pass.count()).toBe(1)
  })

  it('Klar markerar ett planerat pass som genomfört och kan ångras', async () => {
    const db = await ny()
    await db.traningsprogram.put(PROGRAM)
    await sakerstallVeckansPass(db, MANDAG, MANDAG, NU)
    const [pass] = await db.pass.orderBy('datum').toArray()
    const andringar = await markeraPass(db, pass?.id ?? '', 'genomford', NU)
    expect((await db.pass.get(pass?.id ?? ''))?.status).toBe('genomford')
    await angra(db, andringar)
    expect((await db.pass.get(pass?.id ?? ''))?.status).toBe('planerad')
  })

  it('ett simpass sparas med distans och bassängen minns', async () => {
    const db = await ny()
    await registreraPass(db, MANDAG, { typ: 'simning', varaktighetMin: 30, distansKm: 1, simning: { langder: 40, bassangM: 25 } }, NU)
    expect(await db.pass.toArray()).toMatchObject([{ typ: 'simning', status: 'genomford', kalla: 'eget', distansKm: 1 }])
    expect((await db.meta.get('bassangM'))?.varde).toBe(25)
  })

  it('godkänd progression ändrar mallen och kommande planerade pass, inte genomförda', async () => {
    const db = await ny()
    await db.traningsprogram.put(PROGRAM)
    await sakerstallVeckansPass(db, MANDAG, MANDAG, NU)
    const [mandag] = await db.pass.orderBy('datum').toArray()
    await markeraPass(db, mandag?.id ?? '', 'genomford', NU)
    const mall = PROGRAM.pass[0]
    if (!mall) throw new Error('mall saknas')
    const genomforda = ['2027-01-04', '2027-01-07', '2027-01-11'].map((datum) => ({ passmallId: mall.id, status: 'genomford' as const, anstrangning: 2 as const, datum }))
    const forslag = progressionsforslag(mall, genomforda as never, null)
    if (!forslag) throw new Error('förslag saknas')
    await godkannProgression(db, PROGRAM.id, forslag, '2027-01-12', NU)
    expect((await db.traningsprogram.get(PROGRAM.id))?.pass[0]?.ovningar[0]?.reps).toBe(11)
    const pass = await db.pass.orderBy('datum').toArray()
    expect(pass.map((p) => p.ovningar[0]?.reps)).toEqual([10, 11])
    expect((await db.handelse.toArray()).map((h) => h.text)).toEqual(['Progression godkänd: Testknäböj: 10 → 11 reps'])
  })
})

describe('import av träningsprogram i databasen', () => {
  it('ersätt byter kommande planerade pass men behåller genomförda och programmets id', async () => {
    const db = await ny()
    await db.traningsprogram.put(PROGRAM)
    await sakerstallVeckansPass(db, MANDAG, MANDAG, NU)
    const [mandag] = await db.pass.orderBy('datum').toArray()
    await markeraPass(db, mandag?.id ?? '', 'genomford', NU)
    const nytt: Traningsprogram = {
      ...PROGRAM,
      id: 'nytt-id',
      pass: [{ id: 'mall-ny', namn: 'Testpromenad', typ: 'promenad', veckodagar: [3], varaktighetMin: 30, ovningar: [] }],
    }
    await importeraTraningsprogram(db, nytt, PROGRAM, '2027-01-12', [MANDAG], NU)
    expect(await db.traningsprogram.toArray()).toMatchObject([{ id: 'tp', pass: [{ id: 'mall-ny' }] }])
    const pass = await db.pass.orderBy('datum').toArray()
    expect(pass.map((p) => [p.datum, p.status, p.passmallId])).toEqual([
      ['2027-01-11', 'genomford', 'mall-k'],
      ['2027-01-13', 'planerad', 'mall-ny'],
    ])
  })
})

describe('stegmål i databasen', () => {
  it('sparar nytt mål från en dag och loggar händelsen', async () => {
    const db = await ny()
    await db.program.put({ ...FIKTIVT_PROGRAM, mal: [] })
    expect(await sparaStegmal(db, FIKTIVT_PROGRAM.id, 7000, MANDAG, null, NU)).toBe(true)
    expect(await sparaStegmal(db, FIKTIVT_PROGRAM.id, 7500, '2027-01-25', 'förslag godkänt', NU)).toBe(true)
    expect(await sparaStegmal(db, FIKTIVT_PROGRAM.id, 7500, '2027-01-25', null, NU)).toBe(false)
    const p = await db.program.get(FIKTIVT_PROGRAM.id)
    expect(stegmalVid(p ?? null, '2027-01-24')).toBe(7000)
    expect(stegmalVid(p ?? null, '2027-01-25')).toBe(7500)
    expect((await db.handelse.toArray()).map((h) => h.text.replace(/\s/g, ' ')).sort()).toEqual([
      'Ändrat mål: steg 7 000 steg/dag (tidigare inget mål)',
      'Ändrat mål: steg 7 500 steg/dag (tidigare 7 000 steg/dag) – förslag godkänt',
    ])
  })
})

describe('vanor i databasen', () => {
  it('högst fem aktiva, avslutad vana behåller historiken och svar kan ångras', async () => {
    const db = await ny()
    for (let i = 1; i <= 5; i++) expect(await laggTillVana(db, `Testvana ${i}`, 'Testfråga?', '2027-01-01', NU)).toBeNull()
    expect(await laggTillVana(db, 'En för mycket', 'Testfråga?', '2027-01-01', NU)).toMatch(/Högst 5/)
    const [vana] = await db.vana.orderBy('id').toArray()
    if (!vana) throw new Error('vana saknas')

    const andringar = await vanandringar(db, '2027-01-10', { [vana.id]: true }, NU)
    await tillampa(db, andringar)
    expect((await db.vanregistrering.get(['2027-01-10', vana.id]))?.uppfylld).toBe(true)
    await angra(db, andringar)
    expect(await db.vanregistrering.get(['2027-01-10', vana.id])).toBeUndefined()

    await tillampa(db, andringar)
    await avslutaVana(db, vana.id, MANDAG, '2027-01-10', NU)
    expect(await db.vana.get(vana.id)).toMatchObject({ arkiverad: true, aktivTill: '2027-01-10' })
    expect(await db.vanregistrering.count()).toBe(1)
    expect(await laggTillVana(db, 'Ny testvana', 'Testfråga?', MANDAG, NU)).toBeNull()
  })
})
