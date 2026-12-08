import { describe, expect, it, vi } from 'vitest'
import { delaFil, skapaTextfil, TEXTTYP } from './dela'

function nav(delning: Partial<Pick<Navigator, 'share' | 'canShare'>>): Navigator {
  return delning as Navigator
}

function fel(namn: string): Error {
  const e = new Error(namn)
  e.name = namn
  return e
}

describe('delaFil', () => {
  const fil = skapaTextfil('stadig-2027-01-10.backup.txt', '{"format":"halsoapp-sakerhetskopia"}')

  it('skapar filen som text, eftersom Chrome på Android inte delar .json', () => {
    expect(fil.type).toBe(TEXTTYP)
    expect(fil.name.endsWith('.txt')).toBe(true)
  })

  it('öppnar delningsmenyn med filen', async () => {
    const share = vi.fn().mockResolvedValue(undefined)
    expect(await delaFil(fil, nav({ share, canShare: () => true }))).toBe('delad')
    expect(share).toHaveBeenCalledWith({ files: [fil], title: fil.name })
  })

  it('avbruten delning räknas inte som sparad', async () => {
    const share = vi.fn().mockRejectedValue(fel('AbortError'))
    expect(await delaFil(fil, nav({ share, canShare: () => true }))).toBe('avbruten')
  })

  it('nekad delning ger ”nekad”, så att användaren kan trycka igen', async () => {
    const share = vi.fn().mockRejectedValue(fel('NotAllowedError'))
    expect(await delaFil(fil, nav({ share, canShare: () => true }))).toBe('nekad')
  })

  it('utan stöd för fildelning ges ”ejStod”', async () => {
    expect(await delaFil(fil, nav({}))).toBe('ejStod')
    const share = vi.fn()
    expect(await delaFil(fil, nav({ share, canShare: () => false }))).toBe('ejStod')
    expect(share).not.toHaveBeenCalled()
  })
})
