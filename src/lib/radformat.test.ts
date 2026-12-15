import { describe, expect, it } from 'vitest'
import { tolkaRadformat } from './radformat'

const IDAG = '2027-01-20'

describe('tolkaRadformat', () => {
  it('tolkar exemplet i IMPORTFORMAT.md', () => {
    const r = tolkaRadformat('datum;vikt;steg\n2027-01-11;80,0;6500\n2027-01-12;;7200\n2027-01-13;79,8;\n', IDAG)
    expect(r.fel).toEqual([])
    expect(r.rader.map(({ datum, vikt, steg }) => ({ datum, vikt, steg }))).toEqual([
      { datum: '2027-01-11', vikt: 80, steg: 6500 },
      { datum: '2027-01-12', vikt: null, steg: 7200 },
      { datum: '2027-01-13', vikt: 79.8, steg: null },
    ])
  })

  it('tomt fält är okänt, aldrig 0', () => {
    const [rad] = tolkaRadformat('2027-01-12;;7200', IDAG).rader
    expect(rad?.vikt).toBeNull()
  })

  it('accepterar punkt, mellanslag i steg och saknade fält i slutet', () => {
    const r = tolkaRadformat('2027-01-11;80.5;6 500\n2027-01-12;80,1', IDAG)
    expect(r.rader.map((x) => [x.vikt, x.steg])).toEqual([
      [80.5, 6500],
      [80.1, null],
    ])
  })

  it('hoppar över tomma rader, kommentarer och Windows-radslut', () => {
    const r = tolkaRadformat('# min logg\r\n\r\n2027-01-11;80;\r\n', IDAG)
    expect(r.rader).toHaveLength(1)
    expect(r.fel).toEqual([])
  })

  it('visar fel med radnummer', () => {
    const r = tolkaRadformat(
      ['2027-01-11;80;6500', '11/1;80;', '2027-02-30;80;', '2027-01-12;åttio;', '2027-01-13;80;12,5', '2027-01-14;;', '2027-01-11;81;', '2027-01-15;80;1;2'].join('\n'),
      IDAG,
    )
    expect(r.rader).toHaveLength(1)
    expect(r.fel.map((f) => f.radnummer)).toEqual([2, 3, 4, 5, 6, 7, 8])
    expect(r.fel[5]?.orsak).toContain('rad 1')
  })

  it('varnar för orimliga steg och framtida datum men tar med raden', () => {
    const r = tolkaRadformat('2027-01-12;;150000\n2027-01-25;80;', IDAG)
    expect(r.fel).toEqual([])
    expect(r.rader.map((x) => x.varningar.length)).toEqual([1, 1])
  })

  it('vikt under 30 eller över 300 kg stoppar raden (S8)', () => {
    const r = tolkaRadformat('2027-01-08;30;\n2027-01-09;300;\n2027-01-10;29,9;\n2027-01-11;800;5000', IDAG)
    expect(r.rader.map((x) => x.vikt)).toEqual([30, 300])
    expect(r.fel.map((f) => [f.radnummer, f.orsak.replace(/\s/g, ' ')])).toEqual([
      [3, 'Vikten 29,9 kg är orimlig (30–300 kg) och importeras inte.'],
      [4, 'Vikten 800,0 kg är orimlig (30–300 kg) och importeras inte.'],
    ])
  })
})
