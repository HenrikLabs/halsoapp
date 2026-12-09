import { describe, expect, it } from 'vitest'
import { FIKTIVT_RECEPT } from '../test/fiktivdata'
import { formularFranRecept, receptFranFormular } from './formular'

const NU = '2027-01-11T08:00:00+01:00'

describe('receptformuläret', () => {
  it('går fram och tillbaka utan att receptet ändras', () => {
    const resultat = receptFranFormular(formularFranRecept(FIKTIVT_RECEPT), FIKTIVT_RECEPT, NU)
    expect(resultat).toEqual({ ok: true, recept: { ...FIKTIVT_RECEPT, andrad: NU } })
  })

  it('tolkar decimalkomma och taggar och gör exempelrecept till egna', () => {
    const f = formularFranRecept({ ...FIKTIVT_RECEPT, arExempel: true })
    const resultat = receptFranFormular(
      { ...f, portioner: '6', naring: { ...f.naring, fett: '12,5' }, taggar: 'Vardag, gryta, vardag', instruktioner: 'Ett\n\n Två ' },
      { ...FIKTIVT_RECEPT, arExempel: true },
      NU,
    )
    expect(resultat.ok && resultat.recept).toMatchObject({
      portioner: 6,
      taggar: ['vardag', 'gryta'],
      instruktioner: ['Ett', 'Två'],
      arExempel: false,
    })
    expect(resultat.ok && resultat.recept.naringPerPortion.fett).toBe(12.5)
  })

  it('tomt näringsfält blir okänt, inte 0', () => {
    const f = formularFranRecept(FIKTIVT_RECEPT)
    const resultat = receptFranFormular({ ...f, naring: { ...f.naring, fiber: '' } }, FIKTIVT_RECEPT, NU)
    expect(resultat.ok && resultat.recept.naringPerPortion.fiber).toBeNull()
  })

  it('kräver namn, portioner och ingredienser', () => {
    const f = formularFranRecept(FIKTIVT_RECEPT)
    const resultat = receptFranFormular({ ...f, namn: ' ', portioner: '0', ingredienser: '\n', aktivTid: 'snabbt', naring: { ...f.naring, kcal: 'mycket' } }, FIKTIVT_RECEPT, NU)
    expect(resultat.ok).toBe(false)
    expect(!resultat.ok && Object.keys(resultat.fel).sort()).toEqual(['aktivTid', 'ingredienser', 'namn', 'naring', 'portioner'])
  })
})
