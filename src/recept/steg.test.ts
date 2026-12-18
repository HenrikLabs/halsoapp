/** K2: kopplingen mellan steg och ingredienser, och mängderna som visas i kokläget. */
import { describe, expect, it } from 'vitest'
import type { Ingrediens } from '../db/typer'
import { FIKTIV_TESTGRYTA } from '../test/fiktivdata'
import * as steg from './steg'
import { ingredienserISteg } from './steg'

const ing = (namn: string): Ingrediens => ({ namn, mangd: 1, enhet: 'st', kategori: null, basvara: false, anteckning: null })
const namn = (text: string, lista: Ingrediens[]) => ingredienserISteg(text, lista).map((i) => i.namn)

describe('K2: kopplingen matchar inte på en del av ett ord', () => {
  const TOMATER = [ing('tomatpuré'), ing('krossade tomater')]
  const MED_TOMAT = [ing('tomat'), ...TOMATER]

  it('”tomat” kopplar inte in både tomatpuré och krossade tomater', () => {
    expect(namn('Tillsätt tomat.', TOMATER)).toEqual(['krossade tomater'])
    expect(namn('Tillsätt tomat.', MED_TOMAT)).toEqual(['tomat'])
  })

  it('”tomatpurén” är tomatpuré, inte tomat', () => {
    expect(namn('Tillsätt tomatpurén.', MED_TOMAT)).toEqual(['tomatpuré'])
  })

  it('böjda former av hela ord kopplas', () => {
    expect(namn('Hacka tomaten.', MED_TOMAT)).toEqual(['tomat'])
    expect(namn('Häll i de krossade tomaterna.', MED_TOMAT)).toEqual(['krossade tomater'])
    expect(namn('Fräs löken.', [ing('gul lök'), ing('vitlök')])).toEqual(['gul lök'])
    expect(namn('Fräs vitlöken.', [ing('gul lök'), ing('vitlök')])).toEqual(['vitlök'])
  })

  it('en del av ett ord används bara när inget helt ord passar och bara en ingrediens är möjlig', () => {
    expect(namn('Skär kycklingen i bitar.', [ing('kycklingfilé'), ing('potatis')])).toEqual(['kycklingfilé'])
    expect(namn('Häll över grädden.', [ing('matlagningsgrädde 15 %')])).toEqual(['matlagningsgrädde 15 %'])
    // ”tomat” passar två sammansatta ord: ingen gissning.
    expect(namn('Tillsätt tomat.', [ing('tomatpuré'), ing('tomatsås')])).toEqual([])
  })
})

describe('K2: mängder i kokläget', () => {
  it('olja i två steg visas som ”Totalt i receptet”, lök i ett steg med sin mängd (6 portioner)', () => {
    const s = steg.stegetsIngredienser(FIKTIV_TESTGRYTA, 6)
    const rad = (i: number, namn: string) => s[i]?.ingredienser.find((r) => r.ingrediens.namn === namn)
    expect(s.map((x) => x.ingredienser.map((r) => r.ingrediens.namn))).toEqual([
      ['olja', 'gul lök'],
      ['testkött', 'tomatpuré', 'krossade tomater'],
      ['olja'],
    ])
    expect(rad(0, 'olja')).toMatchObject({ totalt: true, ingrediens: { mangd: 30, enhet: 'g' } })
    expect(rad(2, 'olja')).toMatchObject({ totalt: true, ingrediens: { mangd: 30, enhet: 'g' } })
    expect(rad(0, 'gul lök')).toMatchObject({ totalt: false, ingrediens: { mangd: 1.5, enhet: 'st' } })
    expect(rad(1, 'testkött')).toMatchObject({ totalt: false, ingrediens: { mangd: 900, enhet: 'g' } })
  })

  it('siffror i stegtexten ändras aldrig – 17 g, 3 g, 225 grader och 20 minuter står kvar', () => {
    const s = steg.stegetsIngredienser(FIKTIV_TESTGRYTA, 6)
    expect(s.map((x) => x.text)).toEqual(FIKTIV_TESTGRYTA.instruktioner)
  })

  it('text med mängder märks som grundreceptets när antalet är ändrat, men inte temperatur och tid', () => {
    expect(steg.stegetsIngredienser(FIKTIV_TESTGRYTA, 6).map((x) => x.gallerGrundrecept)).toEqual([true, false, true])
    expect(steg.stegetsIngredienser(FIKTIV_TESTGRYTA, 4).map((x) => x.gallerGrundrecept)).toEqual([false, false, false])
    expect(steg.harMangdITexten('Grädda i 225 grader i 20 minuter.')).toBe(false)
    expect(steg.harMangdITexten('Sätt ugnen på 200 °C.')).toBe(false)
    expect(steg.harMangdITexten('Ringla över 3 g olja.')).toBe(true)
    expect(steg.harMangdITexten('Vispa i 1,5 dl grädde och 2 msk mjöl.')).toBe(true)
    expect(steg.harMangdITexten('Tillsätt 2 st ägg.')).toBe(true)
  })
})
