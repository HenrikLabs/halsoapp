import { describe, expect, it } from 'vitest'
import { valideraBand, valideraGolv, valideraMalvikt, valideraProfil, valideraProgram } from './onboardingValidering'

describe('valideraProfil', () => {
  it('tomma fält är okända, inte noll', () => {
    expect(valideraProfil('', '', 2027)).toEqual({ ok: true, varde: { langdCm: null, fodelsear: null } })
  })

  it('godtar komma i längden', () => {
    expect(valideraProfil('175,5', '1980', 2027)).toEqual({ ok: true, varde: { langdCm: 175.5, fodelsear: 1980 } })
  })

  it('avvisar orimliga värden', () => {
    expect(valideraProfil('1,75', '', 2027).ok).toBe(false)
    expect(valideraProfil('abc', '', 2027).ok).toBe(false)
    expect(valideraProfil('', '80', 2027).ok).toBe(false)
    expect(valideraProfil('', '2030', 2027).ok).toBe(false)
  })
})

describe('valideraProgram', () => {
  it('tomt namn betyder inget program', () => {
    expect(valideraProgram('  ', '2027-01-11', '')).toEqual({ ok: true, varde: null })
  })

  it('slutdag är frivillig (tills vidare)', () => {
    expect(valideraProgram(' Vår ', '2027-01-11', '')).toEqual({
      ok: true,
      varde: { namn: 'Vår', startdatum: '2027-01-11', slutdatum: null },
    })
  })

  it('avvisar slutdag före startdag', () => {
    expect(valideraProgram('Vår', '2027-01-11', '2027-01-10').ok).toBe(false)
  })
})

describe('målvikt, band och golv', () => {
  it('målvikt i kilo med komma eller punkt, tomt = ingen', () => {
    expect(valideraMalvikt('82,5')).toEqual({ ok: true, varde: 82.5 })
    expect(valideraMalvikt('82.54')).toEqual({ ok: true, varde: 82.5 })
    expect(valideraMalvikt('')).toEqual({ ok: true, varde: null })
    expect(valideraMalvikt('8').ok).toBe(false)
  })

  it('stabiliseringsbandet mellan 0,5 och 5 kg', () => {
    expect(valideraBand('1,5')).toEqual({ ok: true, varde: 1.5 })
    expect(valideraBand('')).toEqual({ ok: true, varde: null })
    expect(valideraBand('0,2').ok).toBe(false)
  })

  it('golvet är ett heltal inom gränserna', () => {
    expect(valideraGolv('1600', 1500, 4000)).toEqual({ ok: true, varde: 1600 })
    expect(valideraGolv('', 1500, 4000).ok).toBe(false)
    expect(valideraGolv('1400', 1500, 4000)).toEqual({ ok: false, fel: 'Golvet ska vara ett heltal mellan 1\u00a0500 och 4\u00a0000 kcal.' })
    expect(valideraGolv('1500,5', 1500, 4000).ok).toBe(false)
  })
})
