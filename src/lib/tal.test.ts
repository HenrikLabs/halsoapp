import { describe, expect, it } from 'vitest'
import {
  ungefar,
  avrundaKcal50,
  formateraBytes,
  formateraForbranning,
  formateraDecimal,
  formateraHeltal,
  formateraKcal,
  formateraProtein,
  formateraVikt,
  tolkaDecimal,
} from './tal'

const NBSP = ' '

describe('tolkaDecimal', () => {
  it('godtar både komma och punkt', () => {
    expect(tolkaDecimal('80,5')).toEqual({ ok: true, varde: 80.5 })
    expect(tolkaDecimal('80.5')).toEqual({ ok: true, varde: 80.5 })
    expect(tolkaDecimal(' 80 ')).toEqual({ ok: true, varde: 80 })
  })

  it('ignorerar mellanslag i tusental', () => {
    expect(tolkaDecimal('6 500')).toEqual({ ok: true, varde: 6500 })
    expect(tolkaDecimal(`12${NBSP}000`)).toEqual({ ok: true, varde: 12000 })
  })

  it('tom text är okänt, inte noll', () => {
    expect(tolkaDecimal('')).toEqual({ ok: true, varde: null })
    expect(tolkaDecimal('   ')).toEqual({ ok: true, varde: null })
  })

  it('ogiltig text blir fel, inte okänt eller noll', () => {
    for (const fel of ['abc', '80,5,1', '8O', '1.2.3', ',5', '5,']) {
      expect(tolkaDecimal(fel), fel).toEqual({ ok: false })
    }
  })

  it('godtar minustecken', () => {
    expect(tolkaDecimal('-0,3')).toEqual({ ok: true, varde: -0.3 })
    expect(tolkaDecimal('−0,3')).toEqual({ ok: true, varde: -0.3 })
  })
})

describe('formatering', () => {
  it('använder decimalkomma och tusentalsmellanslag', () => {
    expect(formateraDecimal(80.04)).toBe('80,0')
    expect(formateraDecimal(1234.56, 2)).toBe(`1${NBSP}234,56`)
    expect(formateraHeltal(6500)).toBe(`6${NBSP}500`)
    expect(formateraDecimal(-0.3)).toBe('−0,3')
    expect(formateraDecimal(-0.04)).toBe('0,0')
  })

  it('visar saknat värde som streck, aldrig noll', () => {
    expect(formateraVikt(null)).toBe('–')
    expect(formateraKcal(undefined)).toBe('–')
    expect(formateraProtein(Number.NaN)).toBe('–')
  })

  it('vikt med en decimal, kcal i tiotal, protein i hela gram', () => {
    expect(formateraVikt(80)).toBe('80,0')
    expect(formateraKcal(1847)).toBe(`1${NBSP}850`)
    expect(formateraKcal(504)).toBe('500')
    expect(formateraProtein(47.6)).toBe('48')
  })

  it('formaterar lagringsutrymme', () => {
    expect(formateraBytes(512)).toBe('512 byte')
    expect(formateraBytes(820_000)).toBe('820 kB')
    expect(formateraBytes(3_400_000)).toBe('3,4 MB')
  })
})

describe('förbränningen', () => {
  it('avrundas till närmaste 50 kcal', () => {
    expect(avrundaKcal50(2590)).toBe(2600)
    expect(avrundaKcal50(2574)).toBe(2550)
    expect(avrundaKcal50(2575)).toBe(2600)
    expect(formateraForbranning(2524)).toBe(`2${NBSP}500`)
  })

  it('okänd förbränning visas som streck', () => {
    expect(formateraForbranning(null)).toBe('–')
    expect(formateraForbranning(undefined)).toBe('–')
  })
})

describe('ungefar (S3)', () => {
  it('sätter ≈ före ett värde men inte före ett saknat', () => {
    expect(ungefar('450')).toBe('≈ 450')
    expect(ungefar('–')).toBe('–')
  })
})
