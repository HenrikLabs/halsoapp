import { describe, expect, it } from 'vitest'
import type { Forslag } from '../db/typer'
import { taktintervalltext, utvarderingskort } from './texter'

describe('taktintervalltext', () => {
  it('skriver nedgång från den långsammaste till den snabbaste takten', () => {
    expect(taktintervalltext({ kgPerVecka: -0.6, lag: -0.8, hog: -0.5 })).toBe('Troligen mellan −0,5 och −0,8 kg per vecka')
  })
  it('skriver uppgång från lägsta till högsta', () => {
    expect(taktintervalltext({ kgPerVecka: 0.2, lag: 0.1, hog: 0.3 })).toBe('Troligen mellan +0,1 och +0,3 kg per vecka')
  })
})

describe('utvarderingskort', () => {
  const bas = { taktFore: { kgPerVecka: -0.3, lag: -0.4, hog: -0.2 } } as unknown as Forslag
  it('visar takten efter och före', () => {
    const f = { ...bas, utvardering: { datum: '2026-11-20', text: '', underlagSvagt: false, taktEfter: { kgPerVecka: -0.6, lag: -0.7, hog: -0.5 } } } as Forslag
    expect(utvarderingskort(f)).toBe('takten nu −0,6, före −0,3')
  })
  it('ger null utan utvärdering', () => {
    expect(utvarderingskort({ ...bas, utvardering: null } as Forslag)).toBeNull()
  })
})
