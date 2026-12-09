import { afterEach, describe, expect, it } from 'vitest'
import { FIKTIVT_PROGRAM, uniktNamn } from '../test/fiktivdata'
import { oppnaDatabas, type StadigDatabas } from './databas'
import { skapaHuvudprogram, sparaNaringsmal } from './mal'
import { naringsmal } from './program'

const oppna: StadigDatabas[] = []
afterEach(() => {
  for (const db of oppna.splice(0)) db.close()
})

async function ny() {
  const db = await oppnaDatabas(uniktNamn())
  oppna.push(db)
  return db
}

describe('sparaNaringsmal', () => {
  it('sparar målen och loggar varje ändring som händelse', async () => {
    const db = await ny()
    await db.program.put({ ...FIKTIVT_PROGRAM, mal: [] })
    const antal = await sparaNaringsmal(db, FIKTIVT_PROGRAM.id, { kcal: { min: 1800, max: 2000 }, protein: { min: 120, max: null } }, '2027-01-17')
    expect(antal).toBe(2)
    const p = await db.program.get(FIKTIVT_PROGRAM.id)
    expect(naringsmal(p ?? null, '2027-01-17')).toEqual({ kcal: { min: 1800, max: 2000 }, protein: { min: 120, max: null } })
    const h = await db.handelse.toArray()
    expect(h.map((x) => x.text.replace(/\s/g, ' ')).sort()).toEqual([
      'Ändrat mål: energi 1 800–2 000 kcal/dag (tidigare inget mål angivet)',
      'Ändrat mål: protein minst 120 g protein/dag (tidigare inget mål angivet)',
    ])
    expect(h.every((x) => x.datum === '2027-01-17' && x.typ === 'mal')).toBe(true)
  })

  it('sparar ingenting när inget ändrats', async () => {
    const db = await ny()
    await db.program.put({ ...FIKTIVT_PROGRAM, mal: [] })
    expect(await sparaNaringsmal(db, FIKTIVT_PROGRAM.id, { kcal: null, protein: null }, '2027-01-17')).toBe(0)
    expect(await db.handelse.count()).toBe(0)
  })

  it('skapar ett huvudprogram som börjar i dag', async () => {
    const db = await ny()
    const id = await skapaHuvudprogram(db, 'Testprogram', '2027-01-17')
    expect((await db.program.get(id))?.startdatum).toBe('2027-01-17')
    expect(await db.handelse.count()).toBe(1)
  })
})
