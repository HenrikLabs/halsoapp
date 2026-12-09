import { describe, expect, it } from 'vitest'
import { senasteVersion } from '../db/schema'
import { sedanText, tabellnamn } from './text'

describe('sedanText', () => {
  it('beskriver hur länge sedan något hände', () => {
    expect(sedanText(null, '2027-01-10')).toBe('aldrig')
    expect(sedanText('2027-01-10T08:00:00+01:00', '2027-01-10')).toBe('i dag')
    expect(sedanText('2027-01-09T23:59:00+01:00', '2027-01-10')).toBe('i går')
    expect(sedanText('2027-01-03T12:00:00+01:00', '2027-01-10')).toBe('för 7 dagar sedan')
    expect(sedanText('skräp', '2027-01-10')).toBe('okänt')
  })
})

describe('tabellnamn', () => {
  it('har ett svenskt namn för varje tabell', () => {
    for (const namn of Object.keys(senasteVersion().tabeller)) {
      expect(tabellnamn(namn), namn).not.toBe(namn)
    }
  })
})
