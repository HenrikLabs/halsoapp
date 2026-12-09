import { afterEach, describe, expect, it } from 'vitest'
import { uniktNamn } from '../test/fiktivdata'
import { oppnaDatabas, type StadigDatabas } from './databas'
import { lasMorgonfalt, merText, sparaMorgonfalt, tolkaMorgonfalt } from './morgonfalt'

describe('tolkaMorgonfalt', () => {
  it('ger energi och hunger när inget är sparat', () => {
    expect(tolkaMorgonfalt(undefined)).toEqual(['energi', 'hunger'])
    expect(tolkaMorgonfalt(null)).toEqual(['energi', 'hunger'])
  })

  it('respekterar en tom lista (inga fält visas direkt)', () => {
    expect(tolkaMorgonfalt([])).toEqual([])
  })

  it('tar bort okända värden och följer fast ordning', () => {
    expect(tolkaMorgonfalt(['kommentar', 'okant', 'sovn', 3])).toEqual(['sovn', 'kommentar'])
  })
})

describe('merText', () => {
  it('listar de dolda fälten kort', () => {
    expect(merText(['sovn'])).toBe('+ Sömn')
    expect(merText(['sovn', 'mattnad'])).toBe('+ Sömn och mättnad')
    expect(merText(['sovn', 'mattnad', 'kommentar'])).toBe('+ Sömn, mättnad m.m.')
    expect(merText([])).toBe('')
  })
})

describe('sparade morgonfält', () => {
  const oppna: StadigDatabas[] = []
  afterEach(() => {
    for (const db of oppna.splice(0)) db.close()
  })

  it('sparas och läses tillbaka', async () => {
    const db = await oppnaDatabas(uniktNamn())
    oppna.push(db)
    expect(await lasMorgonfalt(db)).toEqual(['energi', 'hunger'])
    await sparaMorgonfalt(db, ['kommentar', 'sovn'])
    expect(await lasMorgonfalt(db)).toEqual(['sovn', 'kommentar'])
  })
})
