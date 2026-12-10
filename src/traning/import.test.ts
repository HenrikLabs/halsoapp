import { describe, expect, it } from 'vitest'
import { tolkaImporttext } from '../recept/import'
import { hittaDubblett, valideraTraningsprogram } from './import'

const NU = '2027-01-10T19:30:00+01:00'
let n = 0
const id = () => `id-${++n}`

const EXEMPEL = {
  format: 'halsoapp',
  version: 1,
  typ: 'traningsprogram',
  data: [
    {
      namn: 'Fiktivt program',
      startdatum: '2027-01-11',
      slutdatum: null,
      pass: [
        { namn: 'Testpromenad', typ: 'promenad', veckodagar: [1, 3, 5], varaktighetMin: 30 },
        { namn: 'Testsim', typ: 'simning', veckodagar: [6], varaktighetMin: '40' },
        {
          namn: 'Testcirkel',
          typ: 'kroppsvikt',
          veckodagar: [2, 9],
          varaktighetMin: 20,
          ovningar: [{ namn: 'Testknäböj', set: 2, reps: 10 }, { namn: 'Testplanka', set: 2, sekunder: '20' }, 'Teststretch', { set: 2 }],
        },
      ],
    },
  ],
}

describe('import av träningsprogram', () => {
  it('läses från ett kuvert i ett kodblock', () => {
    const t = tolkaImporttext('Här är programmet:\n```json\n' + JSON.stringify(EXEMPEL) + '\n```')
    expect(t.kuvert.map((k) => k.typ)).toEqual(['traningsprogram'])
  })

  it('validerar tolerant: text som tal, sträng som övning, ogiltiga dagar hoppas över med varning', () => {
    const v = valideraTraningsprogram(EXEMPEL.data[0], 1, NU, id)
    expect(v.fel).toEqual([])
    const p = v.program!
    expect(p).toMatchObject({ namn: 'Fiktivt program', startdatum: '2027-01-11', slutdatum: null, arkiverad: false })
    expect(p.pass.map((m) => [m.typ, m.veckodagar, m.varaktighetMin])).toEqual([
      ['promenad', [1, 3, 5], 30],
      ['simning', [6], 40],
      ['kroppsvikt', [2], 20],
    ])
    expect(p.pass[2]?.ovningar).toEqual([
      { namn: 'Testknäböj', set: 2, reps: 10, sekunder: null, belastningKg: null },
      { namn: 'Testplanka', set: 2, reps: null, sekunder: 20, belastningKg: null },
      { namn: 'Teststretch', set: null, reps: null, sekunder: null, belastningKg: null },
    ])
    expect(v.varningar.join(' ')).toMatch(/veckodagar/)
    expect(v.varningar.join(' ')).toMatch(/övning utan namn/)
  })

  it('okänd passtyp blir annat, ogiltiga värden blir okända – aldrig 0', () => {
    const v = valideraTraningsprogram({ namn: 'X', pass: [{ namn: 'Cykel', typ: 'cykling', veckodagar: [1], varaktighetMin: 'en halvtimme' }] }, 1, NU, id)
    expect(v.program?.pass[0]).toMatchObject({ typ: 'annat', varaktighetMin: null })
    expect(v.varningar).toHaveLength(2)
  })

  it('program utan namn eller pass hoppas över', () => {
    expect(valideraTraningsprogram({ pass: [{ typ: 'promenad' }] }, 1, NU, id).fel).toEqual(['Programmet saknar namn.'])
    expect(valideraTraningsprogram({ namn: 'Tomt', pass: [] }, 2, NU, id).fel).toEqual(['Programmet har inga pass.'])
    expect(valideraTraningsprogram('nej', 3, NU, id).program).toBeNull()
  })

  it('slutdatum före start blir tills vidare', () => {
    const v = valideraTraningsprogram({ namn: 'X', startdatum: '2027-02-01', slutdatum: '2027-01-01', pass: [{ typ: 'promenad', veckodagar: [1] }] }, 1, NU, id)
    expect(v.program).toMatchObject({ startdatum: '2027-02-01', slutdatum: null })
  })

  it('hittar ett aktivt program med samma namn', () => {
    const p = valideraTraningsprogram(EXEMPEL.data[0], 1, NU, id).program!
    expect(hittaDubblett([p], '  fiktivt  PROGRAM ')).toBe(p)
    expect(hittaDubblett([{ ...p, arkiverad: true }], 'Fiktivt program')).toBeNull()
  })
})
