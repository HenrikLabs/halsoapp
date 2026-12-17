import { afterEach, describe, expect, it } from 'vitest'
import { lasAllaTabeller, oppnaDatabas, type StadigDatabas } from '../db/databas'
import type { Migrering, Tabelldata } from '../db/migreringar'
import { listaOgonblicksbilder } from '../db/ogonblicksbild'
import { MIGRERINGAR } from '../db/migreringar'
import { SCHEMA_V1, SCHEMAVERSIONER, type Schemaversion } from '../db/schema'
import {
  FIKTIV_PROFIL,
  FIKTIV_RECEPTBILD,
  FIKTIV_RECEPTMINIATYR,
  FIKTIV_VANREGISTRERING,
  FIKTIVT_PROGRAM,
  FIKTIVT_RECEPT,
  fiktivDagslogg,
  uniktNamn,
} from '../test/fiktivdata'
import { aterstallSakerhetskopia, skapaSakerhetskopia } from './databaskopia'
import { filnamn, filstorlek, medBehallnaBilder, sammanfatta, tillText, tolkaSakerhetskopia, utanBilder } from './format'

const oppna: StadigDatabas[] = []
afterEach(() => {
  for (const db of oppna.splice(0)) db.close()
})

async function nyDatabas(): Promise<StadigDatabas> {
  const db = await oppnaDatabas(uniktNamn(), [SCHEMA_V1], [])
  oppna.push(db)
  return db
}

async function fyllMedFiktivData(db: StadigDatabas): Promise<void> {
  await db.profil.put(FIKTIV_PROFIL)
  await db.program.put(FIKTIVT_PROGRAM)
  await db.recept.put(FIKTIVT_RECEPT)
  await db.vanregistrering.put(FIKTIV_VANREGISTRERING)
  await db.dagslogg.bulkPut([
    fiktivDagslogg('2027-01-09', 80, null),
    fiktivDagslogg('2027-01-10', null, 6500),
    fiktivDagslogg('2027-01-11', 79.8, 7200),
  ])
  await db.meta.put({ nyckel: 'onboardingKlar', varde: true })
}

/** S1: en riktig export har alltid alla tabeller. Testkopior får tomma listor för tabeller de inte handlar om. */
function allaTabeller(version: number, data: Tabelldata): Tabelldata {
  const schema = SCHEMAVERSIONER.find((v) => v.version === version)
  if (!schema) throw new Error(`Schemaversion ${version} saknas`)
  return { ...Object.fromEntries(Object.keys(schema.tabeller).map((t) => [t, []])), ...data }
}

function tolkaOk(text: string) {
  const resultat = tolkaSakerhetskopia(text, [SCHEMA_V1], [])
  if (!resultat.ok) throw new Error(resultat.fel)
  return resultat
}

describe('säkerhetskopia: export och återställning', () => {
  it('export → tom databas → återställning ger identisk data', async () => {
    const kalla = await nyDatabas()
    await fyllMedFiktivData(kalla)
    const original = await lasAllaTabeller(kalla)

    const text = tillText(await skapaSakerhetskopia(kalla, new Date(2027, 0, 10, 19, 30)))

    const mal = await nyDatabas()
    expect(Object.values(await lasAllaTabeller(mal)).every((t) => t.length === 0)).toBe(true)
    await aterstallSakerhetskopia(mal, tolkaOk(text).kopia)

    expect(await lasAllaTabeller(mal)).toEqual(original)
  })

  it('återställning ersätter befintlig data och sparar en ögonblicksbild av den först', async () => {
    const kalla = await nyDatabas()
    await fyllMedFiktivData(kalla)
    const text = tillText(await skapaSakerhetskopia(kalla))

    const mal = await nyDatabas()
    await mal.dagslogg.put(fiktivDagslogg('2027-02-01', 81, 1000))
    await aterstallSakerhetskopia(mal, tolkaOk(text).kopia)

    expect(await mal.dagslogg.get('2027-02-01')).toBeUndefined()
    expect(await mal.dagslogg.count()).toBe(3)
    const bilder = await listaOgonblicksbilder(mal.name)
    expect(bilder[0]?.orsak).toBe('fore-aterstallning')
    expect(bilder[0]?.data.dagslogg).toEqual([fiktivDagslogg('2027-02-01', 81, 1000)])
  })

  it('filnamnet innehåller datumet och slutar på .backup.txt (delbart i Chrome på Android)', () => {
    expect(filnamn('2027-01-10')).toBe('stadig-2027-01-10.backup.txt')
  })

  it('en kopia sparad som .backup.json i fas 2 går fortfarande att tolka', () => {
    // Det format som skrevs till .json-filer i fas 2: alla tabeller, de flesta tomma. Påhittade värden.
    const gammal = `{
 "format": "halsoapp-sakerhetskopia",
 "version": 1,
 "schemaversion": 1,
 "exporterad": "2027-01-10T19:30:00+01:00",
 "data": {
  "dagslogg": [
   {"skapad": "2027-01-10T19:30:00+01:00", "andrad": "2027-01-10T19:30:00+01:00", "datum": "2027-01-10", "vikt": 80, "steg": null, "stegStatus": "uppmatt", "sovnTimmar": null, "sovnKvalitet": null, "energi": null, "hunger": null, "mattnad": null, "foljsamhet": null, "kommentar": null}
  ],
  "meta": [{"nyckel": "onboardingKlar", "varde": true}],
  "profil": [], "program": [], "kroppsmatt": [], "recept": [], "tillagning": [], "portion": [], "maltid": [],
  "standardmaltid": [], "inkopsperiod": [], "inkopsstatus": [], "egenVara": [], "aterkommandeVara": [], "basvara": [],
  "kategori": [], "varukategori": [], "traningsprogram": [], "pass": [], "fysisktTest": [], "vana": [],
  "vanregistrering": [], "handelse": []
 }
}`
    const resultat = tolkaSakerhetskopia(gammal, [SCHEMA_V1], [])
    expect(resultat.ok).toBe(true)
    if (resultat.ok) expect(resultat.kopia.data.dagslogg).toHaveLength(1)
  })
})

