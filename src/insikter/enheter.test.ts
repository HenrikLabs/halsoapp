/** Enhetstester för insikternas rena funktioner. All data är påhittad. */
import { describe, expect, it } from 'vitest'
import type { Program } from '../db/typer'
import { laggTillDagar } from '../lib/datum'
import { trendserie, viktmatningar } from '../lib/vikt'
import { fiktivDagslogg } from '../test/fiktivdata'
import { testpass, testprogram } from '../test/insiktsdata'
import { energimitt, forvantadTakt } from './band'
import { aktivitetsfaktor, mifflin, startvarde, uppstartsperioder } from './forbranning'
import { dagarTills, narText } from './insamling'
import { datakvalitetstext, jamforMedPlan, medTecken, naraGolvet, takttext } from './insikter'
import { STANDARD_INSIKTSINSTALLNINGAR, tolkaInsiktsinstallningar } from './installningar'
import { milstolpar } from './milstolpar'
import { nastaDelmal, periodtext } from './prognos'
import { intervallKring, stabiliseringslage, upptrappning } from './stabilisering'
import { linjarRegression, median, medel, robustRegression, standardavvikelse, t80, t95 } from './statistik'
import { beraknaTakt } from './takt'

describe('statistik', () => {
  it('räknar medel, standardavvikelse och regression exakt på en rak linje', () => {
    expect(medel([])).toBeNull()
    expect(medel([1, 2, 3])).toBe(2)
    expect(standardavvikelse([2, 4, 4, 4, 5, 5, 7, 9])).toBeCloseTo(2.138, 3)
    const r = linjarRegression([0, 1, 2, 3].map((x) => ({ x, y: 5 - 0.5 * x })))
    expect(r?.lutning).toBeCloseTo(-0.5)
    expect(r?.skarning).toBeCloseTo(5)
    expect(r?.seLutning).toBeCloseTo(0)
    expect(linjarRegression([{ x: 1, y: 1 }, { x: 1, y: 2 }])).toBeNull()
  })

  it('t-värdet för 80 % minskar mot 1,28', () => {
    expect(t80(1)).toBeCloseTo(3.078)
    expect(t80(11)).toBeCloseTo(1.372)
    expect(t80(500)).toBeCloseTo(1.2816)
  })
})

describe('takt', () => {
  it('kräver minst 10 vägningar och 14 dagar', () => {
    const loggar = Array.from({ length: 9 }, (_, i) => ({ datum: laggTillDagar('2027-01-01', i * 2), vikt: 90 - i * 0.1 }))
    const t = beraknaTakt(trendserie(loggar), '2027-01-21')
    expect(t).toEqual({ ok: false, vagningar: 9, spannDagar: 17, forsta: '2027-01-01' })
  })
})

describe('förbränning', () => {
  it('Mifflin–St Jeor och aktivitetsfaktor', () => {
    expect(mifflin('man', 40, 180, 90)).toBe(1830)
    expect(mifflin('kvinna', 40, 180, 90)).toBe(1664)
    expect(aktivitetsfaktor(null)).toBe(1.2)
    expect(aktivitetsfaktor(4999)).toBe(1.2)
    expect(aktivitetsfaktor(7500)).toBe(1.4)
    expect(aktivitetsfaktor(12000)).toBe(1.5)
    expect(startvarde({ kon: 'man', fodelsear: 1987, langdCm: 180 }, 90, 8000, '2027-03-01')).toBeCloseTo(1830 * 1.4)
    expect(startvarde({ kon: null, fodelsear: 1987, langdCm: 180 }, 90, 8000, '2027-03-01')).toBeNull()
  })

  it('räknar bort 14 dagar efter programstart och efter stora ändringar av energimålet', () => {
    const p: Program = {
      ...testprogram({ start: '2027-01-04', kcalMal: { min: 2000, max: 2200 } }),
      mal: [
        { id: 'a', typ: 'kcal', varde: null, min: 2000, max: 2200, fran: null, enhet: null, text: '' },
        { id: 'b', typ: 'kcal', varde: null, min: 1900, max: 2100, fran: '2027-02-01', enhet: null, text: '' },
        { id: 'c', typ: 'kcal', varde: null, min: 2300, max: 2500, fran: '2027-03-01', enhet: null, text: '' },
      ],
    }
    expect(uppstartsperioder([p])).toEqual([
      { fran: '2027-01-04', till: '2027-01-17' },
      { fran: '2027-03-01', till: '2027-03-14' },
    ])
  })
})

