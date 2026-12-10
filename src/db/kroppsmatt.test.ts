import { describe, expect, it } from 'vitest'
import { mattserier, tolkaCm } from './kroppsmatt'
import type { Kroppsmatt } from './typer'

const NU = '2027-01-10T19:30:00+01:00'
// Påhittade mått.
const matt = (id: string, datum: string, typ: Kroppsmatt['typ'], cm: number, namn: string | null = null): Kroppsmatt => ({
  id,
  datum,
  typ,
  cm,
  namn,
  skapad: NU,
  andrad: NU,
})

describe('mattserier', () => {
  it('grupperar per typ i fast ordning och räknar förändring', () => {
    const s = mattserier([
      matt('1', '2027-01-15', 'midja', 99),
      matt('2', '2027-01-01', 'midja', 100),
      matt('3', '2027-01-08', 'midja', 99.5),
      matt('4', '2027-01-01', 'hoft', 105),
    ])
    expect(s.map((x) => x.namn)).toEqual(['Midja', 'Höft'])
    expect(s[0]?.senaste.cm).toBe(99)
    expect(s[0]?.forandring).toBeCloseTo(-0.5)
    expect(s[0]?.sedanForsta).toBeCloseTo(-1)
    expect(s[1]?.forandring).toBeNull()
  })

  it('”annat” grupperas per namn', () => {
    const s = mattserier([matt('1', '2027-01-01', 'annat', 40, 'Vad'), matt('2', '2027-01-01', 'annat', 30, 'Hals')])
    expect(s.map((x) => x.namn)).toEqual(['Hals', 'Vad'])
  })
})

describe('tolkaCm', () => {
  it('tar komma och punkt, avrundar till en decimal och avvisar orimliga värden', () => {
    expect(tolkaCm('92,46')).toEqual({ ok: true, cm: 92.5 })
    expect(tolkaCm('88.0')).toEqual({ ok: true, cm: 88 })
    expect(tolkaCm('3').ok).toBe(false)
    expect(tolkaCm('').ok).toBe(false)
  })
})
