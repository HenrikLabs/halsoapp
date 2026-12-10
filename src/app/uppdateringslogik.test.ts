import { describe, expect, it } from 'vitest'
import { NYHETER, nyheterFor } from './nyheter'
import { beskedEfterStart, MARKERING_GILTIG_MS, skrivMarkering, tolkaMarkering } from './uppdateringslogik'

const NU = 1_800_000_000_000

describe('besked efter omstart', () => {
  it('ny version: uppdaterad till den nya versionen', () => {
    const m = tolkaMarkering(skrivMarkering('0.6.0', NU - 5000))
    expect(beskedEfterStart(m, '0.7.0', NU)).toEqual({ sort: 'uppdaterad', version: '0.7.0' })
  })

  it('samma version: ingen ny version aktiverades', () => {
    expect(beskedEfterStart({ fran: '0.7.0', tid: NU - 12_000 }, '0.7.0', NU)).toEqual({ sort: 'oforandrad' })
  })

  it('ingen markering, gammal markering eller trasig text: inget besked', () => {
    expect(beskedEfterStart(null, '0.7.0', NU)).toBeNull()
    expect(beskedEfterStart({ fran: '0.6.0', tid: NU - MARKERING_GILTIG_MS - 1 }, '0.7.0', NU)).toBeNull()
    expect(tolkaMarkering('inte json')).toBeNull()
    expect(tolkaMarkering('{"fran":1}')).toBeNull()
    expect(tolkaMarkering(null)).toBeNull()
  })
})

describe('vad är nytt', () => {
  it('varje version har en post, senaste först, och nuvarande version finns med', () => {
    expect(nyheterFor(__APPVERSION__)).not.toBeNull()
    expect(NYHETER[0]?.version).toBe(__APPVERSION__)
    expect(new Set(NYHETER.map((n) => n.version)).size).toBe(NYHETER.length)
    for (const n of NYHETER) {
      expect(n.datum).toMatch(/^\d{4}-\d{2}-\d{2}$/)
      expect(n.punkter.length).toBeGreaterThan(0)
    }
    expect(nyheterFor('0.0.1')).toBeNull()
  })
})
