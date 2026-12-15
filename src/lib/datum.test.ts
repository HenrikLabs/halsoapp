import { describe, expect, it } from 'vitest'
import {
  arGiltigtDatum,
  dagarMellan,
  datumForTidpunkt,
  formateraDatum,
  veckointervall,
  formateraManad,
  idag,
  isoVecka,
  laggTillDagar,
  tidpunkt,
  tillDatum,
  tolkaDatum,
  veckansMandag,
  veckodag,
} from './datum'

describe('tillDatum och idag', () => {
  it('ger lokal kalenderdag strax efter midnatt (där UTC fortfarande är gårdagen)', () => {
    const strax = new Date(2027, 0, 1, 0, 30)
    expect(tillDatum(strax)).toBe('2027-01-01')
    expect(idag(strax)).toBe('2027-01-01')
  })

  it('ger lokal kalenderdag strax före midnatt', () => {
    expect(tillDatum(new Date(2027, 5, 30, 23, 59))).toBe('2027-06-30')
  })
})

describe('giltiga datum', () => {
  it('godtar riktiga datum, även skottdag', () => {
    expect(arGiltigtDatum('2028-02-29')).toBe(true)
    expect(arGiltigtDatum('2027-12-31')).toBe(true)
  })

  it('avvisar ogiltiga datum', () => {
    for (const fel of ['2027-02-29', '2027-13-01', '2027-00-10', '2027-04-31', '2027-1-5', '11/01/2027', '']) {
      expect(arGiltigtDatum(fel), fel).toBe(false)
    }
  })

  it('tolkar till lokal midnatt', () => {
    const d = tolkaDatum('2027-03-28')
    expect(d?.getHours()).toBe(0)
    expect(d?.getDate()).toBe(28)
    expect(tolkaDatum('2027-02-30')).toBeNull()
  })
})

describe('dagar', () => {
  it('lägger till dagar över månads- och årsskifte', () => {
    expect(laggTillDagar('2027-01-31', 1)).toBe('2027-02-01')
    expect(laggTillDagar('2026-12-31', 1)).toBe('2027-01-01')
    expect(laggTillDagar('2027-03-01', -1)).toBe('2027-02-28')
  })

  it('räknar hela dagar över sommartidens början och slut', () => {
    // Sommartid börjar 2027-03-28 och slutar 2027-10-31 i Sverige.
    expect(dagarMellan('2027-03-27', '2027-03-29')).toBe(2)
    expect(dagarMellan('2027-10-30', '2027-11-01')).toBe(2)
    expect(laggTillDagar('2027-03-27', 1)).toBe('2027-03-28')
    expect(laggTillDagar('2027-10-31', 1)).toBe('2027-11-01')
  })

  it('ger negativt antal bakåt', () => {
    expect(dagarMellan('2027-01-10', '2027-01-03')).toBe(-7)
  })
})

describe('veckor (ISO 8601, måndag först)', () => {
  it('ger rätt veckodag', () => {
    expect(veckodag('2027-01-11')).toBe(1) // måndag
    expect(veckodag('2027-01-10')).toBe(7) // söndag
    expect(veckodag('1970-01-01')).toBe(4) // torsdag
    expect(veckodag('1969-12-29')).toBe(1) // före 1970 också
  })

  it('ger veckans måndag', () => {
    expect(veckansMandag('2027-01-17')).toBe('2027-01-11')
    expect(veckansMandag('2027-01-11')).toBe('2027-01-11')
    expect(veckansMandag('2027-01-01')).toBe('2026-12-28')
  })

  it('hanterar årsskiften', () => {
    // 2027-01-01 är en fredag och hör till vecka 53 av 2026.
    expect(isoVecka('2027-01-01')).toEqual({ ar: 2026, vecka: 53 })
    expect(isoVecka('2027-01-04')).toEqual({ ar: 2027, vecka: 1 })
    // 2024-12-30 är en måndag och hör till vecka 1 av 2025.
    expect(isoVecka('2024-12-30')).toEqual({ ar: 2025, vecka: 1 })
    expect(isoVecka('2027-01-11')).toEqual({ ar: 2027, vecka: 2 })
    expect(isoVecka('2027-12-31')).toEqual({ ar: 2027, vecka: 52 })
  })

  it('känner igen år med 53 veckor', () => {
    expect(isoVecka('2026-12-31').vecka).toBe(53)
    expect(isoVecka('2020-12-31').vecka).toBe(53)
  })
})

describe('svensk datumtext', () => {
  it('formaterar lång, kort och med år', () => {
    expect(formateraDatum('2027-01-11', 'lang')).toBe('Måndag 11 januari')
    expect(formateraDatum('2027-01-10', 'kort')).toBe('sön 10 jan')
    expect(formateraDatum('2027-05-01', 'medAr')).toBe('1 maj 2027')
    expect(formateraDatum('2027-01-09', 'kortMedAr')).toBe('9 jan 2027')
  })

  it('formaterar månaden, med eller utan år', () => {
    expect(formateraManad('2027-03-15')).toBe('mars')
    expect(formateraManad('2027-12-01', true)).toBe('december 2027')
  })
})

describe('tidpunkt', () => {
  it('skriver lokal tid med tidszon, vintertid och sommartid', () => {
    expect(tidpunkt(new Date(2027, 0, 11, 7, 12, 5))).toBe('2027-01-11T07:12:05+01:00')
    expect(tidpunkt(new Date(2027, 6, 1, 0, 5, 0))).toBe('2027-07-01T00:05:00+02:00')
  })

  it('ger tillbaka rätt lokal dag', () => {
    expect(datumForTidpunkt('2027-07-01T00:05:00+02:00')).toBe('2027-07-01')
    expect(datumForTidpunkt('inte en tid')).toBeNull()
  })
})

describe('veckointervall (S2)', () => {
  it('skriver året när veckan går över ett årsskifte eller inte är innevarande år', () => {
    expect(veckointervall('2027-01-11', '2027-01-12')).toBe('mån 11 jan – sön 17 jan')
    expect(veckointervall('2026-12-28', '2026-12-30')).toBe('mån 28 dec – sön 3 jan 2027')
    expect(veckointervall('2026-12-28', '2027-01-02')).toBe('mån 28 dec – sön 3 jan 2027')
    expect(veckointervall('2026-06-01', '2027-01-12')).toBe('mån 1 jun – sön 7 jun 2026')
  })
})
