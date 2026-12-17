/** E1 · S2: filen följer valt bildläge. Krav i docs/UTVECKLINGSUPPDRAG.md, avsnitt 05. */
import { describe, expect, it } from 'vitest'
import { innehallstext, kopiaReducer, STARTLAGE, type Kopialage } from './kopialage'

const vantande = (fil: string, medBilder: boolean) => ({ fil, kanDela: true, medBilder })

function medVantande(medBilder: boolean): Kopialage<string> {
  let l = kopiaReducer<string>(STARTLAGE, { typ: 'valjLage', medBilder })
  l = kopiaReducer(l, { typ: 'start' })
  return kopiaReducer(l, { typ: 'vantar', generation: l.generation, vantande: vantande(medBilder ? 'med.txt' : 'utan.txt', medBilder), meddelande: 'Tryck på Dela nu' })
}

describe('S2: byte av bildläge', () => {
  it('S2: byte från Med bilder till Utan bilder tömmer den väntande filen och meddelandet', () => {
    const fore = medVantande(true)
    expect(fore.vantande?.fil).toBe('med.txt')
    const efter = kopiaReducer(fore, { typ: 'valjLage', medBilder: false })
    expect(efter.vantande).toBeNull()
    expect(efter.meddelande).toBeNull()
    expect(efter.medBilder).toBe(false)
  })

  it('S2: och åt andra hållet, från Utan till Med', () => {
    const efter = kopiaReducer(medVantande(false), { typ: 'valjLage', medBilder: true })
    expect(efter.vantande).toBeNull()
    expect(efter.medBilder).toBe(true)
  })

  it('S2: samma läge igen behåller filen', () => {
    const fore = medVantande(true)
    expect(kopiaReducer(fore, { typ: 'valjLage', medBilder: true })).toBe(fore)
  })

  it('S2: ett svar som kommer efter bytet ignoreras', () => {
    let l = kopiaReducer<string>(STARTLAGE, { typ: 'start' })
    const gammal = l.generation
    l = kopiaReducer(l, { typ: 'valjLage', medBilder: false })
    l = kopiaReducer(l, { typ: 'vantar', generation: gammal, vantande: vantande('med.txt', true), meddelande: 'gammalt' })
    expect(l.vantande).toBeNull()
    l = kopiaReducer(l, { typ: 'besked', generation: gammal, meddelande: 'gammalt besked' })
    expect(l.meddelande).toBeNull()
  })

  it('S2: en väntande fil i fel läge tas aldrig in', () => {
    let l = kopiaReducer<string>(STARTLAGE, { typ: 'valjLage', medBilder: false })
    l = kopiaReducer(l, { typ: 'start' })
    l = kopiaReducer(l, { typ: 'vantar', generation: l.generation, vantande: vantande('med.txt', true), meddelande: null })
    expect(l.vantande).toBeNull()
  })

  it('S2: en ny export börjar om utan gammal fil', () => {
    const l = kopiaReducer(medVantande(true), { typ: 'start' })
    expect(l.vantande).toBeNull()
  })
})

describe('S2: det faktiska innehållet visas', () => {
  it('S2: läge och filens storlek', () => {
    expect(innehallstext(true, 6_400_000)).toBe('med bilder, 6,4 MB')
    expect(innehallstext(false, 120_000)).toBe('utan bilder, 120 kB')
  })
})
