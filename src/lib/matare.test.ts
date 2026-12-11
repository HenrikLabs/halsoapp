import { describe, expect, it } from 'vitest'
import { matarlage, matarMax } from './matare'

describe('matarlage', () => {
  it('placerar ätet, planerat och målintervall i procent av max', () => {
    const l = matarlage({ max: 2000, fyll: 500, plan: 1500, mal: [1800, 2000] })
    expect(l).toEqual({ max: 2000, fyll: 25, plan: 75, mal: { sort: 'intervall', fran: 90, till: 100 } })
  })

  it('ritar inte okänt värde och inte planerat som är mindre än det kända', () => {
    const l = matarlage({ max: 100, fyll: null, plan: null })
    expect(l.fyll).toBe(0)
    expect(l.plan).toBe(0)
    expect(matarlage({ max: 100, fyll: 60, plan: 40 }).plan).toBe(0)
  })

  it('ett mål med bara en sida blir ett streck', () => {
    expect(matarlage({ max: 10000, fyll: 8280, mal: [8000, null] }).mal).toEqual({ sort: 'streck', vid: 80 })
    expect(matarlage({ max: 10000, mal: 8000 }).mal).toEqual({ sort: 'streck', vid: 80 })
  })

  it('klipper värden över max till 100 %', () => {
    expect(matarlage({ max: 100, fyll: 140 }).fyll).toBe(100)
  })

  it('räknar fram max med luft när det saknas, så att målet inte hamnar i kanten', () => {
    expect(matarMax({ fyll: 420, plan: 1700, mal: [1850, 2050] })).toBeCloseTo(2357.5)
    expect(matarlage({ fyll: 0, mal: [1850, 2050] }).mal).toEqual({ sort: 'intervall', fran: 78.5, till: 87 })
    expect(matarMax({})).toBe(1)
  })
})
