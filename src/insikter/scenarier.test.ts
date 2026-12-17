/**
 * Testscenarier med syntetiska data (INSIKTER 7). All data är påhittad.
 * Energibalansen är konsekvent: verklig förbränning 2 600 kcal/dag, 7 700 kcal per kg.
 */
import { describe, expect, it } from 'vitest'
import { laggTillDagar } from '../lib/datum'
import { byggUnderlag, jamn, testmidja, testtagg, type Scenario } from '../test/insiktsdata'
import { beraknaInsikter } from './insikter'
import { bedomPlata, dagarMedNoll } from './plata'
import { beraknaRaTakt, beraknaTakt } from './takt'
import { byggDagdata } from './dagdata'
import { dataskattning } from './forbranning'
import { rapportinsikter } from '../rapport/insikter'
import { trendserie, viktmatningar } from '../lib/vikt'

const START = '2027-01-04'
const DAGAR = 70
const IDAG = laggTillDagar(START, DAGAR - 1)
const TDEE = 2600
const INTAG = 2100
const KG_PER_VECKA = ((INTAG - TDEE) / 7700) * 7 // ≈ −0,45

const bas: Scenario = {
  start: START,
  dagar: DAGAR,
  vikt: jamn(100, KG_PER_VECKA),
  intag: () => INTAG,
  steg: () => 7000,
  foljsamhet: () => 'ja',
  kcalMal: { min: 2000, max: 2200 },
  proteinMal: { min: 140, max: null },
  malvikt: 85,
}

describe('scenario: jämn nedgång', () => {
  const i = beraknaInsikter(byggUnderlag(bas), IDAG)

  it('ger takten med intervall', () => {
    if (!i.takt.ok) throw new Error('takten saknas')
    expect(i.takt.kgPerVecka).toBeCloseTo(KG_PER_VECKA, 0)
    expect(Math.abs(i.takt.kgPerVecka - KG_PER_VECKA)).toBeLessThan(0.15)
    expect(i.takt.lag).toBeLessThan(i.takt.kgPerVecka)
    expect(i.takt.hog).toBeGreaterThan(i.takt.kgPerVecka)
    expect(i.takt.procentPerVecka).toBeLessThan(0)
  })

  it('uppskattar förbränningen nära den verkliga', () => {
    expect(i.forbranning).not.toBeNull()
    expect(Math.abs((i.forbranning?.kcal ?? 0) - TDEE)).toBeLessThan(200)
    expect(i.forbranning?.kalla).toBe('blandad')
  })

  it('ligger i linje med planen och får ett band', () => {
    expect(i.planjamforelse).toBe('i_linje')
    expect(i.status).toMatch(/^Du går ner i en takt av −0,\d kg\/vecka \(−\d,\d till −\d,\d\), i linje med planen\.$/)
    expect(i.band.length).toBeGreaterThan(20)
    expect(i.band.some((p) => p.prognos)).toBe(true)
  })

  it('ger en prognos till nästa delmål och ingen platå', () => {
    expect(i.prognos?.sort).toBe('visas')
    if (i.prognos?.sort === 'visas') expect(i.prognos.delmal).toBe(95)
    expect(i.plata?.sort).toBe('ingen')
    expect(i.insamling.filter((r) => !r.klar && r.id !== 'milstolpe')).toEqual([])
  })
})

describe('scenario: snabb vattennedgång de första två veckorna', () => {
  // 2 kg vatten försvinner de första 14 dagarna utöver den verkliga nedgången.
  const vatten = (d: number) => (d < 14 ? -2 * (d / 14) : -2)
  const i = beraknaInsikter(byggUnderlag({ ...bas, vikt: (d) => jamn(100, KG_PER_VECKA)(d) + vatten(d) }), IDAG)

  it('förbränningen påverkas inte, eftersom de första 14 dagarna räknas bort', () => {
    expect(Math.abs((i.forbranning?.kcal ?? 0) - TDEE)).toBeLessThan(200)
  })
})

