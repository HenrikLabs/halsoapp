import { describe, expect, it } from 'vitest'
import { glidtecken } from './glidandetal'

describe('tal som glider', () => {
  it('inget glider när vyn öppnas eller värdet är detsamma', () => {
    expect(glidtecken(null, '420').every((t) => !t.andrad)).toBe(true)
    expect(glidtecken('420', '420').every((t) => !t.andrad)).toBe(true)
  })

  it('bara siffrorna som ändras glider', () => {
    const t = glidtecken('420', '480')
    expect(t.map((x) => x.andrad)).toEqual([false, true, false])
    expect(t[1]).toEqual({ tecken: '8', fore: '2', andrad: true })
  })

  it('jämför från höger när talet får fler siffror', () => {
    const t = glidtecken('980', '1 020')
    expect(t.map((x) => x.tecken).join('')).toBe('1 020')
    expect(t.filter((x) => x.andrad).map((x) => x.tecken)).toEqual(['1', '0', '2'])
    expect(t[0]!.fore).toBeNull()
  })

  it('tecken som inte är siffror glider aldrig', () => {
    expect(glidtecken('–', '≈ 420').filter((x) => x.andrad).map((x) => x.tecken)).toEqual(['4', '2', '0'])
    expect(glidtecken('89,6', '89,4').find((x) => x.tecken === ',')!.andrad).toBe(false)
  })
})