describe('säkerhetskopia: kontroll', () => {
  it('avvisar text som inte är JSON eller inte är en säkerhetskopia', () => {
    for (const text of ['', 'hej', '[]', '{"format":"annat"}', '{"format":"halsoapp","version":1}']) {
      expect(tolkaSakerhetskopia(text).ok, text).toBe(false)
    }
  })

  it('avvisar en säkerhetskopia från en nyare version av appen', () => {
    const text = JSON.stringify({ format: 'halsoapp-sakerhetskopia', version: 1, schemaversion: 99, exporterad: '', data: {} })
    const resultat = tolkaSakerhetskopia(text, [SCHEMA_V1], [])
    expect(resultat.ok).toBe(false)
    if (!resultat.ok) expect(resultat.fel).toContain('nyare version')
  })

  it('avvisar skadade tabeller', () => {
    const text = JSON.stringify({ format: 'halsoapp-sakerhetskopia', version: 1, schemaversion: 1, exporterad: '', data: { dagslogg: 'x' } })
    expect(tolkaSakerhetskopia(text, [SCHEMA_V1], []).ok).toBe(false)
  })

  it('varnar för okända tabeller och hoppar över dem', () => {
    const text = JSON.stringify({
      format: 'halsoapp-sakerhetskopia', version: 1, schemaversion: 1, exporterad: '',
      data: allaTabeller(1, { dagslogg: [fiktivDagslogg('2027-01-11', 80, null)], konstig: [{ a: 1 }] }),
    })
    const resultat = tolkaOk(text)
    expect(resultat.varningar).toHaveLength(1)
    expect(resultat.kopia.data.konstig).toBeUndefined()
    expect(resultat.kopia.data.dagslogg).toHaveLength(1)
  })

  it('migrerar en äldre säkerhetskopia till aktuell version', () => {
    const v2: Schemaversion = { version: 2, tabeller: { ...SCHEMA_V1.tabeller } }
    const migrering: Migrering = {
      fran: 1,
      till: 2,
      beskrivning: 'test',
      migrera: (d) => ({ ...d, dagslogg: (d.dagslogg ?? []).map((p) => ({ ...(p as object), nytt: true })) }),
    }
    const text = JSON.stringify({
      format: 'halsoapp-sakerhetskopia', version: 1, schemaversion: 1, exporterad: '',
      data: allaTabeller(1, { dagslogg: [fiktivDagslogg('2027-01-11', 80, null)] }),
    })
    const resultat = tolkaSakerhetskopia(text, [SCHEMA_V1, v2], [migrering])
    expect(resultat.ok).toBe(true)
    if (resultat.ok) {
      expect(resultat.kopia.schemaversion).toBe(2)
      expect(resultat.kopia.data.dagslogg?.[0]).toMatchObject({ nytt: true })
    }
  })
})

