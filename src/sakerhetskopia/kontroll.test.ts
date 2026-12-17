/**
 * E1 · S1: en ofullständig eller skadad säkerhetskopia stoppas innan något skrivs.
 * Krav i docs/UTVECKLINGSUPPDRAG.md, avsnitt 05. All data är påhittad.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { lasAllaTabeller, oppnaDatabas, type StadigDatabas } from '../db/databas'
import { MIGRERINGAR, type Tabelldata } from '../db/migreringar'
import { listaOgonblicksbilder, sparaOgonblicksbild } from '../db/ogonblicksbild'
import { SCHEMAVERSIONER, senasteVersion } from '../db/schema'
import { fiktivDataForVersion } from '../test/fiktivaTabeller'
import { uniktNamn } from '../test/fiktivdata'
import { aterstallSakerhetskopia, kopiaFranOgonblicksbild } from './databaskopia'
import { tillText, tolkaSakerhetskopia, type Sakerhetskopia } from './format'
import { jamforAterstallning, kontrolleraTabelldata, nycklarForSchema, primarnyckel } from './kontroll'

const SENASTE = senasteVersion().version

const oppna: StadigDatabas[] = []
afterEach(() => {
  for (const db of oppna.splice(0)) db.close()
  vi.restoreAllMocks()
})

async function nyDatabas(): Promise<StadigDatabas> {
  const db = await oppnaDatabas(uniktNamn(), SCHEMAVERSIONER, MIGRERINGAR)
  oppna.push(db)
  return db
}

function kopiatext(data: Tabelldata, schemaversion = SENASTE, extra: object = {}): string {
  return JSON.stringify({ format: 'halsoapp-sakerhetskopia', version: 1, schemaversion, exporterad: '2027-01-10T19:30:00+01:00', data, ...extra })
}

function utan(data: Tabelldata, ...tabeller: string[]): Tabelldata {
  const kopia = structuredClone(data)
  for (const t of tabeller) delete kopia[t]
  return kopia
}

function tolkaOk(text: string): Sakerhetskopia {
  const r = tolkaSakerhetskopia(text)
  if (!r.ok) throw new Error(`${r.fel} ${r.detaljer.join(' ')}`)
  return r.kopia
}

describe('S1: primärnyckeln läses ur schemat', () => {
  it('enkel, sammansatt och automatisk nyckel', () => {
    expect(primarnyckel('id, datum, status')).toBe('id')
    expect(primarnyckel('[datum+vanaId], datum, vanaId')).toEqual(['datum', 'vanaId'])
    expect(primarnyckel('++id, tidpunkt')).toBe('id')
    expect(nycklarForSchema(senasteVersion()).vanregistrering).toEqual(['datum', 'vanaId'])
  })
})

describe('S1: saknad tabell skiljs från tom tabell', () => {
  it('S1: en annars giltig kopia utan tabellen recept stoppas och tabellen namnges', () => {
    const r = tolkaSakerhetskopia(kopiatext(utan(fiktivDataForVersion(SENASTE), 'recept')))
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.detaljer.join(' ')).toContain('Recept')
  })

  it('S1: en tom recepttabell är giltig', () => {
    const data = { ...fiktivDataForVersion(SENASTE), recept: [], tillagning: [], portion: [], maltid: [], receptbild: [], receptminiatyr: [] }
    expect(tolkaSakerhetskopia(kopiatext(data)).ok).toBe(true)
  })

  it('S1: tabellerna kontrolleras mot filens eget schema – en kopia från version 5 behöver inte extra', () => {
    const data = fiktivDataForVersion(5)
    expect(data.extra).toBeUndefined()
    expect(tolkaSakerhetskopia(kopiatext(data, 5)).ok).toBe(true)
    const r = tolkaSakerhetskopia(kopiatext(utan(fiktivDataForVersion(6), 'extra'), 6))
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.detaljer.join(' ')).toContain('Extra och alkohol')
  })

  it('S1: varje äldre giltig version 1–8 med alla tabeller går igenom', () => {
    for (let v = 1; v <= SENASTE; v++) {
      const r = tolkaSakerhetskopia(kopiatext(fiktivDataForVersion(v), v))
      expect(r.ok, `version ${v}`).toBe(true)
    }
  })

  it('S1: en kopia med "bilder": false får sakna bildtabellerna, men inget annat', () => {
    const data = utan(fiktivDataForVersion(SENASTE), 'receptbild', 'receptminiatyr')
    expect(tolkaSakerhetskopia(kopiatext(data, SENASTE, { bilder: false })).ok).toBe(true)
    expect(tolkaSakerhetskopia(kopiatext(data)).ok).toBe(false)
    expect(tolkaSakerhetskopia(kopiatext(utan(data, 'pass'), SENASTE, { bilder: false })).ok).toBe(false)
  })
})

describe('S1: nycklar och dubbletter', () => {
  it('S1: en post utan nyckel stoppas', () => {
    const data = fiktivDataForVersion(SENASTE)
    data.recept = [...(data.recept ?? []), { namn: 'Testrätt utan id' }]
    const r = tolkaSakerhetskopia(kopiatext(data))
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.detaljer.join(' ')).toMatch(/Recept.*saknar nyckel/)
  })

  it('S1: två poster med samma nyckel stoppas', () => {
    const data = fiktivDataForVersion(SENASTE)
    data.dagslogg = [...(data.dagslogg ?? []), { ...(data.dagslogg?.[0] as object) }]
    const r = tolkaSakerhetskopia(kopiatext(data))
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.detaljer.join(' ')).toMatch(/Dagslogg.*samma nyckel/i)
  })

  it('S1: dubblett med sammansatt nyckel stoppas, men samma dag för två vanor är giltigt', () => {
    const data = fiktivDataForVersion(SENASTE)
    const forsta = data.vanregistrering?.[0] as { datum: string; vanaId: string }
    data.vanregistrering = [forsta, { ...forsta, vanaId: 'vana-test-2' }]
    expect(kontrolleraTabelldata(data, nycklarForSchema(senasteVersion())).fel).toEqual([])
    data.vanregistrering.push({ ...forsta })
    expect(kontrolleraTabelldata(data, nycklarForSchema(senasteVersion())).fel).toHaveLength(1)
  })
})

describe('S1: referenser', () => {
  it('S1: en portion som pekar på en tillagning som saknas stoppas', () => {
    const data = fiktivDataForVersion(SENASTE)
    data.portion = [...(data.portion ?? []), { id: 'portion-test-trasig', tillagningId: 'finns-inte', plats: 'kyl', status: 'kommande', frystDatum: null, tinadDatum: null }]
    const r = tolkaSakerhetskopia(kopiatext(data))
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.detaljer.join(' ')).toContain('Portioner')
  })

  it('S1: en måltid som pekar på en portion som saknas stoppas, även i det planerade innehållet', () => {
    const data = fiktivDataForVersion(SENASTE)
    const maltid = data.maltid?.[1] as object
    data.maltid = [{ ...maltid, id: 'maltid-trasig', planerat: { sort: 'portion', portionId: 'finns-inte' } }]
    expect(kontrolleraTabelldata(data, nycklarForSchema(senasteVersion())).fel).toHaveLength(1)
  })

  it('S1: en tillagning vars recept saknas stoppas', () => {
    const data = fiktivDataForVersion(SENASTE)
    data.recept = (data.recept ?? []).filter((r) => (r as { id: string }).id !== 'recept-test-a')
    const fel = kontrolleraTabelldata(data, nycklarForSchema(senasteVersion())).fel
    expect(fel.map((f) => f.tabell)).toContain('tillagning')
  })

  it('S1: en bild utan recept ger bara en varning', () => {
    const data = fiktivDataForVersion(SENASTE)
    data.receptbild = [...(data.receptbild ?? []), { receptId: 'finns-inte', bild: 'data:image/webp;base64,VGVzdA==' }]
    const r = kontrolleraTabelldata(data, nycklarForSchema(senasteVersion()))
    expect(r.fel).toEqual([])
    expect(r.varningar.join(' ')).toContain('Receptbilder')
  })
})

describe('S1: kontrollen gäller också skrivfunktionen', () => {
  it('S1: återställning av en kopia utan recept skriver ingenting, inte ens en ögonblicksbild', async () => {
    const db = await nyDatabas()
    await db.recept.bulkPut(fiktivDataForVersion(SENASTE).recept as never[])
    const fore = await lasAllaTabeller(db)
    const trasig: Sakerhetskopia = { format: 'halsoapp-sakerhetskopia', version: 1, schemaversion: SENASTE, exporterad: '', data: utan(fiktivDataForVersion(SENASTE), 'recept') }
    await expect(aterstallSakerhetskopia(db, trasig)).rejects.toThrow(/Recept/)
    expect(await lasAllaTabeller(db)).toEqual(fore)
    expect(await listaOgonblicksbilder(db.name)).toEqual([])
  })

  it('S1: en skrivning som avbryts mitt i lämnar databasen orörd', async () => {
    const db = await nyDatabas()
    await db.dagslogg.put({ ...(fiktivDataForVersion(SENASTE).dagslogg?.[0] as object), datum: '2027-02-01' } as never)
    const fore = await lasAllaTabeller(db)
    const kopia = tolkaOk(kopiatext(fiktivDataForVersion(SENASTE)))
    vi.spyOn(db.table('recept'), 'bulkAdd').mockRejectedValueOnce(new Error('Avbruten skrivning (test)'))
    await expect(aterstallSakerhetskopia(db, kopia)).rejects.toThrow('Avbruten')
    expect(await lasAllaTabeller(db)).toEqual(fore)
  })

  it('S1 godkänt: komplett, äldre och bildfri kopia ger rätt resultat efter omstart', async () => {
    for (const [namn, text, forvantat] of [
      ['komplett', kopiatext(fiktivDataForVersion(SENASTE)), fiktivDataForVersion(SENASTE)],
      ['version 1', kopiatext(fiktivDataForVersion(1), 1), null],
      ['utan bilder', kopiatext(utan(fiktivDataForVersion(SENASTE), 'receptbild', 'receptminiatyr'), SENASTE, { bilder: false }), null],
    ] as const) {
      const db = await nyDatabas()
      await aterstallSakerhetskopia(db, tolkaOk(text))
      db.close()
      const igen = await oppnaDatabas(db.name, SCHEMAVERSIONER, MIGRERINGAR)
      oppna.push(igen)
      const efter = await lasAllaTabeller(igen)
      expect(efter.recept?.length, namn).toBe(2)
      expect(efter.portion?.length, namn).toBe(2)
      if (forvantat) expect(efter).toEqual(forvantat)
    }
  })
})

describe('S1: förhandsgranskningen visar vad som ersätts och vad som faller bort', () => {
  it('S1: tabeller som minskar eller töms listas med antal nu och i kopian', () => {
    const j = jamforAterstallning({ recept: 13, dagslogg: 40, pass: 0 }, { recept: 0, dagslogg: 42, pass: 3 })
    expect(j.rader).toEqual([
      { namn: 'dagslogg', nu: 40, efter: 42 },
      { namn: 'pass', nu: 0, efter: 3 },
      { namn: 'recept', nu: 13, efter: 0 },
    ])
    expect(j.fallerBort).toEqual([{ namn: 'recept', nu: 13, efter: 0 }])
  })
})

describe('S1: en ögonblicksbild kan sparas som säkerhetskopia genom samma kontroll', () => {
  it('S1: en giltig bild blir en kopia som går att återställa', async () => {
    const huvud = uniktNamn()
    const id = await sparaOgonblicksbild(huvud, { orsak: 'fore-migrering', schemaversion: 7, data: fiktivDataForVersion(7) })
    const r = await kopiaFranOgonblicksbild(huvud, id, new Date(2027, 0, 10, 12, 0))
    expect(r.ok).toBe(true)
    if (r.ok) {
      expect(JSON.parse(r.text).schemaversion).toBe(7)
      expect(tolkaSakerhetskopia(r.text).ok).toBe(true)
    }
  })

  it('S1: en skadad bild ger fel och ingen fil', async () => {
    const huvud = uniktNamn()
    const id = await sparaOgonblicksbild(huvud, { orsak: 'fore-migrering', schemaversion: 7, data: utan(fiktivDataForVersion(7), 'recept') })
    const r = await kopiaFranOgonblicksbild(huvud, id)
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.detaljer.join(' ')).toContain('Recept')
  })

  it('S1: kopian av en bild är samma text som en vanlig kopia av samma data', async () => {
    const huvud = uniktNamn()
    const data = fiktivDataForVersion(SENASTE)
    const id = await sparaOgonblicksbild(huvud, { orsak: 'fore-aterstallning', schemaversion: SENASTE, data })
    const r = await kopiaFranOgonblicksbild(huvud, id, new Date(2027, 0, 10, 12, 0))
    expect(r.ok && JSON.parse(r.text).data).toEqual(JSON.parse(tillText({ format: 'halsoapp-sakerhetskopia', version: 1, schemaversion: SENASTE, exporterad: '', data })).data)
  })
})
