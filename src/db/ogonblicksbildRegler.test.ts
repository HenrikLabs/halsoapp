import { describe, expect, it } from 'vitest'
import { attTaBort, borttagningsdatum, borttagningstext, type Bildinfo } from './ogonblicksbildRegler'

const bild = (id: number, extra: Partial<Bildinfo> = {}): Bildinfo => ({
  id,
  tidpunkt: '2027-01-01T08:00:00+01:00',
  orsak: 'fore-migrering',
  schemaversion: 7,
  ...extra,
})

describe('ögonblicksbilder: när de tas bort (S15)', () => {
  it('en klar bild tas bort 30 dagar efter att den blev klar', () => {
    expect(borttagningsdatum(bild(1, { klar: '2027-01-02T08:00:00+01:00' }), 8)).toBe('2027-02-01')
  })

  it('en uppgradering som inte blev klar tas aldrig bort automatiskt', () => {
    expect(borttagningsdatum(bild(1), 7)).toBeNull()
    expect(attTaBort([bild(1), bild(2, { klar: '2027-01-01T09:00:00+01:00' })], 7, '2028-01-01')).toEqual([])
  })

  it('äldre bilder utan klar räknas från sin tidpunkt när databasen redan är nyare', () => {
    expect(borttagningsdatum(bild(1), 8)).toBe('2027-01-31')
    expect(borttagningsdatum(bild(1, { orsak: 'fore-aterstallning', schemaversion: 8 }), 8)).toBe('2027-01-31')
  })

  it('tar bort på dag 30, inte dagen före, och aldrig den senaste', () => {
    const bilder = [bild(1, { klar: '2027-01-01T09:00:00+01:00' }), bild(2, { klar: '2027-01-01T09:00:00+01:00' }), bild(3, { klar: '2027-01-01T09:00:00+01:00' })]
    expect(attTaBort(bilder, 8, '2027-01-30')).toEqual([])
    expect(attTaBort(bilder, 8, '2027-01-31')).toEqual([1, 2])
    expect(attTaBort([bild(5, { klar: '2026-01-01T09:00:00+01:00' })], 8, '2027-06-01')).toEqual([])
    expect(attTaBort([], 8, '2027-06-01')).toEqual([])
  })

  it('texten under Lagring', () => {
    expect(borttagningstext(bild(1, { klar: '2027-01-02T08:00:00+01:00' }), false, 8)).toMatch(/^Tas bort 1 feb 2027$/)
    expect(borttagningstext(bild(1), true, 8)).toBe('Sparas – den senaste behålls alltid')
    expect(borttagningstext(bild(1), false, 7)).toBe('Tas inte bort automatiskt – uppgraderingen blev inte klar')
  })
})
