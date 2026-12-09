import { describe, expect, it, vi } from 'vitest'
import { CSVTYP, delaFil, delaText, kopieraText, skapaTextfil, TEXTTYP } from './dela'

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

describe('delaText och kopieraText', () => {
  it('delar texten med titel', async () => {
    const share = vi.fn().mockResolvedValue(undefined)
    expect(await delaText('# Rapport', 'Veckorapport', nav({ share }))).toBe('delad')
    expect(share).toHaveBeenCalledWith({ text: '# Rapport', title: 'Veckorapport' })
  })

  it('utan delningsmeny ges ”ejStod”, och avbrott räknas som avbrutet', async () => {
    expect(await delaText('x', 'y', nav({}))).toBe('ejStod')
    const share = vi.fn().mockRejectedValue(fel('AbortError'))
    expect(await delaText('x', 'y', nav({ share }))).toBe('avbruten')
  })

  it('kopierar till urklipp och säger till om det misslyckas', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    expect(await kopieraText('text', { clipboard: { writeText } } as unknown as Navigator)).toBe(true)
    expect(writeText).toHaveBeenCalledWith('text')
    expect(await kopieraText('text', {} as Navigator)).toBe(false)
  })

  it('delar flera filer på en gång', async () => {
    const share = vi.fn().mockResolvedValue(undefined)
    const a = skapaTextfil('a.csv', 'a', CSVTYP)
    const b = skapaTextfil('b.csv', 'b', CSVTYP)
    expect(await delaFil([a, b], nav({ share, canShare: () => true }))).toBe('delad')
    expect(share).toHaveBeenCalledWith({ files: [a, b], title: 'a.csv' })
    expect(a.type).toBe('text/csv')
  })
})
