import { describe, expect, it } from 'vitest'
import { valideraProfil, valideraProgram } from './onboardingValidering'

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