describe('säkerhetskopia: version 2 med receptbilder', () => {
  async function nyV2(): Promise<StadigDatabas> {
    const db = await oppnaDatabas(uniktNamn(), SCHEMAVERSIONER, MIGRERINGAR)
    oppna.push(db)
    return db
  }

  it('bilderna följer med: export → tom databas → återställning ger identiska bilder', async () => {
    const kalla = await nyV2()
    await fyllMedFiktivData(kalla)
    await kalla.receptbild.put(FIKTIV_RECEPTBILD)
    await kalla.receptminiatyr.put(FIKTIV_RECEPTMINIATYR)
    const original = await lasAllaTabeller(kalla)

    const text = tillText(await skapaSakerhetskopia(kalla))
    const tolkad = tolkaSakerhetskopia(text)
    if (!tolkad.ok) throw new Error(tolkad.fel)

    const mal = await nyV2()
    await aterstallSakerhetskopia(mal, tolkad.kopia)
    const aterstalld = await lasAllaTabeller(mal)
    expect(aterstalld).toEqual(original)
    expect(aterstalld.receptbild).toEqual([FIKTIV_RECEPTBILD])
  })

  it('en kopia från version 1 återställs i senaste versionen', async () => {
    const v1 = await nyDatabas()
    await fyllMedFiktivData(v1)
    const original = await lasAllaTabeller(v1)
    const text = tillText(await skapaSakerhetskopia(v1))

    const tolkad = tolkaSakerhetskopia(text)
    if (!tolkad.ok) throw new Error(tolkad.fel)
    expect(tolkad.kopia.schemaversion).toBe(8)

    const mal = await nyV2()
    await aterstallSakerhetskopia(mal, tolkad.kopia)
    const aterstalld = await lasAllaTabeller(mal)
    expect(aterstalld).toEqual({ ...original, receptbild: [], receptminiatyr: [], portion: [], maltid: [], extra: [], dagstagg: [], forslag: [] })
  })
})

describe('säkerhetskopia: version 2 till 3', () => {
  it('en kopia från version 2 med portioner och måltider får de nya fälten som null', () => {
    const text = JSON.stringify({
      format: 'halsoapp-sakerhetskopia', version: 1, schemaversion: 2, exporterad: '',
      data: allaTabeller(2, {
        recept: [{ id: 'r1', namn: 'Testgratäng' }],
        tillagning: [{ id: 't1', receptId: 'r1' }],
        portion: [{ id: 'p1', tillagningId: 't1', plats: 'kyl', status: 'tillganglig', frystDatum: null }],
        maltid: [{ id: 'm1', datum: '2027-01-11', typ: 'lunch', innehall: { sort: 'okant' }, status: 'planerad' }],
      }),
    })
    const tolkad = tolkaSakerhetskopia(text)
    if (!tolkad.ok) throw new Error(tolkad.fel)
    expect(tolkad.kopia.schemaversion).toBe(8)
    expect(tolkad.kopia.data.portion?.[0]).toMatchObject({ id: 'p1', tinadDatum: null })
    expect(tolkad.kopia.data.maltid?.[0]).toMatchObject({ id: 'm1', planerat: null })
  })
})

describe('säkerhetskopia: version 3 till 4', () => {
  it('en kopia från version 3 får intervall och giltighetsdag på programmens mål', () => {
    const text = JSON.stringify({
      format: 'halsoapp-sakerhetskopia', version: 1, schemaversion: 3, exporterad: '',
      data: allaTabeller(3, { program: [{ ...FIKTIVT_PROGRAM, mal: [{ id: 'm', typ: 'kcal', varde: 1900, enhet: 'kcal', text: '' }] }] }),
    })
    const tolkad = tolkaSakerhetskopia(text)
    if (!tolkad.ok) throw new Error(tolkad.fel)
    expect(tolkad.kopia.schemaversion).toBe(8)
    expect(tolkad.kopia.data.program?.[0]).toMatchObject({ mal: [{ id: 'm', varde: 1900, min: null, max: null, fran: null }] })
  })
})

