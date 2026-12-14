import { describe, expect, it } from 'vitest'
import type { Maltid } from '../db/typer'
import { TOMT_PLANLAGE } from './andringar'
import { nastaMaltid } from './maltider'

const spara = { skapad: '2031-01-01T08:00:00', andrad: '2031-01-01T08:00:00' }
const maltid = (id: string, typ: Maltid['typ'], status: Maltid['status'], datum = '2031-03-04'): Maltid =>
  ({ ...spara, id, datum, typ, status, planerat: null, portionsstorlek: 1, innehall: { sort: 'matsal', storlek: 'normal', beskrivning: null, kcal: 700, protein: 30 } }) as Maltid

describe('nästa måltid på Idag', () => {
  it('är den första planerade måltiden i dag, i ordningen frukost, lunch, middag', () => {
    const lage = { ...TOMT_PLANLAGE, maltider: [maltid('m', 'middag', 'planerad'), maltid('f', 'frukost', 'genomford'), maltid('l', 'lunch', 'planerad')] }
    expect(nastaMaltid(lage, '2031-03-04')?.id).toBe('l')
  })

  it('hoppar över måltider som inte åts', () => {
    const lage = { ...TOMT_PLANLAGE, maltider: [maltid('f', 'frukost', 'ej_aten'), maltid('m', 'middag', 'planerad')] }
    expect(nastaMaltid(lage, '2031-03-04')?.id).toBe('m')
  })

  it('saknas när allt är ätet, inget är planerat eller måltiden gäller en annan dag', () => {
    expect(nastaMaltid({ ...TOMT_PLANLAGE, maltider: [maltid('f', 'frukost', 'genomford')] }, '2031-03-04')).toBeUndefined()
    expect(nastaMaltid(TOMT_PLANLAGE, '2031-03-04')).toBeUndefined()
    expect(nastaMaltid({ ...TOMT_PLANLAGE, maltider: [maltid('f', 'frukost', 'planerad', '2031-03-05')] }, '2031-03-04')).toBeUndefined()
  })
})
