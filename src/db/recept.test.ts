import { afterEach, describe, expect, it } from 'vitest'
import { EXEMPELRECEPT } from '../recept/exempelrecept'
import { exporteraRecept, tolkaImporttext, valideraRecept } from '../recept/import'
import { rimlighetskontroll } from '../recept/naring'
import { FIKTIV_RECEPTBILD, FIKTIVT_RECEPT, fiktivtRecept, uniktNamn } from '../test/fiktivdata'
import { oppnaDatabas, type StadigDatabas } from './databas'
import {
  bildstatistik,
  dupliceraRecept,
  importeraRecept,
  sparaRecept,
  laggTillExempelreceptOmTomt,
  sparaReceptbild,
  taBortExempelrecept,
  taBortReceptbild,
} from './recept'

const NU = '2027-01-10T19:30:00+01:00'
const oppna: StadigDatabas[] = []
afterEach(() => {
  for (const db of oppna.splice(0)) db.close()
})
async function nyDatabas() {
  const db = await oppnaDatabas(uniktNamn())
  oppna.push(db)
  return db
}
const BILD = { bild: FIKTIV_RECEPTBILD.bild, miniatyr: 'data:image/webp;base64,VGVzdA==', bredd: 720, hojd: 540, bytes: 8, miniatyrBytes: 4, kallfil: 'testgratang.jpg' }

describe('exempelrecepten', () => {
  it('är fullständiga, märkta och har näring som går ihop', () => {
    expect(EXEMPELRECEPT).toHaveLength(3)
    for (const r of EXEMPELRECEPT) {
      expect(r.arExempel, r.namn).toBe(true)
      expect(rimlighetskontroll(r.naringPerPortion).status, r.namn).toBe('ok')
      expect(r.ingredienser.length, r.namn).toBeGreaterThan(4)
      expect(r.instruktioner.length, r.namn).toBeGreaterThan(3)
    }
  })

  it('går igenom importvalideringen utan varningar', () => {
    const text = exporteraRecept(EXEMPELRECEPT.map((r, i) => ({ ...r, id: `e${i}`, skapad: NU, andrad: NU })))
    const [kuvert] = tolkaImporttext(text).kuvert
    for (const [i, d] of (kuvert?.data ?? []).entries()) {
      const v = valideraRecept(d, i + 1, NU, () => 'x')
      expect(v.fel, v.namn).toEqual([])
      expect(v.varningar, v.namn).toEqual([])
    }
  })

  it('läggs in en gång när biblioteket är tomt, och tas bort med en åtgärd', async () => {
    const db = await nyDatabas()
    expect(await laggTillExempelreceptOmTomt(db, NU)).toBe(true)
    expect(await db.recept.count()).toBe(3)
    expect(await laggTillExempelreceptOmTomt(db, NU)).toBe(false)

    const exempelId = (await db.recept.toArray())[0]?.id ?? ''
    await sparaReceptbild(db, exempelId, BILD, NU)
    await db.recept.put(FIKTIVT_RECEPT)
    expect(await taBortExempelrecept(db, NU)).toBe(3)
    expect((await db.recept.toArray()).map((r) => r.id)).toEqual([FIKTIVT_RECEPT.id])
    expect(await db.receptbild.count()).toBe(0)

    await db.recept.clear()
    expect(await laggTillExempelreceptOmTomt(db, NU)).toBe(false)
  })

  it('läggs inte in om det redan finns recept', async () => {
    const db = await nyDatabas()
    await db.recept.put(FIKTIVT_RECEPT)
    expect(await laggTillExempelreceptOmTomt(db, NU)).toBe(false)
  })

  it('ett exempelrecept som används i en tillagning arkiveras i stället för att raderas', async () => {
    const db = await nyDatabas()
    await laggTillExempelreceptOmTomt(db, NU)
    const [forsta] = await db.recept.toArray()
    await db.tillagning.put({
      id: 't1', receptId: forsta?.id ?? '', receptNamn: 'x', naringPerPortion: FIKTIVT_RECEPT.naringPerPortion,
      datum: '2027-01-10', portioner: 4, status: 'planerad', lagadDatum: null, betyg: null, betygAnteckning: null, skapad: NU, andrad: NU,
    })
    await taBortExempelrecept(db, NU)
    const kvar = await db.recept.toArray()
    expect(kvar).toHaveLength(1)
    expect(kvar[0]?.arkiverad).toBe(true)
  })
})

