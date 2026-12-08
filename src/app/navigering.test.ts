import { describe, expect, it } from 'vitest'
import { hashForVy, undervagFranHash, vyFranHash } from './navigering'

describe('vyFranHash', () => {
  it('läser vyn ur adressen', () => {
    expect(vyFranHash('#/vecka')).toBe('vecka')
    expect(vyFranHash('#/installningar')).toBe('installningar')
    expect(vyFranHash('#/importera')).toBe('importera')
    expect(vyFranHash('#recept')).toBe('recept')
    expect(vyFranHash('#/handla/extra?x=1')).toBe('handla')
  })

  it('går till Idag för tom eller okänd adress', () => {
    expect(vyFranHash('')).toBe('idag')
    expect(vyFranHash('#/finns-inte')).toBe('idag')
  })

  it('bygger adressen', () => {
    expect(hashForVy('utveckling')).toBe('#/utveckling')
    expect(hashForVy('recept', 'a b', 'laga')).toBe('#/recept/a%20b/laga')
  })
})

describe('undervagFranHash', () => {
  it('läser undersidan', () => {
    expect(undervagFranHash('#/recept')).toEqual([])
    expect(undervagFranHash('#/recept/abc-123/laga')).toEqual(['abc-123', 'laga'])
    expect(undervagFranHash(hashForVy('recept', 'a b'))).toEqual(['a b'])
    expect(undervagFranHash('#/finns-inte/abc')).toEqual([])
  })
})
