import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Recept } from './typer'
import { EXEMPELRECEPT } from '../recept/exempelrecept'
import { exporteraRecept, planeradPaverkan, planeraReceptimport, tillampaReceptval, tolkaImporttext, valideraRecept } from '../recept/import'
import { rimlighetskontroll } from '../recept/naring'
import { FIKTIV_RECEPTBILD, FIKTIV_TESTGRYTA, FIKTIVT_RECEPT, fiktivtRecept, uniktNamn } from '../test/fiktivdata'
import { korPlanandring, lasPlanlage } from '../plan/andringar'
import { bekraftaMaltid, maltidPa, sattPortionsstorlek } from '../plan/maltider'
import { dagsnaring } from '../plan/naring'
import { foreslaFordelning, markeraLagad, planeraTillagning } from '../plan/tillagning'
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

  it('Lagring räknar både bilder och miniatyrer, ur själva bilddatan (B6)', async () => {
    const db = await nyDatabas()
    const stor = `data:image/webp;base64,${'A'.repeat(4000)}` // 3 000 byte
    const liten = `data:image/webp;base64,${'A'.repeat(400)}` // 300 byte
    await db.receptbild.put({ receptId: 'r1', bild: stor, bredd: 720, hojd: 540, bytes: 1, kallfil: null, skapad: NU, andrad: NU })
    await db.receptminiatyr.put({ receptId: 'r1', bild: liten, bytes: 1, skapad: NU, andrad: NU })
    expect(await bildstatistik(db)).toEqual({ antal: 1, bytes: 3300 })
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
    const h = (await db.handelse.toArray()).find((x) => x.typ === 'import')
    expect(h).toMatchObject({ datum: '2027-01-10', typ: 'import', text: 'Importerade recept: 1 nya, 1 ersatta.' })
    expect((await db.handelse.toArray()).filter((x) => x.typ === 'recept')).toHaveLength(1)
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

describe('fas 7d: ett recept ersätts vid import', () => {
  it('historiken ändras aldrig, planerat får nya värden, bild och egna fält behålls och ändringen loggas', async () => {
    const db = await nyDatabas()
    const nu = '2027-01-10T18:00:00+01:00'
    const gammalt = fiktivtRecept({ id: 'r1', namn: 'Testgratäng', betyg: 4, favorit: true, anteckningar: 'Mer testost.', bildfil: 'testgratang.jpg', bildkalla: 'Eget foto' })
    await db.recept.put(gammalt)
    await sparaReceptbild(db, 'r1', BILD, nu)
    const bas = { receptId: 'r1', receptNamn: gammalt.namn, naringPerPortion: gammalt.naringPerPortion, portioner: 2, betyg: null, betygAnteckning: null, skapad: nu, andrad: nu }
    await db.tillagning.bulkPut([
      { ...bas, id: 'lagad', datum: '2027-01-03', status: 'lagad', lagadDatum: '2027-01-03' },
      { ...bas, id: 'planerad', datum: '2027-01-12', status: 'planerad', lagadDatum: null },
    ])
    await db.portion.bulkPut([
      { id: 'p-lagad', tillagningId: 'lagad', plats: 'kyl', status: 'uppaten', frystDatum: null, tinadDatum: null, skapad: nu, andrad: nu },
      { id: 'p-planerad', tillagningId: 'planerad', plats: 'kyl', status: 'kommande', frystDatum: null, tinadDatum: null, skapad: nu, andrad: nu },
    ])
    const maltid = { typ: 'middag' as const, planerat: null, portionsstorlek: 1, skapad: nu, andrad: nu }
    await db.maltid.bulkPut([
      { ...maltid, id: 'm-aten', datum: '2027-01-03', status: 'genomford', innehall: { sort: 'portion', portionId: 'p-lagad' } },
      { ...maltid, id: 'm-planerad', datum: '2027-01-12', status: 'planerad', innehall: { sort: 'portion', portionId: 'p-planerad' } },
    ])
    await db.dagslogg.put({ datum: '2027-01-03', vikt: 80, steg: 6500, stegStatus: 'uppmatt', sovnTimmar: null, sovnKvalitet: null, energi: null, hunger: null, mattnad: null, foljsamhet: 'ja', kommentar: null, skapad: nu, andrad: nu })
    const fore = {
      lagad: await db.tillagning.get('lagad'),
      portioner: await db.portion.toArray(),
      maltider: await db.maltid.toArray(),
      dagslogg: await db.dagslogg.toArray(),
      bild: await db.receptbild.get('r1'),
      miniatyr: await db.receptminiatyr.get('r1'),
    }

    // Hela importvägen: tolka → validera → planera → välj Ersätt → skriv.
    const radata = {
      namn: 'Testgratäng',
      portioner: 4,
      ingredienser: [{ namn: 'testpotatis', mangd: 900, enhet: 'g' }],
      instruktioner: ['Nytt steg.'],
      naringPerPortion: { kcal: 600, protein: 50, kolhydrater: 55, fett: 18, fiber: 6 },
      naringsstatus: 'beraknat',
    }
    const validering = valideraRecept(radata, 1, NU, () => 'nytt-id')
    const paverkan = planeradPaverkan(await db.tillagning.toArray(), await db.portion.toArray(), await db.maltid.toArray())
    const plan = planeraReceptimport(await db.recept.toArray(), [validering], paverkan)
    expect(plan[0]).toMatchObject({ grupp: 'dubblett', planerat: { tillagningar: 1, maltider: 1 } })
    const skrivning = tillampaReceptval(plan, () => 'ersatt', await db.recept.toArray())
    await importeraRecept(db, skrivning, new Date(2027, 0, 10, 19, 30))

    // Receptet: nya värden, samma id, bild och egna fält kvar.
    expect(await db.recept.get('r1')).toMatchObject({ naringPerPortion: radata.naringPerPortion, naringsstatus: 'beraknat', betyg: 4, favorit: true, anteckningar: 'Mer testost.', bildfil: 'testgratang.jpg', bildkalla: 'Eget foto' })
    expect(await db.recept.count()).toBe(1)
    expect(await db.receptbild.get('r1')).toEqual(fore.bild)
    expect(await db.receptminiatyr.get('r1')).toEqual(fore.miniatyr)
    // Historiken: lagad tillagning, ätna måltider, portioner och dagslogg är orörda.
    expect(await db.tillagning.get('lagad')).toEqual(fore.lagad)
    expect(await db.maltid.toArray()).toEqual(fore.maltider)
    expect(await db.portion.toArray()).toEqual(fore.portioner)
    expect(await db.dagslogg.toArray()).toEqual(fore.dagslogg)
    // Planerat: den planerade tillagningen (och därmed den planerade måltiden) får de nya värdena.
    expect(await db.tillagning.get('planerad')).toMatchObject({ naringPerPortion: radata.naringPerPortion })
    // Händelser: importen och ersättningen.
    const handelser = (await db.handelse.toArray()).map((h) => [h.typ, h.text]).sort()
    expect(handelser).toEqual([
      ['import', 'Importerade recept: 1 ersatta.'],
      ['recept', 'Ersatt vid import: Testgratäng (ändrat: ingredienser, instruktioner, aktiv tid, näring, tillagningssätt, taggar, källa, näringsstatus). 1 planerad tillagning fick nya värden.'],
    ])
  })

  it('en bild kan ersättas: samma rad, ny bild, skapad behålls', async () => {
    const db = await nyDatabas()
    await sparaReceptbild(db, 'r1', BILD, NU)
    const ny = { ...BILD, bild: 'data:image/webp;base64,TnlUZXN0', miniatyr: 'data:image/webp;base64,Tnk=', bytes: 6, kallfil: 'testgratang-2.jpg' }
    await sparaReceptbild(db, 'r1', ny, '2027-01-12T08:00:00+01:00')
    expect(await db.receptbild.count()).toBe(1)
    expect(await db.receptbild.get('r1')).toMatchObject({ bild: ny.bild, kallfil: 'testgratang-2.jpg', skapad: NU, andrad: '2027-01-12T08:00:00+01:00' })
    expect(await db.receptminiatyr.get('r1')).toMatchObject({ bild: ny.miniatyr, bytes: BILD.miniatyrBytes })
  })

  it('bilden ligger kvar lokalt som data-URL och importen hämtar aldrig något från nätet', async () => {
    const db = await nyDatabas()
    const fetch = vi.fn()
    vi.stubGlobal('fetch', fetch)
    try {
      const text = JSON.stringify({ format: 'halsoapp', version: 1, typ: 'recept', data: [{ ...FIKTIVT_RECEPT, id: undefined, receptUrl: 'https://example.com/testgratang', bildUrl: 'https://example.com/testgratang.jpg', bildfil: 'testgratang.jpg' }] })
      const [kuvert] = tolkaImporttext(text).kuvert
      const v = valideraRecept(kuvert?.data[0], 1, NU, () => 'r-ny')
      expect(v.okandaFalt).toEqual(['bildUrl'])
      await importeraRecept(db, { nya: [v.recept as Recept], ersatta: [] })
      await sparaReceptbild(db, 'r-ny', BILD, NU)
      expect(fetch).not.toHaveBeenCalled()
      expect((await db.receptbild.get('r-ny'))?.bild.startsWith('data:image/')).toBe(true)
      expect((await db.recept.get('r-ny'))?.receptUrl).toBe('https://example.com/testgratang')
    } finally {
      vi.unstubAllGlobals()
    }
  })
})

describe('E3: portioner och låst näring i databasen', () => {
  const SON = '2027-01-10'
  const MAN = '2027-01-11'
  let n = 0
  const id = () => `e3-${++n}`

  it('P1: en tillagning med 6 portioner ändrar inte grundreceptet, som har kvar 4 portioner och 600 g', async () => {
    const db = await nyDatabas()
    await db.recept.put(FIKTIV_TESTGRYTA)
    await korPlanandring(db, NU, (k) => void planeraTillagning(k, FIKTIV_TESTGRYTA, SON, 6, foreslaFordelning(k.lage(), SON, 6, 3), id))
    expect((await db.tillagning.toArray()).map((t) => t.portioner)).toEqual([6])
    expect(await db.portion.count()).toBe(6)
    expect(await db.recept.get(FIKTIV_TESTGRYTA.id)).toEqual(FIKTIV_TESTGRYTA)
  })

  it('P3: näringen i en lagad sats är låst – en ätna måltid behåller sina 900 kcal när receptet ändras', async () => {
    const db = await nyDatabas()
    await db.recept.put(FIKTIV_TESTGRYTA)
    await korPlanandring(db, NU, (k) => {
      const t = planeraTillagning(k, FIKTIV_TESTGRYTA, SON, 4, foreslaFordelning(k.lage(), SON, 4, 3), id)
      markeraLagad(k, t.id, SON, FIKTIV_TESTGRYTA)
      const m = maltidPa(k.lage(), { datum: MAN, typ: 'middag' })!
      sattPortionsstorlek(k, m.id, 1.5)
      bekraftaMaltid(k, m.id, MAN)
    })
    // En planerad tillagning av samma recept, senare.
    await korPlanandring(db, NU, (k) => void planeraTillagning(k, FIKTIV_TESTGRYTA, '2027-01-17', 2, { maltider: [], frys: 0 }, id))
    expect(dagsnaring(await lasPlanlage(db), MAN).kant.kcal).toBe(900)

    const nyNaring = { ...FIKTIV_TESTGRYTA.naringPerPortion, kcal: 800 }
    await sparaRecept(db, { ...FIKTIV_TESTGRYTA, naringPerPortion: nyNaring, andrad: '2027-01-12T08:00:00+01:00' })

    const lage = await lasPlanlage(db)
    expect(dagsnaring(lage, MAN).kant.kcal).toBe(900)
    expect(lage.tillagningar.find((t) => t.status === 'lagad')?.naringPerPortion.kcal).toBe(600)
    expect(lage.tillagningar.find((t) => t.status === 'planerad')?.naringPerPortion.kcal).toBe(800)
  })
})
