import { afterEach, describe, expect, it } from 'vitest'
import { STANDARD_VECKOMALL } from '../plan/maltider'
import { uniktNamn } from '../test/fiktivdata'
import { oppnaDatabas, type StadigDatabas } from './databas'
import { standardprofil } from './standard'
import { arkiveraStandardmaltid, lasVeckomall, sparaProfilfalt, sparaStandardmaltid, sparaVeckomall } from './mat'

const NU = '2027-01-10T18:00:00+01:00'
const oppna: StadigDatabas[] = []
afterEach(() => {
  for (const db of oppna.splice(0)) db.close()
})
async function nyDatabas() {
  const db = await oppnaDatabas(uniktNamn())
  oppna.push(db)
  return db
}
const NARING = { kcal: 350, protein: 20, kolhydrater: null, fett: null, fiber: null }

describe('inställningar för mat', () => {
  it('sparar, ändrar och arkiverar en standardmåltid utan att tappa okända värden', async () => {
    const db = await nyDatabas()
    const id = (await sparaStandardmaltid(db, { id: null, namn: ' Testfrukost ', typ: 'frukost', beskrivning: ' ', naring: NARING }, NU))!
    const sparad = await db.standardmaltid.get(id)
    expect(sparad).toMatchObject({ namn: 'Testfrukost', beskrivning: null, arkiverad: false, naring: { kolhydrater: null } })
    await arkiveraStandardmaltid(db, id, true, NU)
    await sparaStandardmaltid(db, { id, namn: 'Testfrukost 2', typ: 'frukost', beskrivning: null, naring: NARING }, NU)
    expect(await db.standardmaltid.get(id)).toMatchObject({ namn: 'Testfrukost 2', arkiverad: true, skapad: NU })
    expect(await sparaStandardmaltid(db, { id: null, namn: '  ', typ: 'lunch', beskrivning: null, naring: NARING }, NU)).toBeNull()
  })

  it('veckomallen har förval och sparas', async () => {
    const db = await nyDatabas()
    expect(await lasVeckomall(db)).toEqual(STANDARD_VECKOMALL)
    await sparaVeckomall(db, { frukostId: 'x', matsalDagar: [1, 3], matsalStorlek: 'stor', resterDagar: [2] })
    expect(await lasVeckomall(db)).toEqual({ frukostId: 'x', matsalDagar: [1, 3], matsalStorlek: 'stor', resterDagar: [2] })
  })

  it('ändrar kylhållbarhet och matsalsvärden utan att röra resten av profilen', async () => {
    const db = await nyDatabas()
    await db.profil.put({ ...standardprofil(NU), langdCm: 123 })
    await sparaProfilfalt(db, { kylHallbarhetDagar: 4 }, NU)
    const efter = await db.profil.get('profil')
    expect(efter?.kylHallbarhetDagar).toBe(4)
    expect(efter?.matsal).toEqual(standardprofil(NU).matsal)
    expect(efter?.langdCm).toBe(123)
  })
})
