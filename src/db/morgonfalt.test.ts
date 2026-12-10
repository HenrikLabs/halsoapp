import { afterEach, describe, expect, it } from 'vitest'
import { uniktNamn } from '../test/fiktivdata'
import { oppnaDatabas, type StadigDatabas } from './databas'
import { lasMorgonfalt, merText, sparaMorgonfalt, tolkaMorgonfalt } from './morgonfalt'

describe('tolkaMorgonfalt', () => {
  it('ger energi, hunger och markeringar när inget är sparat', () => {
    expect(tolkaMorgonfalt(undefined)).toEqual(['energi', 'hunger', 'taggar'])
    expect(tolkaMorgonfalt(null)).toEqual(['energi', 'hunger', 'taggar'])
  })

  it('visar markeringar i listor sparade före fas 7b, men respekterar att de döljs', () => {
    expect(tolkaMorgonfalt([])).toEqual(['taggar'])
    expect(tolkaMorgonfalt(['ej:taggar'])).toEqual([])
  })

  it('tar bort okända värden och följer fast ordning', () => {
    expect(tolkaMorgonfalt(['kommentar', 'okant', 'sovn', 3, 'ej:taggar'])).toEqual(['sovn', 'kommentar'])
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
    expect(await lasMorgonfalt(db)).toEqual(['energi', 'hunger', 'taggar'])
    await sparaMorgonfalt(db, ['kommentar', 'sovn'])
    expect(await lasMorgonfalt(db)).toEqual(['sovn', 'kommentar'])
    await sparaMorgonfalt(db, ['taggar'])
    expect(await lasMorgonfalt(db)).toEqual(['taggar'])
  })
})
