import { afterEach, describe, expect, it } from 'vitest'
import { angra } from '../plan/andringar'
import { fiktivtRecept, uniktNamn } from '../test/fiktivdata'
import { oppnaDatabas, type StadigDatabas } from './databas'
import { lasPortionsminne, lasStangdaBetyg, minnsPortionsstorlek, sattDagstagg, sparaBetyg, stangBetygsrad, taBortDagstaggPaDag } from './intag'
import type { Tillagning } from './typer'

const NU = '2027-01-12T19:00:00+01:00'

describe('fas 7b i databasen', () => {
  const oppna: StadigDatabas[] = []
  afterEach(() => {
    for (const db of oppna.splice(0)) db.close()
  })
  async function ny(): Promise<StadigDatabas> {
    const db = await oppnaDatabas(uniktNamn())
    oppna.push(db)
    return db
  }

  it('sparar betyg på tillagning och recept, och kan ångras', async () => {
    const db = await ny()
    await db.recept.put(fiktivtRecept({ id: 'r1', namn: 'Testgryta', betyg: null, anteckningar: null }))
    const t: Tillagning = {
      id: 't1', receptId: 'r1', receptNamn: 'Testgryta', datum: '2027-01-11', portioner: 4, status: 'lagad', lagadDatum: '2027-01-11',
      naringPerPortion: { kcal: 500, protein: 30, kolhydrater: null, fett: null, fiber: null }, betyg: null, betygAnteckning: null, skapad: NU, andrad: NU,
    }
    await db.tillagning.put(t)
    const andringar = await sparaBetyg(db, 't1', 4, 'Mer vitlök', NU)
    expect((await db.tillagning.get('t1'))?.betyg).toBe(4)
    const r = await db.recept.get('r1')
    expect(r?.betyg).toBe(4)
    expect(r?.anteckningar).toContain('Mer vitlök')
    await angra(db, andringar)
    expect((await db.tillagning.get('t1'))?.betyg).toBeNull()
    expect((await db.recept.get('r1'))?.betyg).toBeNull()
  })

  it('slår ihop markerade dagar i rad och tar bort en dag ur en period', async () => {
    const db = await ny()
    await sattDagstagg(db, 'sjuk', '2027-01-11', '2027-01-11', null, NU)
    await sattDagstagg(db, 'sjuk', '2027-01-12', '2027-01-12', null, NU)
    await sattDagstagg(db, 'sjuk', '2027-01-13', '2027-01-13', null, NU)
    expect((await db.dagstagg.toArray()).map((t) => [t.fran, t.till])).toEqual([['2027-01-11', '2027-01-13']])
    await taBortDagstaggPaDag(db, 'sjuk', '2027-01-12', NU)
    const kvar = (await db.dagstagg.toArray()).map((t) => [t.fran, t.till]).sort()
    expect(kvar).toEqual([['2027-01-11', '2027-01-11'], ['2027-01-13', '2027-01-13']])
  })

  it('minns portionsstorlek och stängda betygsrader', async () => {
    const db = await ny()
    await minnsPortionsstorlek(db, 'recept:r1', 1.25)
    expect(await lasPortionsminne(db)).toEqual({ 'recept:r1': 1.25 })
    await stangBetygsrad(db, 't1')
    await stangBetygsrad(db, 't1')
    expect(await lasStangdaBetyg(db)).toEqual(['t1'])
  })
})