describe('scenario: platå', () => {
  const plattVikt = () => 95
  it('med god data blir det en platå', () => {
    const i = beraknaInsikter(byggUnderlag({ ...bas, vikt: plattVikt, intag: () => TDEE, brus: 0.3 }), IDAG)
    expect(i.plata?.sort).toBe('plata')
  })

  it('med dålig data blir det osäkert underlag, med vad som saknas', () => {
    const i = beraknaInsikter(
      byggUnderlag({ ...bas, vikt: plattVikt, intag: (d) => (d % 3 === 0 ? TDEE : null), foljsamhet: () => null, brus: 0.3 }),
      IDAG,
    )
    expect(i.plata?.sort).toBe('osakert')
    if (i.plata?.sort === 'osakert') {
      expect(i.plata.saknas.join(' ')).toMatch(/kompletta/)
      expect(i.plata.saknas.join(' ')).toMatch(/följsamheten/)
    }
  })

  it('säger att midjan minskat', () => {
    const i = beraknaInsikter(
      byggUnderlag({ ...bas, vikt: plattVikt, intag: () => TDEE, brus: 0.3, kroppsmatt: [testmidja(laggTillDagar(IDAG, -30), 98), testmidja(IDAG, 96)] }),
      IDAG,
    )
    expect(i.plata?.sort).toBe('plata')
    if (i.plata?.sort === 'plata') expect(i.plata.midjaMinskadCm).toBeCloseTo(2)
  })

  it('kräver att intervallet innehållit 0 i 7 dagar: 6 dagar räcker inte', () => {
    // Nedgång i sex veckor, sedan stilla.
    const s: Scenario = { ...bas, dagar: 100, brus: 0.2, intag: () => TDEE, vikt: (d) => (d < 42 ? 100 - 0.1 * d : 100 - 4.2) }
    const u = byggUnderlag(s)
    const i = beraknaInsikter(u, laggTillDagar(START, 99))
    const sexDagar = Array.from({ length: 58 }, (_, k) => laggTillDagar(START, 42 + k)).find((d) => dagarMedNoll(i.serie, d) === 6)
    expect(sexDagar).toBeDefined()
    if (!sexDagar) return
    const sjunde = laggTillDagar(sexDagar, 1)
    const p = { serie: i.serie, dagdata: i.dagdata, foljsamhet: i.foljsamhet, kroppsmatt: [] }
    expect(bedomPlata(p, sexDagar).sort).toBe('ingen')
    expect(dagarMedNoll(i.serie, sjunde)).toBe(7)
    expect(bedomPlata(p, sjunde).sort).toBe('plata')
  })
})

describe('scenario: platå efter nedgång – hur snabbt den syns', () => {
  // Sex veckor med −0,7 kg/vecka, sedan stilla. Platån räknas på de enskilda vägningarna.
  const dagarTillPlata = (fro: number) => {
    const s: Scenario = { ...bas, fro, dagar: 110, brus: 0.2, intag: () => TDEE, vikt: (d) => (d < 42 ? 100 - 0.1 * d : 100 - 4.2) }
    const i = beraknaInsikter(byggUnderlag(s), laggTillDagar(START, 109))
    const p = { serie: i.serie, dagdata: i.dagdata, foljsamhet: i.foljsamhet, kroppsmatt: [] }
    for (let k = 0; k < 68; k++) if (bedomPlata(p, laggTillDagar(START, 42 + k)).sort === 'plata') return k
    return Infinity
  }

  it('syns efter cirka 3–4 veckor (förut cirka 5–6 veckor med trendvikten)', () => {
    const dagar = [1, 2, 3, 4, 5].map(dagarTillPlata).sort((a, b) => a - b)
    expect(dagar[2]).toBeGreaterThanOrEqual(19)
    expect(dagar[2]).toBeLessThanOrEqual(28)
    expect(dagar.at(-1)).toBeLessThanOrEqual(31)
  })

  it('en enstaka avvikande vägning bryter inte platån', () => {
    const avvikare = 60
    const s: Scenario = { ...bas, vikt: (d) => (d === avvikare ? 97.5 : 95), intag: () => TDEE, brus: 0.3 }
    const i = beraknaInsikter(byggUnderlag(s), IDAG)
    expect(i.serie.some((p) => p.datum === laggTillDagar(START, avvikare))).toBe(true)
    expect(i.plata?.sort).toBe('plata')
    expect(dagarMedNoll(i.serie, IDAG)).toBeGreaterThanOrEqual(7)
    const t = beraknaRaTakt(i.serie, IDAG)
    expect(t.ok && t.uteslutna).toBe(1)
  })

  it('en långsam men verklig nedgång (−0,25 kg/vecka) blir ingen platå', () => {
    for (const fro of [1, 2, 3]) {
      const i = beraknaInsikter(byggUnderlag({ ...bas, fro, vikt: jamn(100, -0.25), brus: 0.2, intag: () => TDEE - 275 }), IDAG)
      expect(i.plata?.sort).toBe('ingen')
    }
  })
})

