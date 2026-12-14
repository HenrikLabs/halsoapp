/** Designrunda 4, del 2: genvägar, aktiva filter, kategorier med recept och fakta i listan. All data är påhittad. */
import { describe, expect, it } from 'vitest'
import { fiktivtRecept } from '../test/fiktivdata'
import { receptfakta } from './fakta'
import { GENVAGAR, PROTEINRIKT_GRAM, SNABBT_MINUTER, genvagAktiv, vaxlaGenvag } from './genvagar'
import { kategorierMedRecept } from './kategori'
import { TOMT_FILTER, aktivaFilter, antalFilter, antalMerFilter, filtreraRecept } from './lista'

const recept = [
  fiktivtRecept({ id: 'a', namn: 'Testpaj', naringPerPortion: { kcal: 400, protein: 15, kolhydrater: 60, fett: 15, fiber: 3 }, totalTidMin: 50, aktivTidMin: 15, taggar: ['helg'] }),
  fiktivtRecept({ id: 'b', namn: 'Testgryta', naringPerPortion: { kcal: 600, protein: 45, kolhydrater: 30, fett: 30, fiber: 4 }, totalTidMin: 30, aktivTidMin: 20, taggar: ['meal prep'] }),
  fiktivtRecept({ id: 'c', namn: 'Testsoppa', naringPerPortion: { kcal: null, protein: null, kolhydrater: null, fett: null, fiber: null }, totalTidMin: null, aktivTidMin: 20, taggar: ['Meal prep', 'helg'] }),
  fiktivtRecept({ id: 'd', namn: 'Testgratäng', naringPerPortion: { kcal: 500, protein: 40, kolhydrater: 30, fett: 20, fiber: 4 }, totalTidMin: 60, aktivTidMin: 20, taggar: [] }),
  fiktivtRecept({ id: 'e', namn: 'Arkiverad testsallad', arkiverad: true, naringPerPortion: { kcal: 300, protein: 50, kolhydrater: 10, fett: 10, fiber: 2 }, totalTidMin: 10, aktivTidMin: 10, taggar: [] }),
]
const ids = (f: typeof TOMT_FILTER) => filtreraRecept(recept, f).map((r) => r.id)

describe('genvägarna', () => {
  it('är Snabbt, Proteinrikt, Meal prep och Helgmat', () => {
    expect(GENVAGAR.map((g) => g.text)).toEqual(['Snabbt', 'Proteinrikt', 'Meal prep', 'Helgmat'])
    expect(SNABBT_MINUTER).toBe(30)
    expect(PROTEINRIKT_GRAM).toBe(40)
  })

  it('slår bara på befintliga filter', () => {
    expect(vaxlaGenvag(TOMT_FILTER, 'snabbt')).toEqual({ ...TOMT_FILTER, maxTid: 30 })
    expect(vaxlaGenvag(TOMT_FILTER, 'proteinrikt')).toEqual({ ...TOMT_FILTER, minProtein: 40 })
    expect(vaxlaGenvag(TOMT_FILTER, 'mealprep')).toEqual({ ...TOMT_FILTER, taggar: ['meal prep'] })
    expect(vaxlaGenvag(TOMT_FILTER, 'helgmat')).toEqual({ ...TOMT_FILTER, taggar: ['helg'] })
  })

  it('nästa tryck slår av, och andra filter lämnas orörda', () => {
    const f = { ...TOMT_FILTER, taggar: ['vardag'], maxKcal: 600 }
    const pa = vaxlaGenvag(f, 'mealprep')
    expect(genvagAktiv(pa, 'mealprep')).toBe(true)
    expect(vaxlaGenvag(pa, 'mealprep')).toEqual(f)
    expect(vaxlaGenvag(vaxlaGenvag(f, 'snabbt'), 'snabbt')).toEqual(f)
  })

  it('Snabbt räknar total tid, annars aktiv tid, och okänd tid räknas aldrig som snabb', () => {
    expect(ids(vaxlaGenvag(TOMT_FILTER, 'snabbt'))).toEqual(['b', 'c'])
    expect(ids(vaxlaGenvag(TOMT_FILTER, 'proteinrikt'))).toEqual(['b', 'd'])
    expect(ids(vaxlaGenvag(TOMT_FILTER, 'mealprep'))).toEqual(['b', 'c'])
    expect(ids(vaxlaGenvag(TOMT_FILTER, 'helgmat'))).toEqual(['a', 'c'])
  })

  it('ett annat tidsval i filterarket räknas inte som genvägen', () => {
    expect(genvagAktiv({ ...TOMT_FILTER, maxTid: 15 }, 'snabbt')).toBe(false)
  })
})

describe('aktiva filter som chips', () => {
  it('visar varje val med text, och tar bort just det valet', () => {
    const f = { ...TOMT_FILTER, sok: 'test', favoriter: true, kategorier: ['gryta' as const, 'soppa' as const], maxTid: 30, taggar: ['meal prep'], bild: 'med' as const }
    const chips = aktivaFilter(f)
    expect(chips.map((c) => c.text)).toEqual(['Favoriter', 'Gryta', 'Soppa', 'Högst 30 min', 'Meal prep', 'Med bild'])
    expect(chips[1]?.utan.kategorier).toEqual(['soppa'])
    expect(chips[4]?.utan.taggar).toEqual([])
    expect(chips.every((c) => c.utan.sok === 'test')).toBe(true)
    expect(antalFilter(f)).toBe(6)
  })

  it('räknar valen under Mer för sig', () => {
    expect(antalMerFilter(TOMT_FILTER)).toBe(0)
    expect(antalMerFilter({ ...TOMT_FILTER, maxKolhydrater: 20, arkiverade: true, maxTid: 30 })).toBe(2)
    expect(aktivaFilter({ ...TOMT_FILTER, naringsstatus: 'beraknat', minBetyg: 4 }).map((c) => c.text)).toEqual(['Minst 4 ★', 'Beräknat'])
  })
})

describe('kategorier med recept', () => {
  it('bara kategorier som har recept, i fast ordning, utan arkiverade', () => {
    expect(kategorierMedRecept(recept)).toEqual([
      { kategori: 'gryta', antal: 1 },
      { kategori: 'gratang', antal: 1 },
      { kategori: 'ugnsratt', antal: 1 },
      { kategori: 'soppa', antal: 1 },
    ])
    expect(kategorierMedRecept([])).toEqual([])
  })

  it('vald kategori går före den framräknade', () => {
    expect(kategorierMedRecept([{ ...recept[0]!, kategori: 'frukost' }])).toEqual([{ kategori: 'frukost', antal: 1 }])
  })
})

describe('fakta i listan', () => {
  it('≈ kcal · ≈ protein · tid · betyg', () => {
    expect(receptfakta({ ...recept[1]!, betyg: 4 })).toBe('≈ 600 kcal · ≈ 45 g protein · 30 min · ★ 4')
    expect(receptfakta({ ...recept[3]!, betyg: null })).toBe('≈ 500 kcal · ≈ 40 g protein · 1 tim')
  })

  it('favoritkorten visar inget betyg', () => {
    expect(receptfakta({ ...recept[1]!, betyg: 4 }, { betyg: false })).toBe('≈ 600 kcal · ≈ 45 g protein · 30 min')
  })

  it('saknat värde visas som –, aldrig 0', () => {
    expect(receptfakta({ ...recept[2]!, aktivTidMin: null })).toBe('– kcal · – protein · – tid')
    expect(receptfakta(recept[2]!)).toBe('– kcal · – protein · 20 min')
  })
})
