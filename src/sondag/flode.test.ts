import { describe, expect, it } from 'vitest'
import { avsluta, behoverSakerhetskopia, foreslaMidja, gaTillSteg, idagkort, pagar, planeringsvecka, startaFlode, tolkaFlode, tolkaRapporttext, planeradeHuvudmaltider
} from './flode'

const SONDAG = '2027-01-17'

describe('söndagsflödet', () => {
  it('startar på veckan som gått och planerar nästa', () => {
    const f = startaFlode(SONDAG)
    expect(f).toEqual({ vecka: '2027-01-11', steg: 1, startad: SONDAG, klar: false })
    expect(planeringsvecka(f)).toBe('2027-01-18')
    // Startat på en måndag: rapporten gäller förra veckan.
    expect(startaFlode('2027-01-18').vecka).toBe('2027-01-11')
  })

  it('visar Starta på söndagsdagen och inget andra dagar', () => {
    expect(idagkort(null, SONDAG, 7)).toEqual({ sort: 'starta' })
    expect(idagkort(null, '2027-01-16', 7)).toBeNull()
    expect(idagkort(null, '2027-01-16', 6)).toEqual({ sort: 'starta' })
  })

  it('ett pausat flöde visar Fortsätt i upp till en vecka', () => {
    const f = gaTillSteg(startaFlode(SONDAG), 3)
    expect(idagkort(f, SONDAG, 7)).toEqual({ sort: 'fortsatt', steg: 3 })
    expect(idagkort(f, '2027-01-19', 7)).toEqual({ sort: 'fortsatt', steg: 3 })
    expect(pagar(f, '2027-01-23')).toBe(true)
    // Nästa söndag tar en ny genomgång över.
    expect(idagkort(f, '2027-01-24', 7)).toEqual({ sort: 'starta' })
    expect(pagar(f, '2027-01-24')).toBe(false)
  })

  it('en klar genomgång visar inget mer samma vecka', () => {
    const f = avsluta(startaFlode(SONDAG))
    expect(idagkort(f, SONDAG, 7)).toBeNull()
    expect(pagar(f, SONDAG)).toBe(false)
    expect(idagkort(f, '2027-01-24', 7)).toEqual({ sort: 'starta' })
  })

  it('stegen hålls mellan 1 och 5', () => {
    const f = startaFlode(SONDAG)
    expect(gaTillSteg(f, 0).steg).toBe(1)
    expect(gaTillSteg(f, 9).steg).toBe(5)
  })

  it('tolkar sparat läge försiktigt', () => {
    expect(tolkaFlode(null)).toBeNull()
    expect(tolkaFlode({ vecka: '2027-01-11' })).toBeNull()
    expect(tolkaFlode({ vecka: '2027-01-11', startad: SONDAG, steg: 7, klar: 'ja' })).toEqual({ vecka: '2027-01-11', startad: SONDAG, steg: 5, klar: false })
    expect(tolkaRapporttext(undefined)).toEqual({ reflektion: '', fragor: '' })
    expect(tolkaRapporttext({ reflektion: 'Test', fragor: 3 })).toEqual({ reflektion: 'Test', fragor: '' })
  })
})

describe('påminnelse om säkerhetskopia', () => {
  it('behövs när den aldrig tagits eller är äldre än sju dagar', () => {
    expect(behoverSakerhetskopia(null, SONDAG)).toBe(true)
    expect(behoverSakerhetskopia('trasig', SONDAG)).toBe(true)
    expect(behoverSakerhetskopia('2027-01-10T20:00:00+01:00', SONDAG)).toBe(false)
    expect(behoverSakerhetskopia('2027-01-09T20:00:00+01:00', SONDAG)).toBe(true)
    expect(behoverSakerhetskopia('2027-01-17T08:00:00+01:00', SONDAG)).toBe(false)
  })
})

describe('midjemått varannan vecka', () => {
  it('föreslås när det aldrig mätts', () => {
    expect(foreslaMidja([], null, '2027-01-17')).toBe(true)
  })

  it('föreslås 13 dagar efter senaste mätningen eller ”Hoppa över”, inte tidigare', () => {
    expect(foreslaMidja(['2027-01-03'], null, '2027-01-15')).toBe(false)
    expect(foreslaMidja(['2027-01-03'], null, '2027-01-16')).toBe(true)
    expect(foreslaMidja(['2026-12-01'], '2027-01-10', '2027-01-17')).toBe(false)
    expect(foreslaMidja(['2027-01-10'], '2026-12-27', '2027-01-24')).toBe(true)
  })
})

describe('planeradeHuvudmaltider', () => {
  it('räknar varje dag och huvudmåltid en gång, utan mellanmål och andra veckor', () => {
    const m = [
      { datum: '2031-03-03', typ: 'frukost' },
      { datum: '2031-03-03', typ: 'frukost' },
      { datum: '2031-03-03', typ: 'mellanmal' },
      { datum: '2031-03-09', typ: 'middag' },
      { datum: '2031-03-10', typ: 'lunch' },
    ]
    expect(planeradeHuvudmaltider(m, '2031-03-03')).toEqual({ planerade: 2, av: 21 })
  })
})