describe('band och plan', () => {
  it('mitten av energimålet och förväntad takt', () => {
    expect(energimitt({ min: 2000, max: 2200 })).toBe(2100)
    expect(energimitt({ min: 2000, max: null })).toBe(2000)
    expect(energimitt(null)).toBeNull()
    expect(forvantadTakt(2100, 2600)).toBeCloseTo(-0.4545, 3)
  })

  it('jämför takten med planen i rätt riktning', () => {
    expect(jamforMedPlan({ lag: -0.8, hog: -0.4 }, -0.5)).toBe('i_linje')
    expect(jamforMedPlan({ lag: -1.2, hog: -0.9 }, -0.5)).toBe('snabbare')
    expect(jamforMedPlan({ lag: -0.3, hog: -0.1 }, -0.5)).toBe('langsammare')
    expect(jamforMedPlan({ lag: 0.4, hog: 0.6 }, 0.2)).toBe('snabbare')
  })

  it('formulerar takten neutralt med tecken och intervall', () => {
    expect(medTecken(-0.62)).toBe('−0,6')
    expect(medTecken(0.24)).toBe('+0,2')
    expect(medTecken(0.01)).toBe('±0,0')
    expect(takttext({ kgPerVecka: -0.6, lag: -0.8, hog: -0.4 })).toBe('Du går ner i en takt av −0,6 kg/vecka (−0,8 till −0,4)')
    expect(takttext({ kgPerVecka: 0.02, lag: -0.2, hog: 0.2 })).toBe('Vikten är i stort sett oförändrad: ±0,0 kg/vecka (−0,2 till +0,2)')
  })

  it('datakvaliteten i en mening', () => {
    expect(datakvalitetstext({ fran: '', till: '', vagningar: 19, kompletta: 16, bortraknade: 0 })).toBe('Senaste 21 dagarna: 19 vägningar, 16 kompletta dagar.')
    expect(datakvalitetstext({ fran: '', till: '', vagningar: 1, kompletta: 1, bortraknade: 2 })).toBe('Senaste 21 dagarna: 1 vägning, 1 komplett dag, 2 dagar räknas bort.')
  })

  it('nära golvet först efter 28 dagar', () => {
    const p = testprogram({ start: '2027-01-04', kcalMal: { min: 1550, max: 1700 } })
    expect(naraGolvet(p, 1500, '2027-02-01')).toBe(true)
    expect(naraGolvet(p, 1500, '2027-01-30')).toBe(false)
    expect(naraGolvet(p, 1400, '2027-02-01')).toBe(false)
  })
})

describe('prognos', () => {
  it('nästa delmål är nästa hela 5 kg, aldrig förbi målvikten', () => {
    expect(nastaDelmal(103.2, 85)).toBe(100)
    expect(nastaDelmal(100, 85)).toBe(95)
    expect(nastaDelmal(87.4, 86)).toBe(86)
    expect(nastaDelmal(85.9, 86)).toBeNull()
    expect(nastaDelmal(92, null)).toBe(90)
  })

  it('skriver perioden med veckor och månader', () => {
    expect(periodtext('2027-03-22', '2027-04-19', '2027-01-10')).toBe('vecka 12–16 (mars–april)')
    expect(periodtext('2027-03-22', '2027-03-24', '2027-01-10')).toBe('vecka 12 (mars)')
    expect(periodtext('2027-12-20', '2028-01-17', '2027-11-01')).toBe('vecka 51–3 (december 2027–januari 2028)')
    expect(periodtext('2028-02-07', '2028-03-06', '2027-11-01')).toBe('vecka 6–10 (februari–mars 2028)')
    expect(periodtext('2027-03-22', null, '2027-01-10')).toBe('tidigast vecka 12 (mars)')
    // S1: samma ISO-vecka över årsskiftet
    expect(periodtext('2026-12-30', '2027-01-01', '2026-12-20')).toBe('vecka 53 (december 2026–januari 2027)')
  })
})

