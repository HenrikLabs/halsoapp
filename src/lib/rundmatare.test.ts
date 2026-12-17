import { describe, expect, it } from 'vitest'
import { bage, rundmatarlage, rundpunkt } from './rundmatare'

describe('rundmätaren', () => {
  it('börjar nere till vänster och slutar nere till höger', () => {
    const [x0, y0] = rundpunkt(0, 50, 40)
    const [x1, y1] = rundpunkt(100, 50, 40)
    expect(x0).toBeLessThan(50)
    expect(y0).toBeGreaterThan(50)
    expect(x1).toBeGreaterThan(50)
    expect(y1).toBeCloseTo(y0, 5)
  })

  it('mitten av bågen ligger rakt upp', () => {
    const [x, y] = rundpunkt(50, 50, 40)
    expect(x).toBeCloseTo(50, 5)
    expect(y).toBeCloseTo(10, 5)
  })

  it('ritar inget för okänt eller 0 – okänt är inte 0', () => {
    const l = rundmatarlage({ fyll: null, plan: null, mal: [1800, 2000] }, 132)
    expect(l.fyll).toBe('')
    expect(l.plan).toBe('')
    expect(l.spar).not.toBe('')
    expect(bage(0, 50, 40)).toBe('')
  })

  it('stor båge över 180 grader, liten under', () => {
    expect(bage(80, 50, 40)).toContain(' 0 1 1 ')
    expect(bage(30, 50, 40)).toContain(' 0 0 1 ')
  })

  it('två streck för ett målintervall och ett för ett enda mål', () => {
    expect(rundmatarlage({ fyll: 400, plan: 1700, mal: [1850, 2050] }, 132).streck).toHaveLength(2)
    expect(rundmatarlage({ fyll: 400, mal: 2000 }, 132).streck).toHaveLength(1)
    expect(rundmatarlage({ fyll: 400, mal: null }, 132).streck).toHaveLength(0)
  })

  it('planerat ritas bara när det går längre än det kända', () => {
    expect(rundmatarlage({ fyll: 1000, plan: 1700, mal: 2000 }, 132).plan).not.toBe('')
    expect(rundmatarlage({ fyll: 1000, plan: 900, mal: 2000 }, 132).plan).toBe('')
  })
})

describe('D3: rundmätaren utan meningsfull skala', () => {
  it('D3: utan mål ritas ingen ring – varken spår, ätet eller planerat', () => {
    expect(rundmatarlage({ fyll: 1200, plan: 1800, mal: null }, 132)).toEqual({ spar: '', plan: '', fyll: '', streck: [] })
  })
})
