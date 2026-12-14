import { describe, expect, it } from 'vitest'
import { stegsnitt } from './statistik'

describe('stegsnitt 7 dagar', () => {
  const logg = (datum: string, steg: number | null) => ({ datum, steg })

  it('räknar bara dagar med kända steg inom de sju dagarna', () => {
    const loggar = [logg('2031-02-28', 9000), logg('2031-03-02', 6000), logg('2031-03-03', null), logg('2031-03-07', 7000), logg('2031-03-08', 1000)]
    expect(stegsnitt(loggar, '2031-03-07')).toEqual({ medel: 6500, antal: 2 })
  })

  it('är okänt (null), aldrig 0, utan steg', () => {
    expect(stegsnitt([logg('2031-03-07', null)], '2031-03-07')).toEqual({ medel: null, antal: 0 })
  })
})