describe('stabilisering', () => {
  const p = testprogram({ start: '2027-03-01', program: { typ: 'stabilisering' }, malvikt: 85 })

  it('läget mot bandet, avrundat som det visas', () => {
    expect(stabiliseringslage(p, 85, 86.54, '2027-04-01').lage).toBe('inom')
    expect(stabiliseringslage(p, 85, 86.56, '2027-04-01').lage).toBe('over')
    expect(stabiliseringslage({ ...p, stabiliseringsbandKg: 1 }, 85, 83.9, '2027-04-01').lage).toBe('under')
    expect(stabiliseringslage(p, 85, 85, '2027-03-14').iUppstart).toBe(true)
    expect(stabiliseringslage(p, 85, 85, '2027-03-15').iUppstart).toBe(false)
  })

  it('trappar upp energin med 150 kcal i veckan mot förbränningen', () => {
    expect(upptrappning({ min: 1900, max: 2100 }, 2400, '2027-03-01')).toEqual([
      { fran: '2027-03-01', kcal: { min: 2050, max: 2250 } },
      { fran: '2027-03-08', kcal: { min: 2200, max: 2400 } },
      { fran: '2027-03-15', kcal: { min: 2300, max: 2500 } },
    ])
  })

  it('högst 4 steg, sista steget är förbränningen och aldrig över den', () => {
    const steg = upptrappning({ min: 1700, max: 1900 }, 2643, '2027-03-01')
    expect(steg).toHaveLength(4)
    expect(steg.at(-1)?.kcal).toEqual({ min: 2540, max: 2740 })
    for (const s of steg) expect(energimitt(s.kcal)).toBeLessThanOrEqual(2640)
    expect(steg.map((s) => s.fran)).toEqual(['2027-03-01', '2027-03-08', '2027-03-15', '2027-03-22'])
  })

  it('ett steg när målet redan ligger nära, eller utan mål', () => {
    expect(upptrappning({ min: 2400, max: 2600 }, 2560, '2027-03-01')).toEqual([{ fran: '2027-03-01', kcal: { min: 2460, max: 2660 } }])
    expect(upptrappning(null, 2555, '2027-03-01')).toEqual([{ fran: '2027-03-01', kcal: { min: 2460, max: 2660 } }])
    expect(intervallKring(2000, { min: null, max: 2100 })).toEqual({ min: null, max: 2000 })
  })
})

describe('insamling', () => {
  it('ungefär när, utan att gissa', () => {
    expect(narText(null)).toBeNull()
    expect(narText(0.4)).toBe('i morgon')
    expect(narText(5)).toBe('om cirka 5 dagar')
    expect(narText(20)).toBe('om cirka 3 veckor')
    expect(dagarTills(4, 7)).toBe(8)
    expect(dagarTills(4, 0)).toBeNull()
    expect(dagarTills(0, 0)).toBe(0)
    expect(dagarTills(7, 3, 5)).toBeCloseTo(11.67, 1)
  })
})

