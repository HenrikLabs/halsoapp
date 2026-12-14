import { describe, expect, it } from 'vitest'
import { oppnarTangentbord, tangentbordOppet } from './tangentbord'

describe('tangentbordet', () => {
  it('är öppet när den synliga ytan krympt mycket och ett fält har fokus', () => {
    expect(tangentbordOppet(915, 520, true)).toBe(true)
  })

  it('är stängt utan fokus i ett fält, även om ytan är liten', () => {
    expect(tangentbordOppet(915, 520, false)).toBe(false)
  })

  it('små ändringar (adressfältet) räknas inte', () => {
    expect(tangentbordOppet(915, 860, true)).toBe(false)
  })

  it('bara textfält öppnar tangentbordet', () => {
    expect(oppnarTangentbord({ tagName: 'INPUT', type: 'text' })).toBe(true)
    expect(oppnarTangentbord({ tagName: 'INPUT', type: 'search' })).toBe(true)
    expect(oppnarTangentbord({ tagName: 'INPUT' })).toBe(true)
    expect(oppnarTangentbord({ tagName: 'TEXTAREA' })).toBe(true)
    expect(oppnarTangentbord({ tagName: 'INPUT', type: 'checkbox' })).toBe(false)
    expect(oppnarTangentbord({ tagName: 'BUTTON' })).toBe(false)
    expect(oppnarTangentbord(null)).toBe(false)
  })
})