describe('recept i databasen', () => {
  it('duplicerar med bild, nytt namn och utan betyg', async () => {
    const db = await nyDatabas()
    await db.recept.put({ ...FIKTIVT_RECEPT, betyg: 5, favorit: true })
    await sparaReceptbild(db, FIKTIVT_RECEPT.id, BILD, NU)
    const kopia = await dupliceraRecept(db, FIKTIVT_RECEPT.id, NU)
    expect(kopia).toMatchObject({ namn: 'Testgratäng (2)', betyg: null, favorit: false })
    expect(kopia?.id).not.toBe(FIKTIVT_RECEPT.id)
    expect((await db.receptbild.get(kopia?.id ?? ''))?.bild).toBe(BILD.bild)
    expect(await bildstatistik(db)).toEqual({ antal: 2, bytes: 24 })
  })

  it('ersätter och tar bort bilder', async () => {
    const db = await nyDatabas()
    await sparaReceptbild(db, 'r1', BILD, NU)
    await sparaReceptbild(db, 'r1', { ...BILD, bytes: 100 }, '2027-01-11T08:00:00+01:00')
    const bild = await db.receptbild.get('r1')
    expect(bild).toMatchObject({ bytes: 100, skapad: NU, andrad: '2027-01-11T08:00:00+01:00' })
    await taBortReceptbild(db, 'r1')
    expect(await bildstatistik(db)).toEqual({ antal: 0, bytes: 0 })
  })

  it('importerar nya och ersatta recept i en transaktion och loggar en händelse', async () => {
    const db = await nyDatabas()
    await db.recept.put(FIKTIVT_RECEPT)
    const antal = await importeraRecept(db, {
      nya: [fiktivtRecept({ id: 'ny', namn: 'Ny' })],
      ersatta: [{ ...FIKTIVT_RECEPT, portioner: 6 }],
    }, new Date(2027, 0, 10, 19, 30))
    expect(antal).toBe(2)
    expect((await db.recept.get(FIKTIVT_RECEPT.id))?.portioner).toBe(6)
    const [h] = await db.handelse.toArray()
    expect(h).toMatchObject({ datum: '2027-01-10', typ: 'import', text: 'Importerade recept: 1 nya, 1 ersatta.' })
  })
})

describe('planerade tillagningar följer receptet', () => {
  it('ny näring och nytt namn följer med till planerade men inte lagade tillagningar', async () => {
    const db = await oppnaDatabas(uniktNamn())
    const nu = '2027-01-10T18:00:00+01:00'
    const bas = { receptId: FIKTIVT_RECEPT.id, receptNamn: FIKTIVT_RECEPT.namn, naringPerPortion: FIKTIVT_RECEPT.naringPerPortion, datum: '2027-01-10', portioner: 4, lagadDatum: null, betyg: null, betygAnteckning: null, skapad: nu, andrad: nu }
    await db.recept.put(FIKTIVT_RECEPT)
    await db.tillagning.bulkPut([
      { ...bas, id: 'planerad', status: 'planerad' },
      { ...bas, id: 'lagad', status: 'lagad', lagadDatum: '2027-01-03' },
    ])
    const nyNaring = { ...FIKTIVT_RECEPT.naringPerPortion, kcal: 600 }
    await sparaRecept(db, { ...FIKTIVT_RECEPT, namn: 'Nytt namn', naringPerPortion: nyNaring, andrad: '2027-01-11T08:00:00+01:00' })
    expect(await db.tillagning.get('planerad')).toMatchObject({ receptNamn: 'Nytt namn', naringPerPortion: nyNaring })
    expect(await db.tillagning.get('lagad')).toMatchObject({ receptNamn: FIKTIVT_RECEPT.namn, naringPerPortion: FIKTIVT_RECEPT.naringPerPortion })
    db.close()
  })
})