describe('milstolpar', () => {
  it('vikt under ny hel 5 kg, målvikten, kontinuitet och längsta pass', () => {
    const loggar = Array.from({ length: 120 }, (_, i) => fiktivDagslogg(laggTillDagar('2027-01-01', i), 101 - i * 0.12, null))
    const pass = [10, 20, 30, 25, 40].map((min, i) => testpass(laggTillDagar('2027-01-05', i * 7), min))
    const m = milstolpar({ serie: trendserie(viktmatningar(loggar)), malvikt: 90, dagsloggar: loggar, pass, tester: [] }, '2027-04-30')
    const texter = m.map((x) => x.text)
    expect(texter).toContain('Trenden är under 100 kg för första gången.')
    expect(texter).toContain('Trenden är under 95 kg för första gången.')
    expect(texter).toContain('Trenden har nått målvikten 90,0 kg.')
    expect(texter).toContain('Vikt registrerad 30 dagar totalt.')
    expect(texter).toContain('Vikt registrerad 100 dagar totalt.')
    expect(texter).toContain('Nytt längsta pass: 40 min promenad.')
    expect(texter.filter((t) => t.startsWith('Nytt längsta'))).toHaveLength(1)
    expect((m[0]?.datum ?? '') >= (m.at(-1)?.datum ?? '')).toBe(true)
  })

  it('bästa stegvecka och förbättrat test', () => {
    const loggar = Array.from({ length: 35 }, (_, i) => fiktivDagslogg(laggTillDagar('2027-01-04', i), null, i < 28 ? 6000 : 8000))
    const tester = [
      { id: 't1', datum: '2027-01-05', typ: 'planka' as const, namn: 'Planka', varde: 60, enhet: 's', skapad: '', andrad: '' },
      { id: 't2', datum: '2027-02-05', typ: 'planka' as const, namn: 'Planka', varde: 75, enhet: 's', skapad: '', andrad: '' },
    ]
    const m = milstolpar({ serie: [], malvikt: null, dagsloggar: loggar, pass: [], tester }, '2027-02-28')
    expect(m.map((x) => x.text)).toEqual([
      'Nytt bästa stegsnitt för en vecka: 8 000 steg per dag (vecka 5).',
      'Nytt bästa resultat: Planka 75 s (tidigare 60).',
    ].map((t) => t.replace('8 000', '8 000')))
  })
})

describe('inställningar', () => {
  it('tolkar och faller tillbaka på förval', () => {
    expect(tolkaInsiktsinstallningar(undefined)).toEqual(STANDARD_INSIKTSINSTALLNINGAR)
    expect(tolkaInsiktsinstallningar({ golvKcal: 1700, milstolpar: false })).toEqual({ golvKcal: 1700, milstolpar: false })
    expect(tolkaInsiktsinstallningar({ golvKcal: 50 })).toEqual(STANDARD_INSIKTSINSTALLNINGAR)
  })
})

describe('robust regression', () => {
  const linje = Array.from({ length: 15 }, (_, x) => ({ x, y: 95 - 0.05 * x + (x % 2 ? 0.1 : -0.1) }))

  it('utan avvikare blir den samma som en vanlig regression', () => {
    const r = robustRegression(linje)
    expect(r?.uteslutna).toBe(0)
    expect(r?.lutning).toBeCloseTo(linjarRegression(linje)?.lutning ?? NaN, 10)
  })

  it('en enstaka vägning +3 kg tas bort och påverkar inte lutningen', () => {
    const med = linje.map((p) => (p.x === 12 ? { ...p, y: p.y + 3 } : p))
    const r = robustRegression(med)
    expect(r?.uteslutna).toBe(1)
    expect(r?.lutning).toBeCloseTo(-0.05, 2)
    expect(Math.abs((linjarRegression(med)?.lutning ?? 0) + 0.05)).toBeGreaterThan(0.02)
  })

  it('median och t-värden för 95 %', () => {
    expect(median([3, 1, 2])).toBe(2)
    expect(median([4, 1, 3, 2])).toBe(2.5)
    expect(median([])).toBeNull()
    expect(t95(10)).toBe(2.228)
    expect(t95(11)).toBe(2.228)
    expect(t95(500)).toBe(1.96)
    expect(t95(10)).toBeGreaterThan(t80(10))
  })
})
