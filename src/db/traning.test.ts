import { afterEach, describe, expect, it, vi } from 'vitest'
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
  planeraPass,
  registreraPass,
  sakerstallVeckansPass,
  sparaPass,
  sparaStegmal,
  taBortPass,
  vanandringar,
} from './traning'
import type { Pass, Traningsprogram } from './typer'
import { nyttPass } from '../traning/pass'
import { aktivitetsvecka } from '../traning/statistik'
import { traningCsv } from '../rapport/csv'

const NU = '2027-01-10T19:30:00+01:00'
const MANDAG = '2027-01-11'
/** Dagen då passen markeras: efter veckans pass, så att de inte ligger i framtiden (D1). */
const EFTER = '2027-01-17'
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
    const andringar = await markeraPass(db, pass?.id ?? '', 'genomford', NU, EFTER)
    expect((await db.pass.get(pass?.id ?? ''))?.status).toBe('genomford')
    await angra(db, andringar)
    expect((await db.pass.get(pass?.id ?? ''))?.status).toBe('planerad')
  })

  it('ett simpass sparas med distans och bassängen minns', async () => {
    const db = await ny()
    await registreraPass(db, MANDAG, { typ: 'simning', varaktighetMin: 30, distansKm: 1, simning: { langder: 40, bassangM: 25 } }, NU, EFTER)
    expect(await db.pass.toArray()).toMatchObject([{ typ: 'simning', status: 'genomford', kalla: 'eget', distansKm: 1 }])
    expect((await db.meta.get('bassangM'))?.varde).toBe(25)
  })

  it('godkänd progression ändrar mallen och kommande planerade pass, inte genomförda', async () => {
    const db = await ny()
    await db.traningsprogram.put(PROGRAM)
    await sakerstallVeckansPass(db, MANDAG, MANDAG, NU)
    const [mandag] = await db.pass.orderBy('datum').toArray()
    await markeraPass(db, mandag?.id ?? '', 'genomford', NU, EFTER)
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
    await markeraPass(db, mandag?.id ?? '', 'genomford', NU, EFTER)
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

/* D1: ett genomfört pass får aldrig ligga efter i dag. Testdagen är torsdag 17 december 2026 (som i uppdraget). */
describe('D1: genomförda pass i skrivvägen', () => {
  const PROMENAD = { typ: 'promenad' as const, varaktighetMin: 30, distansKm: null, simning: null, anstrangning: null }
  const klocka = (manad: number, dag: number, timme: number, minut = 0) => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, manad - 1, dag, timme, minut))
  }
  afterEach(() => vi.useRealTimers())

  it('D1: registreraPass sparar inte ett genomfört pass på måndag 21 december när det är 17 december', async () => {
    klocka(12, 17, 9)
    const db = await ny()
    await expect(registreraPass(db, '2026-12-21', PROMENAD)).rejects.toThrow()
    expect((await db.pass.toArray()).filter((p) => p.status === 'genomford')).toEqual([])
  })

  it('D1: markeraPass stoppar Klar på ett planerat pass 23 december, och passet förblir planerat', async () => {
    klocka(12, 17, 9)
    const db = await ny()
    const plan: Pass = nyttPass('p-23', '2026-12-23', { typ: 'promenad', status: 'planerad' }, '2026-12-17T09:00:00+01:00')
    await db.pass.put(plan)
    await expect(markeraPass(db, 'p-23', 'genomford')).rejects.toThrow()
    expect(await db.pass.get('p-23')).toEqual(plan)
  })

  it('D1: sparaPass stoppar ett genomfört pass med datum efter i dag', async () => {
    klocka(12, 17, 9)
    const db = await ny()
    await expect(sparaPass(db, nyttPass('p-18', '2026-12-18', { typ: 'styrka' }, '2026-12-17T09:00:00+01:00'))).rejects.toThrow()
    expect(await db.pass.count()).toBe(0)
  })

  it('D1: ett planerat pass förblir planerat i export, statistik och efter omstart, och kan ångras', async () => {
    klocka(12, 17, 9)
    const namn = uniktNamn()
    const db = await oppnaDatabas(namn)
    const andringar = await planeraPass(db, '2026-12-21', PROMENAD)
    db.close()
    const igen = await oppnaDatabas(namn)
    oppna.push(igen)
    const alla = await igen.pass.toArray()
    expect(alla.map((p) => [p.datum, p.status, p.kalla])).toEqual([['2026-12-21', 'planerad', 'eget']])
    expect(traningCsv(alla).split('\n')[1]).toContain(';planerad;')
    const vecka = aktivitetsvecka([], alla, '2026-12-21', '2026-12-27')
    expect([vecka.genomforda, vecka.planerade]).toEqual([0, 1])
    await angra(igen, andringar)
    expect(await igen.pass.count()).toBe(0)
  })

  it('D1: Blev inte av och flytt av ett planerat pass framåt stoppas inte', async () => {
    klocka(12, 17, 9)
    const db = await ny()
    await planeraPass(db, '2026-12-21', PROMENAD)
    const [plan] = await db.pass.toArray()
    await sparaPass(db, { ...plan!, datum: '2026-12-22' })
    expect((await db.pass.get(plan!.id))?.status).toBe('planerad')
    await markeraPass(db, plan!.id, 'ej_genomford')
    expect((await db.pass.get(plan!.id))?.status).toBe('ej_genomford')
  })

  it('D1: klockan 23.30 lokal tid sparas dagens pass som genomfört samma dag', async () => {
    klocka(12, 17, 23, 30)
    const db = await ny()
    await registreraPass(db, '2026-12-17', PROMENAD)
    expect((await db.pass.toArray()).map((p) => [p.datum, p.status])).toEqual([['2026-12-17', 'genomford']])
  })

  it('D1: klockan 00.30 lokal tid (då UTC fortfarande är 17 december) sparas den 18:e som genomfört', async () => {
    klocka(12, 18, 0, 30)
    const db = await ny()
    await registreraPass(db, '2026-12-18', PROMENAD)
    expect((await db.pass.toArray()).map((p) => [p.datum, p.status])).toEqual([['2026-12-18', 'genomford']])
  })
})
