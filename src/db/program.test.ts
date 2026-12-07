import { describe, expect, it } from 'vitest'
import { FIKTIVT_PROGRAM } from '../test/fiktivdata'
import { aktivtHuvudprogram, arAktivt, programvecka } from './program'
import type { Program } from './typer'

const program = (andring: Partial<Program>): Program => ({ ...FIKTIVT_PROGRAM, ...andring })

describe('program', () => {
  it('är aktivt mellan start och slut, och tills vidare utan slut', () => {
    const p = program({ startdatum: '2027-01-11', slutdatum: '2027-01-31' })
    expect(arAktivt(p, '2027-01-10')).toBe(false)
    expect(arAktivt(p, '2027-01-11')).toBe(true)
    expect(arAktivt(p, '2027-01-31')).toBe(true)
    expect(arAktivt(p, '2027-02-01')).toBe(false)
    expect(arAktivt(program({ slutdatum: null }), '2030-01-01')).toBe(true)
    expect(arAktivt(program({ arkiverad: true }), '2027-01-12')).toBe(false)
  })

  it('väljer det senast startade huvudprogrammet och ignorerar utmaningar', () => {
    const gammalt = program({ id: 'a', startdatum: '2027-01-01' })
    const nytt = program({ id: 'b', startdatum: '2027-01-11' })
    const utmaning = program({ id: 'c', sort: 'utmaning', startdatum: '2027-01-12' })
    expect(aktivtHuvudprogram([gammalt, utmaning, nytt], '2027-01-12')?.id).toBe('b')
    expect(aktivtHuvudprogram([utmaning], '2027-01-12')).toBeNull()
  })

  it('räknar programvecka från startdagen', () => {
    const p = program({ startdatum: '2027-01-11' })
    expect(programvecka(p, '2027-01-11')).toBe(1)
    expect(programvecka(p, '2027-01-17')).toBe(1)
    expect(programvecka(p, '2027-01-18')).toBe(2)
    expect(programvecka(p, '2027-01-10')).toBeNull()
    expect(programvecka(program({ startdatum: null }), '2027-01-10')).toBeNull()
  })
})
