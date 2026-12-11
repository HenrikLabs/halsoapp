import { describe, expect, it } from 'vitest'
import { laggTillDagar } from './datum'
import { forandringstext, medelvikt, stegmedel, sjudagarsmedel, trendforandring, trendserie, trendVid, veckomedel, veckotabell, viktmatningar } from './vikt'

// Påhittade vikter.
const m = (datum: string, vikt: number) => ({ datum, vikt })

describe('trendserie', () => {
  it('första mätningen startar trenden', () => {
    expect(trendserie([m('2027-01-01', 80)])).toEqual([{ datum: '2027-01-01', vikt: 80, trend: 80 }])
  })

  it('en dag senare väger nya mätningen 10 %', () => {
    const s = trendserie([m('2027-01-01', 80), m('2027-01-02', 81)])
    expect(s[1]?.trend).toBeCloseTo(80.1, 10)
  })

  it('en lucka på 5 dagar ger samma resultat som (1 − 0,9^5)', () => {
    const s = trendserie([m('2027-01-01', 80), m('2027-01-06', 79)])
    expect(s[1]?.trend).toBeCloseTo(80 - (1 - 0.9 ** 5), 10)
    expect(s).toHaveLength(2) // inga påhittade punkter för dagarna emellan
  })

  it('efter en lång lucka (30 dagar) väger nya mätningen nästan helt', () => {
    const s = trendserie([m('2027-01-01', 80), m('2027-01-31', 76)])
    expect(s[1]?.trend).toBeCloseTo(80 - 4 * (1 - 0.9 ** 30), 10)
    expect(s[1]!.trend).toBeLessThan(76.3)
  })

  it('en lucka motsvarar inte att samma vikt mätts varje dag, men hamnar nära', () => {
    const daglig = trendserie(
      Array.from({ length: 6 }, (_, i) => m(laggTillDagar('2027-01-01', i), i === 0 ? 80 : 79)),
    ).at(-1)!.trend
    const lucka = trendserie([m('2027-01-01', 80), m('2027-01-06', 79)]).at(-1)!.trend
    expect(lucka).toBeCloseTo(80 - (1 - 0.9 ** 5), 10)
    expect(Math.abs(daglig - lucka)).toBeLessThan(0.1)
  })

  it('jämn vikt ger jämn trend', () => {
    const s = trendserie(Array.from({ length: 10 }, (_, i) => m(laggTillDagar('2027-01-01', i), 80)))
    expect(s.every((p) => p.trend === 80)).toBe(true)
  })

  it('sorterar osorterad indata och hoppar över saknade vikter', () => {
    const s = trendserie(
      viktmatningar([
        { datum: '2027-01-03', vikt: 79 },
        { datum: '2027-01-02', vikt: null },
        { datum: '2027-01-01', vikt: 80 },
      ]),
    )
    expect(s.map((p) => p.datum)).toEqual(['2027-01-01', '2027-01-03'])
  })

  it('räknar dagar rätt över sommartidsövergången', () => {
    const s = trendserie([m('2027-03-27', 80), m('2027-03-29', 79)])
    expect(s[1]?.trend).toBeCloseTo(80 - (1 - 0.9 ** 2), 10)
  })

  it('tom indata ger tom serie', () => {
    expect(trendserie([])).toEqual([])
  })
})

describe('trendVid', () => {
  const s = trendserie([m('2027-01-01', 80), m('2027-01-05', 79)])
  it('ger senaste trenden på eller före datumet', () => {
    expect(trendVid(s, '2027-01-04')).toBe(80)
    expect(trendVid(s, '2027-01-05')).toBe(s[1]?.trend)
  })
  it('ger null före första mätningen', () => {
    expect(trendVid(s, '2026-12-31')).toBeNull()
  })
})

describe('medelvärden', () => {
  const matningar = [m('2027-01-04', 80), m('2027-01-06', 79), m('2027-01-10', 78), m('2027-01-11', 77)]

  it('7-dagarsmedel räknar bara uppmätta dagar och visar antal', () => {
    expect(sjudagarsmedel(matningar, '2027-01-10')).toEqual({ medel: 79, antal: 3 })
  })

  it('veckomedel för en ISO-vecka (måndag–söndag)', () => {
    expect(veckomedel(matningar, '2027-01-04')).toEqual({ medel: 79, antal: 3 })
    expect(veckomedel(matningar, '2027-01-11')).toEqual({ medel: 77, antal: 1 })
  })

  it('utan mätningar är medlet okänt, inte 0', () => {
    expect(medelvikt(matningar, '2027-02-01', '2027-02-07')).toEqual({ medel: null, antal: 0 })
  })
})

describe('trendforandring', () => {
  const s = trendserie([m('2027-01-01', 80), m('2027-01-08', 79), m('2027-01-15', 78)])

  it('förändring mellan två datum', () => {
    expect(trendforandring(s, '2027-01-08', '2027-01-15')).toBeCloseTo(s[2]!.trend - s[1]!.trend, 10)
  })

  it('startar vid första mätningen om ingen finns före startdatumet', () => {
    expect(trendforandring(s, '2026-12-01', '2027-01-15')).toBeCloseTo(s[2]!.trend - 80, 10)
  })

  it('null när det bara finns en mätning i perioden', () => {
    expect(trendforandring(s, '2027-01-15', '2027-01-20')).toBeNull()
    expect(trendforandring([], '2027-01-01', '2027-01-20')).toBeNull()
  })
})

describe('forandringstext', () => {
  it('visar tecken och en decimal', () => {
    expect(forandringstext(-0.34)).toBe('−0,3 kg')
    expect(forandringstext(0.25)).toBe('+0,3 kg')
    expect(forandringstext(0.04)).toBe('±0,0 kg')
  })
})

describe('stegmedel', () => {
  it('räknar bara dagar med kända steg', () => {
    const dagar = [
      { datum: '2027-01-04', steg: 6000 },
      { datum: '2027-01-05', steg: null },
      { datum: '2027-01-06', steg: 8000 },
    ]
    expect(stegmedel(dagar, '2027-01-04', '2027-01-10')).toEqual({ medel: 7000, antal: 2 })
    expect(stegmedel(dagar, '2027-01-11', '2027-01-17')).toEqual({ medel: null, antal: 0 })
  })
})

describe('veckotabell', () => {
  // Måndagar 2027-01-04 och 2027-01-11. Påhittade vikter.
  const matningar = [m('2027-01-04', 80), m('2027-01-06', 82), m('2027-01-11', 80), m('2027-01-12', 80)]

  it('ger medel, ändring mot veckan före och vägningar av dagar som varit', () => {
    const [nu, fore] = veckotabell(matningar, ['2027-01-11', '2027-01-04'], '2027-01-13')
    expect(nu).toEqual({ mandag: '2027-01-11', medel: 80, andring: -1, antal: 2, av: 3 })
    expect(fore).toEqual({ mandag: '2027-01-04', medel: 81, andring: null, antal: 2, av: 7 })
  })

  it('vecka utan vägning har okänt medel och okänd ändring, inte noll', () => {
    const [rad] = veckotabell(matningar, ['2027-01-18'], '2027-01-20')
    expect(rad).toEqual({ mandag: '2027-01-18', medel: null, andring: null, antal: 0, av: 3 })
  })
})
