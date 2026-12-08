import { describe, expect, it } from 'vitest'
import { hashForVy, vyFranHash } from './navigering'

describe('vyFranHash', () => {
  it('läser vyn ur adressen', () => {
    expect(vyFranHash('#/vecka')).toBe('vecka')
    expect(vyFranHash('#/installningar')).toBe('installningar')
    expect(vyFranHash('#recept')).toBe('recept')
    expect(vyFranHash('#/handla/extra?x=1')).toBe('handla')
  })

  it('går till Idag för tom eller okänd adress', () => {
    expect(vyFranHash('')).toBe('idag')
    expect(vyFranHash('#/finns-inte')).toBe('idag')
  })

  it('bygger adressen', () => {
    expect(hashForVy('utveckling')).toBe('#/utveckling')
  })
})