describe('säkerhetskopia: version 4 till 5', () => {
  it('en kopia från version 4 får simning, källa och testtyp', () => {
    const text = JSON.stringify({
      format: 'halsoapp-sakerhetskopia', version: 1, schemaversion: 4, exporterad: '',
      data: allaTabeller(4, {
        pass: [{ id: 'p1', datum: '2027-01-11', typ: 'promenad', namn: 'Testpromenad', status: 'genomford', passmallId: null }],
        fysisktTest: [{ id: 't1', datum: '2027-01-11', namn: 'Testtest', varde: 10, enhet: 'st' }],
      }),
    })
    const tolkad = tolkaSakerhetskopia(text)
    if (!tolkad.ok) throw new Error(tolkad.fel)
    expect(tolkad.kopia.schemaversion).toBe(8)
    expect(tolkad.kopia.data.pass?.[0]).toMatchObject({ id: 'p1', simning: null, kalla: 'eget' })
    expect(tolkad.kopia.data.fysisktTest?.[0]).toMatchObject({ id: 't1', typ: 'annat' })
  })
})

describe('säkerhetskopia: version 5 till 6', () => {
  it('en kopia från version 5 får portionsstorlek, låsta värden, betyg, koppling och de nya tabellerna', () => {
    const text = JSON.stringify({
      format: 'halsoapp-sakerhetskopia', version: 1, schemaversion: 5, exporterad: '',
      data: allaTabeller(5, {
        recept: [{ id: 'r1', namn: 'Testgratäng' }],
        maltid: [{ id: 'm1', datum: '2027-01-11', typ: 'frukost', innehall: { sort: 'standard', standardmaltidId: 's1' }, status: 'genomford', planerat: null }],
        tillagning: [{ id: 't1', receptId: 'r1', receptNamn: 'Testgratäng', status: 'lagad' }],
        vana: [{ id: 'v1', namn: 'Testvana' }],
      }),
    })
    const tolkad = tolkaSakerhetskopia(text)
    if (!tolkad.ok) throw new Error(tolkad.fel)
    expect(tolkad.kopia.schemaversion).toBe(8)
    expect(tolkad.kopia.data.maltid?.[0]).toMatchObject({ portionsstorlek: 1, innehall: { sort: 'standard', standardmaltidId: 's1', naring: null } })
    expect(tolkad.kopia.data.tillagning?.[0]).toMatchObject({ betyg: null, betygAnteckning: null })
    expect(tolkad.kopia.data.vana?.[0]).toMatchObject({ koppling: null })
    expect(tolkad.kopia.data.extra).toEqual([])
    expect(tolkad.kopia.data.dagstagg).toEqual([])
  })
})

describe('säkerhetskopia: version 6 till 7', () => {
  it('en kopia från version 6 får kön, programtyp och tabellen förslag', () => {
    const text = JSON.stringify({
      format: 'halsoapp-sakerhetskopia', version: 1, schemaversion: 6, exporterad: '',
      data: allaTabeller(6, {
        profil: [{ id: 'profil', langdCm: 180, fodelsear: 1990 }],
        program: [{ id: 'p1', sort: 'huvud', namn: 'Testprogram', mal: [] }, { id: 'p2', sort: 'utmaning', namn: 'Testutmaning', mal: [] }],
      }),
    })
    const tolkad = tolkaSakerhetskopia(text)
    if (!tolkad.ok) throw new Error(tolkad.fel)
    expect(tolkad.kopia.schemaversion).toBe(8)
    expect(tolkad.kopia.data.profil?.[0]).toMatchObject({ kon: null })
    expect(tolkad.kopia.data.program?.[0]).toMatchObject({ typ: 'viktnedgang', stabiliseringsbandKg: null })
    expect(tolkad.kopia.data.program?.[1]).toMatchObject({ typ: null, stabiliseringsbandKg: null })
    expect(tolkad.kopia.data.forslag).toEqual([])
  })
})

describe('säkerhetskopia: version 7 till 8', () => {
  it('en kopia från version 7 får receptens källa delad och de nya receptfälten', () => {
    const text = JSON.stringify({
      format: 'halsoapp-sakerhetskopia', version: 1, schemaversion: 7, exporterad: '',
      data: allaTabeller(7, {
        recept: [{ id: 'r1', namn: 'Testgratäng', kalla: 'AI-coach, näring från Matvaretabellen' }],
        receptbild: [{ receptId: 'r1', bild: 'data:image/webp;base64,VGVzdA==' }],
      }),
    })
    const tolkad = tolkaSakerhetskopia(text)
    if (!tolkad.ok) throw new Error(tolkad.fel)
    expect(tolkad.kopia.schemaversion).toBe(8)
    expect(tolkad.kopia.data.recept?.[0]).toMatchObject({ kalla: 'AI-coach', naringskalla: 'Matvaretabellen', naringsstatus: 'uppskattat', bildfil: null, kategori: null })
    expect(tolkad.kopia.data.receptbild).toEqual([{ receptId: 'r1', bild: 'data:image/webp;base64,VGVzdA==' }])
  })
})

