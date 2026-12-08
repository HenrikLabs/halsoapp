import { describe, expect, it } from 'vitest'
import { trendserie } from '../lib/vikt'
import { trendsegment, xposition, yskala } from './viktgrafSkala'

describe('yskala', () => {
  it('ger minst 2 kg spann kring jämna värden', () => {
    expect(yskala([80, 80.2])).toEqual({ min: 79, max: 81.5, steg: 0.5 })
  })
  it('jämna steg för större spann', () => {
    const s = yskala([71.3, 84.9])!
    expect(s.steg).toBe(2)
    expect(s.min).toBe(70)
    expect(s.max).toBe(86)
  })
  it('inga värden ger ingen skala', () => {
    expect(yskala([])).toBeNull()
  })
})

describe('trendsegment', () => {
  it('bryter linjen vid luckor över 7 dagar', () => {
    const serie = trendserie([
      { datum: '2027-01-01', vikt: 80 },
      { datum: '2027-01-05', vikt: 80 },
      { datum: '2027-01-20', vikt: 79 },
      { datum: '2027-01-21', vikt: 79 },
    ])
    expect(trendsegment(serie).map((s) => s.length)).toEqual([2, 2])
  })
})

describe('xposition', () => {
  it('placerar datum proportionellt', () => {
    expect(xposition('2027-01-01', '2027-01-01', '2027-01-11')).toBe(0)
    expect(xposition('2027-01-06', '2027-01-01', '2027-01-11')).toBe(0.5)
  })
})