describe('scenario: systematiskt för lågt registrerat intag', () => {
  // Verkligt intag 2 100, men bara 80 % registreras.
  const i = beraknaInsikter(
    byggUnderlag({ ...bas, intag: () => INTAG * 0.8, kcalMal: { min: 1600, max: 1760 }, profil: null }),
    IDAG,
  )

  it('förbränningen blir konsekvent lägre – förbränning enligt den egna bokföringen', () => {
    const bokford = TDEE - INTAG * 0.2
    expect(Math.abs((i.forbranning?.kcal ?? 0) - bokford)).toBeLessThan(220)
    expect(i.forbranning?.kcal ?? Infinity).toBeLessThan(TDEE - 200)
  })

  it('takten och jämförelsen med planen stämmer ändå', () => {
    expect(i.planjamforelse).toBe('i_linje')
  })
})

describe('scenario: sjukdagar som räknas bort', () => {
  // Fem sjukdagar med svullnad (+1,5 kg) och högt intag. De ska inte påverka analysen.
  const sjuk = (d: number) => d >= 50 && d <= 54
  const utan = beraknaInsikter(byggUnderlag(bas), IDAG)
  const med = beraknaInsikter(
    byggUnderlag({
      ...bas,
      vikt: (d) => jamn(100, KG_PER_VECKA)(d) + (sjuk(d) ? 1.5 : 0),
      intag: (d) => (sjuk(d) ? 3200 : INTAG),
      taggar: [testtagg('sjuk', laggTillDagar(START, 50), laggTillDagar(START, 54))],
    }),
    IDAG,
  )

  it('takten och förbränningen blir nästan desamma', () => {
    if (!utan.takt.ok || !med.takt.ok) throw new Error('takten saknas')
    expect(Math.abs(med.takt.kgPerVecka - utan.takt.kgPerVecka)).toBeLessThan(0.1)
    expect(Math.abs((med.forbranning?.kcal ?? 0) - (utan.forbranning?.kcal ?? 0))).toBeLessThan(60)
    expect(med.datakvalitet.bortraknade).toBe(5)
  })
})

describe('scenario: luckor i vägningarna', () => {
  it('varannan dag räcker för takten', () => {
    const i = beraknaInsikter(byggUnderlag({ ...bas, vikt: (d) => (d % 2 === 0 ? jamn(100, KG_PER_VECKA)(d) : null) }), IDAG)
    expect(i.takt.ok).toBe(true)
  })

  it('en lång lucka ger ”för lite data” med antalet vägningar och ungefär när', () => {
    // Inga vägningar dag 49–63, sedan varje dag (6 i 21-dagarsfönstret).
    const i = beraknaInsikter(byggUnderlag({ ...bas, vikt: (d) => (d >= 49 && d < 64 ? null : jamn(100, KG_PER_VECKA)(d)) }), IDAG)
    expect(i.takt.ok).toBe(false)
    expect(i.status).toBe('Insikterna byggs upp.')
    const rad = i.insamling.find((r) => r.id === 'takt')
    expect(rad?.framsteg).toBe('6 av 10 vägningar')
    expect(rad?.nar).toMatch(/^om cirka \d+ dagar$|^i morgon$/)
  })

  it('utan några vägningar gissas ingen tid', () => {
    const i = beraknaInsikter(byggUnderlag({ ...bas, dagar: 10, vikt: () => null }), laggTillDagar(START, 9))
    expect(i.insamling.find((r) => r.id === 'takt')?.nar).toBe('när vikt registreras')
  })
})

describe('scenario: stabilisering', () => {
  const stab = (vikt: number, idag = IDAG): ReturnType<typeof beraknaInsikter> =>
    beraknaInsikter(
      byggUnderlag({ ...bas, vikt: () => vikt, intag: () => TDEE, program: { typ: 'stabilisering' }, malvikt: 85, kcalMal: { min: 2500, max: 2700 } }),
      idag,
    )

  it('inom bandet', () => {
    const i = stab(85.6)
    expect(i.stabilisering?.lage).toBe('inom')
    expect(i.status).toMatch(/ligger inom bandet 83,5–86,5 kg/)
  })

  it('under och över bandet', () => {
    expect(stab(83).stabilisering?.lage).toBe('under')
    expect(stab(87.2).stabilisering?.lage).toBe('over')
  })

  it('de första 14 dagarna följs bandet inte upp', () => {
    const i = stab(87.2, laggTillDagar(START, 10))
    expect(i.stabilisering?.iUppstart).toBe(true)
    expect(i.status).toMatch(/följs upp från 18 januari 2027/)
  })

  it('ger ingen prognos eller platå', () => {
    const i = stab(85)
    expect(i.prognos).toBeNull()
    expect(i.plata).toBeNull()
  })
})