describe('säkerhetskopia: sammanfattning för förhandsgranskning', () => {
  it('räknar poster och hittar datumintervallet', async () => {
    const db = await nyDatabas()
    await fyllMedFiktivData(db)
    const s = sammanfatta(await skapaSakerhetskopia(db, new Date(2027, 0, 10, 19, 30)))
    expect(s.exporterad).toBe('2027-01-10T19:30:00+01:00')
    expect(s.totalt).toBe(8)
    expect(s.tabeller.find((t) => t.namn === 'dagslogg')?.antal).toBe(3)
    expect(s.tabeller.some((t) => t.antal === 0)).toBe(false)
    expect(s.datumintervall).toEqual({ fran: '2027-01-09', till: '2027-01-11' })
  })

  it('har inget datumintervall när det inte finns några datum', async () => {
    const db = await nyDatabas()
    expect(sammanfatta(await skapaSakerhetskopia(db)).datumintervall).toBeNull()
  })
})

describe('säkerhetskopia utan bilder (S16)', () => {
  async function nyDb(): Promise<StadigDatabas> {
    const db = await oppnaDatabas(uniktNamn(), SCHEMAVERSIONER, MIGRERINGAR)
    oppna.push(db)
    return db
  }
  const ANNAN_BILD = { ...FIKTIV_RECEPTBILD, receptId: 'recept-test-saknas' }

  it('filen saknar bildtabellerna, är märkt "bilder": false och är mindre', async () => {
    const db = await nyDb()
    await fyllMedFiktivData(db)
    await db.receptbild.put(FIKTIV_RECEPTBILD)
    await db.receptminiatyr.put(FIKTIV_RECEPTMINIATYR)
    const med = await skapaSakerhetskopia(db)
    const utan = await skapaSakerhetskopia(db, new Date(), false)

    expect(utan.bilder).toBe(false)
    expect(utan.version).toBe(1)
    expect(utan.data.receptbild).toBeUndefined()
    expect(utan.data.receptminiatyr).toBeUndefined()
    expect(utan.data.recept).toEqual(med.data.recept)
    expect(med.bilder).toBeUndefined()
    expect(JSON.parse(tillText(utan)).bilder).toBe(false)
    expect(filstorlek(utan)).toBeLessThan(filstorlek(med))
    expect(filstorlek(med)).toBe(new TextEncoder().encode(tillText(med)).length)
  })

  it('återställning behåller appens bilder för recepten i kopian, och förhandsgranskningen säger det', async () => {
    const kalla = await nyDb()
    await fyllMedFiktivData(kalla)
    const text = tillText(await skapaSakerhetskopia(kalla, new Date(), false))
    const tolkad = tolkaSakerhetskopia(text)
    if (!tolkad.ok) throw new Error(tolkad.fel)
    expect(tolkad.kopia.bilder).toBe(false)
    expect(tolkad.kopia.data.receptbild).toBeUndefined()
    expect(sammanfatta(tolkad.kopia).utanBilder).toBe(true)

    const mal = await nyDb()
    await mal.receptbild.bulkPut([FIKTIV_RECEPTBILD, ANNAN_BILD])
    await mal.receptminiatyr.put(FIKTIV_RECEPTMINIATYR)
    await aterstallSakerhetskopia(mal, tolkad.kopia)

    expect(await mal.receptbild.toArray()).toEqual([FIKTIV_RECEPTBILD])
    expect(await mal.receptminiatyr.toArray()).toEqual([FIKTIV_RECEPTMINIATYR])
    expect(await mal.recept.count()).toBe(1)
  })

  it('en kopia med bilder ersätter bilderna som förut', () => {
    const kopia = { format: 'halsoapp-sakerhetskopia' as const, version: 1, schemaversion: 8, exporterad: '', data: { recept: [FIKTIVT_RECEPT], receptbild: [] } }
    expect(medBehallnaBilder(kopia, { receptbild: [FIKTIV_RECEPTBILD] })).toBe(kopia.data)
    expect(medBehallnaBilder(utanBilder(kopia), { receptbild: [FIKTIV_RECEPTBILD, ANNAN_BILD] })).toEqual({ recept: [FIKTIVT_RECEPT], receptbild: [FIKTIV_RECEPTBILD], receptminiatyr: [] })
    expect(sammanfatta(kopia).utanBilder).toBe(false)
  })
})
