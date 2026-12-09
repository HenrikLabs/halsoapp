import { describe, expect, it } from 'vitest'
import { FIKTIVT_PROGRAM } from '../test/fiktivdata'
import { aktivtHuvudprogram, arAktivt, jamforMal, maltext, naringsmal, programvecka, sattNaringsmal, tolkaMalfalt } from './program'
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

describe('energi- och proteinmål', () => {
  const NU = '2027-01-17T20:00:00+01:00'
  let n = 0
  const nyttId = () => `mal-ny-${++n}`
  const utan = program({ mal: [] })

  it('ett första mål gäller sedan programmets start', () => {
    const p = sattNaringsmal(utan, 'kcal', { min: 1800, max: 2000 }, '2027-01-17', nyttId, NU)
    expect(naringsmal(p, '2027-01-11').kcal).toEqual({ min: 1800, max: 2000 })
    expect(naringsmal(p, '2027-01-11').protein).toBeNull()
    expect(utan.mal).toEqual([])
  })

  it('ett ändrat mål gäller från ändringsdagen – tidigare dagar behåller det gamla', () => {
    const a = sattNaringsmal(utan, 'protein', { min: 100, max: null }, '2027-01-11', nyttId, NU)
    const b = sattNaringsmal(a, 'protein', { min: 120, max: null }, '2027-01-20', nyttId, NU)
    expect(naringsmal(b, '2027-01-19').protein).toEqual({ min: 100, max: null })
    expect(naringsmal(b, '2027-01-20').protein).toEqual({ min: 120, max: null })
    // Samma dag igen ersätter, i stället för att lägga till.
    const c = sattNaringsmal(b, 'protein', { min: 130, max: null }, '2027-01-20', nyttId, NU)
    expect(c.mal.filter((m) => m.typ === 'protein')).toHaveLength(2)
    expect(naringsmal(c, '2027-01-25').protein).toEqual({ min: 130, max: null })
  })

  it('tomt mål betyder inget mål från den dagen, men historiken finns kvar', () => {
    const a = sattNaringsmal(utan, 'kcal', { min: 1800, max: 2000 }, '2027-01-11', nyttId, NU)
    const b = sattNaringsmal(a, 'kcal', null, '2027-01-20', nyttId, NU)
    expect(naringsmal(b, '2027-01-19').kcal).toEqual({ min: 1800, max: 2000 })
    expect(naringsmal(b, '2027-01-20').kcal).toBeNull()
    expect(sattNaringsmal(utan, 'kcal', null, '2027-01-20', nyttId, NU).mal).toEqual([])
  })

  it('ett enskilt värde från en import blir min = max, och andra måltyper påverkas inte', () => {
    expect(naringsmal(FIKTIVT_PROGRAM, '2027-01-12')).toEqual({ kcal: null, protein: null })
    const p = program({ mal: [{ id: 'x', typ: 'kcal', varde: 1900, min: null, max: null, fran: null, enhet: null, text: '' }] })
    expect(naringsmal(p, '2027-01-12').kcal).toEqual({ min: 1900, max: 1900 })
    expect(naringsmal(null, '2027-01-12')).toEqual({ kcal: null, protein: null })
  })

  it('skriver målet som text', () => {
    // Tusental skrivs med hårt mellanslag – jämför med vanliga mellanslag.
    const text = (...a: Parameters<typeof maltext>) => maltext(...a).replace(/\s/g, ' ')
    expect(text('kcal', { min: 1800, max: 2000 })).toBe('1 800–2 000 kcal/dag')
    expect(text('protein', { min: 120, max: null })).toBe('minst 120 g protein/dag')
    expect(text('kcal', { min: null, max: 2000 })).toBe('högst 2 000 kcal/dag')
    expect(text('kcal', { min: 1900, max: 1900 })).toBe('1 900 kcal/dag')
    expect(text('kcal', null)).toBe('inget mål angivet')
  })

  it('jämför med samma avrundning som visas', () => {
    const mal = { min: 1800, max: 2000 }
    expect(jamforMal('kcal', 1790, mal)).toBe('under')
    expect(jamforMal('kcal', 1796, mal)).toBe('inom')
    expect(jamforMal('kcal', 2004, mal)).toBe('inom')
    expect(jamforMal('kcal', 2010, mal)).toBe('over')
    expect(jamforMal('protein', 119.4, { min: 120, max: null })).toBe('under')
    expect(jamforMal('protein', 400, { min: 120, max: null })).toBe('inom')
  })

  it('tolkar fälten från och till', () => {
    expect(tolkaMalfalt('kcal', '1800', '2 000')).toEqual({ ok: true, intervall: { min: 1800, max: 2000 } })
    expect(tolkaMalfalt('protein', '120', '')).toEqual({ ok: true, intervall: { min: 120, max: null } })
    expect(tolkaMalfalt('kcal', '', '')).toEqual({ ok: true, intervall: null })
    expect(tolkaMalfalt('kcal', '2000', '1800').ok).toBe(false)
    expect(tolkaMalfalt('kcal', 'mycket', '').ok).toBe(false)
    expect(tolkaMalfalt('kcal', '0', '').ok).toBe(false)
    expect(tolkaMalfalt('protein', '120,5', '').ok).toBe(true)
  })
})
