import { describe, expect, it } from 'vitest'
import { fiktivDagslogg } from '../test/fiktivdata'
import { formularFran, tolkaFormular } from './registreringValidering'

const tomt = formularFran(undefined)

describe('registreringsformuläret', () => {
  it('tomma fält blir okänt, aldrig 0', () => {
    const r = tolkaFormular(tomt)
    expect(r.ok && r.falt).toMatchObject({ vikt: null, steg: null, sovnTimmar: null, kommentar: null })
  })

  it('accepterar decimalkomma, punkt och mellanslag i steg', () => {
    const r = tolkaFormular({ ...tomt, vikt: '80,24', steg: '6 500', sovnTimmar: '7.5' })
    expect(r.ok && r.falt).toMatchObject({ vikt: 80.2, steg: 6500, sovnTimmar: 7.5 })
  })

  it('ger fel för ogiltiga värden i stället för att gissa', () => {
    const r = tolkaFormular({ ...tomt, vikt: '8,02,1', steg: '12,5', sovnTimmar: '30' })
    expect(r.ok).toBe(false)
    if (!r.ok) expect(Object.keys(r.fel).sort()).toEqual(['sovnTimmar', 'steg', 'vikt'])
  })

  it('orimlig vikt (t.ex. 8 i stället för 80) stoppas', () => {
    expect(tolkaFormular({ ...tomt, vikt: '8' }).ok).toBe(false)
    // S8: samma gräns som importen, 30–300 kg
    expect(tolkaFormular({ ...tomt, vikt: '29,9' }).ok).toBe(false)
    expect(tolkaFormular({ ...tomt, vikt: '300,1' }).ok).toBe(false)
    expect(tolkaFormular({ ...tomt, vikt: '30' }).ok).toBe(true)
    expect(tolkaFormular({ ...tomt, vikt: '300' }).ok).toBe(true)
  })

  it('uppskattade steg märks som uppskattat', () => {
    const r = tolkaFormular({ ...tomt, steg: '5000', stegUppskattat: true })
    expect(r.ok && r.falt.stegStatus).toBe('uppskattat')
  })

  it('formuläret fylls med sparade värden och ger samma värden tillbaka', () => {
    const logg = { ...fiktivDagslogg('2027-01-10', 80.2, 6500), sovnTimmar: 7.5, energi: 4 as const }
    const r = tolkaFormular(formularFran(logg))
    expect(r.ok && r.falt).toMatchObject({ vikt: 80.2, steg: 6500, sovnTimmar: 7.5, energi: 4 })
  })
})