describe('observationer i början', () => {
  it('visas inte förrän det finns 29 dagars historik', () => {
    const s = { start: '2027-01-04', dagar: 10, vikt: (d: number) => 100 - d * 0.05, steg: () => 7000 }
    expect(beraknaInsikter(byggUnderlag(s), '2027-01-13').observationer).toEqual([])
  })
})

describe('observationer som tal', () => {
  it('ger samma jämförelse som tal: förut, nu och enhet', () => {
    // Stegen sjunker från 9 000 till 6 000 per dag de senaste 14 dagarna.
    const s = { ...bas, steg: (d: number) => (d >= DAGAR - 15 ? 6000 : 9000) }
    const steg = beraknaInsikter(byggUnderlag(s), IDAG).observationer.find((o) => o.id === 'steg')
    expect(steg?.jamforelse).toEqual({ namn: 'Steg per dag', fore: 9000, nu: 6000, foreText: '9 000', nuText: '6 000', enhet: 'steg' })
    expect(steg?.text).toContain('9 000 → 6 000')
  })
})

/* D2: helt likadana observationer bevisar inte perfekt precision. Påhittad profil: exakt 90 kg och 2 200 kcal varje dag. */
describe('D2: konstant vikt och konstant intag', () => {
  const konstant: Scenario = { ...bas, vikt: () => 90, brus: 0, intag: () => 2200, malvikt: 85 }

  /** Alla tal i ett värde (även inuti objekt och listor) – för att hitta NaN och oändligt. */
  const allaTal = (v: unknown): number[] =>
    typeof v === 'number' ? [v] : Array.isArray(v) ? v.flatMap(allaTal) : v !== null && typeof v === 'object' ? Object.values(v).flatMap(allaTal) : []

  for (const [namn, profil] of [['med profil', undefined], ['utan profil', null]] as const) {
    it(`D2: alla tal är ändliga och förbränningen har ett intervall med bredd (${namn})`, () => {
      const i = beraknaInsikter(byggUnderlag({ ...konstant, profil }), IDAG)
      const tal = allaTal({ f: i.forbranning, s: i.forbranningsserie, b: i.band, p: i.prognos, t: i.takt, v: i.forvantadTakt })
      expect(tal.length).toBeGreaterThan(0)
      expect(tal.filter((x) => !Number.isFinite(x))).toEqual([])
      expect(i.forbranning).not.toBeNull()
      expect((i.forbranning?.hog ?? 0) - (i.forbranning?.lag ?? 0)).toBeGreaterThan(100)
      const rapport = rapportinsikter(i, [], laggTillDagar(IDAG, -6), IDAG).join('\n')
      expect(`${i.status}\n${rapport}`).not.toMatch(/NaN|Infinity|undefined/)
    })
  }

  it('D2: förbränningen från data får aldrig en spridning under golvet', () => {
    const u = byggUnderlag(konstant)
    const dagdata = byggDagdata({ lage: u.lage, dagsloggar: u.dagsloggar, taggar: u.taggar, regler: u.regler }, START, IDAG, IDAG)
    const d = dataskattning(dagdata, trendserie(viktmatningar(u.dagsloggar)), IDAG, [])
    expect(d?.kcal).toBe(2200)
    expect(d?.sd).toBeGreaterThanOrEqual(50)
  })

  it('D2: takten har ett intervall med bredd, men platån hittas fortfarande', () => {
    const i = beraknaInsikter(byggUnderlag(konstant), IDAG)
    if (!i.takt.ok) throw new Error('takten saknas')
    expect(i.takt.kgPerVecka).toBe(0)
    expect(i.takt.hog - i.takt.lag).toBeGreaterThan(0.1)
    expect(i.status).not.toContain('±0,0 till ±0,0')
    const ra = beraknaRaTakt(i.serie, IDAG)
    expect(ra.ok && ra.hog - ra.lag > 0.1).toBe(true)
    expect(i.plata?.sort).toBe('plata')
  })

  it('D2: golvet ändrar inte takten när vägningarna varierar som vanligt', () => {
    const i = beraknaInsikter(byggUnderlag(bas), IDAG)
    const t = beraknaTakt(i.serie, IDAG)
    if (!t.ok) throw new Error('takten saknas')
    expect(t.hog - t.lag).toBeGreaterThan(0.2)
  })
})
