import { describe, expect, it } from 'vitest'
import type { Maltid } from '../db/typer'
import { TOMT_PLANLAGE } from './andringar'
import { markorFor, remsdag, veckosnitt } from './veckoremsa'

const spara = { skapad: '2031-01-01T08:00:00', andrad: '2031-01-01T08:00:00' }
const matsal = (id: string, datum: string, typ: Maltid['typ'], status: Maltid['status'], kcal: number): Maltid =>
  ({ ...spara, id, datum, typ, status, planerat: null, portionsstorlek: 1, innehall: { sort: 'matsal', storlek: 'normal', beskrivning: null, kcal, protein: 30 } }) as Maltid

describe('veckoremsan', () => {
  const lage = {
    ...TOMT_PLANLAGE,
    maltider: [
      matsal('a', '2031-03-03', 'frukost', 'genomford', 400),
      matsal('b', '2031-03-03', 'lunch', 'planerad', 700),
      { ...matsal('c', '2031-03-03', 'middag', 'genomford', 0), innehall: { sort: 'okant' } } as Maltid,
      matsal('d', '2031-03-05', 'lunch', 'planerad', 650),
    ],
  }

  it('ger markörer per huvudmåltid', () => {
    expect(remsdag(lage, '2031-03-03', '2031-03-04').markorer).toEqual(['aten', 'planerad', 'okand'])
    expect(markorFor(undefined)).toBe('tom')
  })

  it('räknar ätet plus planerat för dagar som varit och säger om något är planerat (visas dämpat)', () => {
    expect(remsdag(lage, '2031-03-03', '2031-03-04')).toMatchObject({ kcal: 1100, medPlanerat: true })
  })

  it('visar inga kcal för kommande dagar eller dagar utan något', () => {
    expect(remsdag(lage, '2031-03-05', '2031-03-04').kcal).toBeNull()
    expect(remsdag(lage, '2031-03-04', '2031-03-04').kcal).toBeNull()
  })

  it('snitt per dag bara över kompletta dagar', () => {
    expect(
      veckosnitt([
        { kcal: 2000, protein: 100, komplett: true },
        { kcal: 1800, protein: null, komplett: true },
        { kcal: 900, protein: 40, komplett: false },
      ]),
    ).toEqual({ kcal: 1900, protein: 100, antal: 2 })
    expect(veckosnitt([])).toEqual({ kcal: null, protein: null, antal: 0 })
  })
})

describe('veckoremsan visar kcal bara för dagar som varit och i dag', () => {
  const lage = { ...TOMT_PLANLAGE, maltider: [matsal('a', '2031-03-04', 'lunch', 'planerad', 700), matsal('b', '2031-03-06', 'lunch', 'planerad', 650)] }
  it('i dag med planerat får ≈ kcal, en kommande dag inga', () => {
    expect(remsdag(lage, '2031-03-04', '2031-03-04')).toMatchObject({ kcal: 700, medPlanerat: true })
    expect(remsdag(lage, '2031-03-06', '2031-03-04').kcal).toBeNull()
  })
})
