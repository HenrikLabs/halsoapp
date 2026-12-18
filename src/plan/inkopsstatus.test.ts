/**
 * E4 · V2 och V3: en bekräftelse (avbockad eller finns hemma) sparar mängden per tillagning, så att
 * ett ökat behov kommer tillbaka och förra veckans bock inte kvitterar nästa veckas behov.
 * Rena funktioner med påhittade recept och datum.
 */
import { describe, expect, it } from 'vitest'
import type { AterkommandeVara, EgenVara, Inkopsstatus, Recept, Tillagning } from '../db/typer'
import { FIKTIV_TESTGRYTA, fiktivtRecept } from '../test/fiktivdata'
import { byggInkopslista, nastaEfterPerioden, nyStatus, veckansInkopsperiod, type Inkopslista, type Varurad } from './inkopslista'

const NU = '2027-01-10T18:00:00+01:00'
const IDAG = '2027-01-10' // söndag
const VECKA1 = { fran: '2027-01-11', till: '2027-01-17' }
const VECKA2 = { fran: '2027-01-18', till: '2027-01-24' }

function tillagning(id: string, datum: string, portioner = 4, recept: Recept = FIKTIV_TESTGRYTA, status: Tillagning['status'] = 'planerad'): Tillagning {
  return {
    id,
    receptId: recept.id,
    receptNamn: recept.namn,
    naringPerPortion: recept.naringPerPortion,
    datum,
    portioner,
    status,
    lagadDatum: null,
    betyg: null,
    betygAnteckning: null,
    skapad: NU,
    andrad: NU,
  }
}

function lista(
  period: { fran: string; till: string },
  tillagningar: Tillagning[],
  status: Inkopsstatus[],
  extra: { recept?: Recept[]; aterkommande?: AterkommandeVara[]; egna?: EgenVara[] } = {},
): Inkopslista {
  return byggInkopslista({
    ...period,
    tillagningar,
    recept: extra.recept ?? [FIKTIV_TESTGRYTA],
    aterkommande: extra.aterkommande ?? [],
    egna: extra.egna ?? [],
    basvaror: [],
    kategorier: [],
    varukategorier: new Map(),
    status,
  })
}

const allaRader = (l: Inkopslista) => [...l.sektioner.flatMap((s) => s.rader), ...l.kollaHemma, ...l.iKorgen, ...l.finnsHemma]
const rad = (l: Inkopslista, namn: string): Varurad => {
  const r = allaRader(l).find((x) => x.namn === namn)
  if (!r) throw new Error(`${namn} saknas på listan`)
  return r
}
const bekraftad = (r: Varurad) => r.avbockad || r.finnsHemma

/** Bockar av (eller markerar hemma) en rad och ger den nya statusen för just den varan. */
function bocka(l: Inkopslista, namn: string, status: Inkopsstatus[], falt: { avbockad?: boolean; finnsHemma?: boolean }, finns: string[]): Inkopsstatus[] {
  const r = rad(l, namn)
  const fore = status.find((s) => s.nyckel === r.nyckel)
  const efter = nyStatus(fore, r, falt, { tillagningar: new Set(finns), idag: IDAG }, NU)
  return [...status.filter((s) => s.nyckel !== r.nyckel), ...(efter ? [efter] : [])]
}

describe('V3: mängden sparas när en vara bockas av eller markeras hemma', () => {
  it('avbockning sparar 600 g för tillagningen', () => {
    const t = [tillagning('t1', '2027-01-12')]
    const status = bocka(lista(VECKA1, t, []), 'testkött', [], { avbockad: true }, ['t1'])
    expect(status[0]).toMatchObject({ nyckel: 'testkött', avbockad: true, finnsHemma: false, bekraftat: { t1: { mangder: { vikt: 600 }, efterBehov: false, hemma: false } } })
    expect(rad(lista(VECKA1, t, status), 'testkött')).toMatchObject({ avbockad: true, andring: null })
  })

  it('600 g → 900 g: raden kommer tillbaka med ”Behovet har ökat med 300 g”', () => {
    const status = bocka(lista(VECKA1, [tillagning('t1', '2027-01-12')], []), 'testkött', [], { avbockad: true }, ['t1'])
    const l = lista(VECKA1, [tillagning('t1', '2027-01-12', 6)], status)
    const r = rad(l, 'testkött')
    expect(bekraftad(r)).toBe(false)
    expect(r.andring).toBe('Behovet har ökat med 300 g')
    expect(l.sektioner.flatMap((s) => s.rader).map((x) => x.namn)).toContain('testkött')
    // Bekräftas igen: nu sparas 900 g och bocken står kvar.
    const igen = bocka(l, 'testkött', status, { avbockad: true }, ['t1'])
    expect(rad(lista(VECKA1, [tillagning('t1', '2027-01-12', 6)], igen), 'testkött')).toMatchObject({ avbockad: true, andring: null })
  })

  it('finns hemma sparar också mängden, och ett ökat behov frågas på nytt', () => {
    const status = bocka(lista(VECKA1, [tillagning('t1', '2027-01-12')], []), 'testkött', [], { finnsHemma: true, avbockad: false }, ['t1'])
    expect(status[0]?.bekraftat?.t1).toEqual({ mangder: { vikt: 600 }, efterBehov: false, hemma: true })
    expect(rad(lista(VECKA1, [tillagning('t1', '2027-01-12')], status), 'testkött')).toMatchObject({ finnsHemma: true, andring: null })
    expect(rad(lista(VECKA1, [tillagning('t1', '2027-01-12', 8)], status), 'testkött')).toMatchObject({ finnsHemma: false, avbockad: false, andring: 'Behovet har ökat med 600 g' })
  })

  it('ett minskat behov behåller bocken', () => {
    const status = bocka(lista(VECKA1, [tillagning('t1', '2027-01-12')], []), 'testkött', [], { avbockad: true }, ['t1'])
    expect(rad(lista(VECKA1, [tillagning('t1', '2027-01-12', 3)], status), 'testkött')).toMatchObject({ avbockad: true, andring: null })
  })

  it('en ny enhet frågas på nytt och slås inte ihop med den gamla', () => {
    const status = bocka(lista(VECKA1, [tillagning('t1', '2027-01-12')], []), 'gul lök', [], { avbockad: true }, ['t1'])
    const andrad = fiktivtRecept({
      ...FIKTIV_TESTGRYTA,
      ingredienser: [...FIKTIV_TESTGRYTA.ingredienser, { namn: 'gul lök', mangd: 100, enhet: 'g', kategori: 'Frukt och grönt', basvara: false, anteckning: null }],
    })
    const r = rad(lista(VECKA1, [tillagning('t1', '2027-01-12', 4, andrad)], status, { recept: [andrad] }), 'gul lök')
    expect(r.mangdtext).toBe('1 st + 100 g')
    expect(bekraftad(r)).toBe(false)
    expect(r.andring).toBe('Behovet har ökat med 100 g')
  })

  it('en mängd som blivit ”efter behov” frågas på nytt', () => {
    const status = bocka(lista(VECKA1, [tillagning('t1', '2027-01-12')], []), 'testkött', [], { avbockad: true }, ['t1'])
    const okand = fiktivtRecept({ ...FIKTIV_TESTGRYTA, ingredienser: FIKTIV_TESTGRYTA.ingredienser.map((i) => (i.namn === 'testkött' ? { ...i, mangd: null, enhet: null } : i)) })
    const r = rad(lista(VECKA1, [tillagning('t1', '2027-01-12', 4, okand)], status, { recept: [okand] }), 'testkött')
    expect(bekraftad(r)).toBe(false)
    expect(r.andring).toBe('Ny mängd: efter behov – kontrollera igen')
  })

  it('en bock från före uppdateringen, utan sparad mängd, frågas på nytt', () => {
    const gammal: Inkopsstatus = { nyckel: 'testkött', avbockad: true, finnsHemma: false, skapad: NU, andrad: NU }
    const r = rad(lista(VECKA1, [tillagning('t1', '2027-01-12')], [gammal]), 'testkött')
    expect(bekraftad(r)).toBe(false)
    expect(r.andring).toBe('Kontrollera igen – mängden sparades inte förut')
  })

  it('egna varor bockas av som förut', () => {
    const egen: EgenVara = { id: 'e1', text: 'Testdiskmedel', kategori: null, avbockad: true, skapad: NU, andrad: NU }
    const l = lista(VECKA1, [], [], { egna: [egen] })
    expect(l.iKorgen.map((r) => r.namn)).toEqual(['Testdiskmedel'])
    expect(rad(l, 'Testdiskmedel').andring ?? null).toBeNull()
  })
})

describe('V2: en bock gäller det inköp den gjordes för', () => {
  const t1 = tillagning('t1', '2027-01-12')
  const t2 = tillagning('t2', '2027-01-19')

  it('förra veckans bock kvitterar inte nästa veckas behov', () => {
    const status = bocka(lista(VECKA1, [t1, t2], []), 'testkött', [], { avbockad: true }, ['t1', 't2'])
    expect(rad(lista(VECKA1, [t1, t2], status), 'testkött').avbockad).toBe(true)
    const nasta = rad(lista(VECKA2, [t1, t2], status), 'testkött')
    expect(bekraftad(nasta)).toBe(false)
    expect(nasta.andring).toBeNull()
  })

  it('en ny tillagning i samma period räknas som ett ökat behov', () => {
    const status = bocka(lista(VECKA1, [t1], []), 'testkött', [], { avbockad: true }, ['t1'])
    const r = rad(lista(VECKA1, [t1, tillagning('t3', '2027-01-15')], status), 'testkött')
    expect(bekraftad(r)).toBe(false)
    expect(r.andring).toBe('Behovet har ökat med 600 g')
  })

  it('att bocka av och ta bort bocken i en annan period lämnar den aktiva listans bock orörd', () => {
    let status = bocka(lista(VECKA1, [t1, t2], []), 'testkött', [], { avbockad: true }, ['t1', 't2'])
    status = bocka(lista(VECKA2, [t1, t2], status), 'testkött', status, { avbockad: true }, ['t1', 't2'])
    expect(rad(lista(VECKA2, [t1, t2], status), 'testkött').avbockad).toBe(true)
    status = bocka(lista(VECKA2, [t1, t2], status), 'testkött', status, { avbockad: false }, ['t1', 't2'])
    expect(rad(lista(VECKA2, [t1, t2], status), 'testkött').avbockad).toBe(false)
    expect(rad(lista(VECKA1, [t1, t2], status), 'testkött').avbockad).toBe(true)
  })

  it('en lagad tillagning behåller sin bekräftelse; bara en raderad städas bort', () => {
    const lagad = { ...t1, status: 'lagad' as const }
    let status = bocka(lista({ fran: '2027-01-11', till: '2027-01-24' }, [t1, t2], []), 'testkött', [], { avbockad: true }, ['t1', 't2'])
    // t1 lagas. Testkött markeras hemma för t2 – bekräftelsen för t1 ska ligga kvar.
    status = bocka(lista({ fran: '2027-01-11', till: '2027-01-24' }, [lagad, t2], status), 'testkött', status, { finnsHemma: true, avbockad: false }, ['t1', 't2'])
    expect(Object.keys(status[0]?.bekraftat ?? {}).sort()).toEqual(['t1', 't2'])
    // Lagningen ångras: inget har ökat.
    expect(rad(lista({ fran: '2027-01-11', till: '2027-01-24' }, [t1, t2], status), 'testkött')).toMatchObject({ andring: null })
    expect(bekraftad(rad(lista({ fran: '2027-01-11', till: '2027-01-24' }, [t1, t2], status), 'testkött'))).toBe(true)
    // t1 raderas: nästa ändring städar bort den.
    status = bocka(lista({ fran: '2027-01-11', till: '2027-01-24' }, [t2], status), 'testkött', status, { avbockad: true, finnsHemma: false }, ['t2'])
    expect(Object.keys(status[0]?.bekraftat ?? {})).toEqual(['t2'])
  })

  it('återkommande varor bekräftas per vecka, inte per dag', () => {
    const mjolk: AterkommandeVara = { id: 'a1', namn: 'testmjölk', mangd: 2, enhet: 'l', kategori: null, aktiv: true, skapad: NU, andrad: NU }
    const status = bocka(lista({ fran: '2027-01-11', till: '2027-01-17' }, [], [], { aterkommande: [mjolk] }), 'testmjölk', [], { avbockad: true }, [])
    // Dagen efter är perioden 12–17 januari: samma vecka, bocken står kvar.
    expect(rad(lista({ fran: '2027-01-12', till: '2027-01-17' }, [], status, { aterkommande: [mjolk] }), 'testmjölk').avbockad).toBe(true)
    // Nästa vecka är det ett nytt inköp.
    expect(bekraftad(rad(lista(VECKA2, [], status, { aterkommande: [mjolk] }), 'testmjölk'))).toBe(false)
  })
})

describe('V2: perioder för vyerna', () => {
  it('nästa planerade rätt efter den aktiva perioden, med veckan att visa', () => {
    const t = [tillagning('t1', '2026-12-21'), tillagning('t2', '2026-12-29'), tillagning('t0', '2026-12-22', 4, FIKTIV_TESTGRYTA, 'lagad')]
    expect(nastaEfterPerioden(t, '2026-12-20')).toEqual({ datum: '2026-12-21', fran: '2026-12-21', till: '2026-12-27' })
    // En egen period till onsdag: visa resten av veckan efter perioden.
    expect(nastaEfterPerioden(t, '2026-12-23')).toEqual({ datum: '2026-12-29', fran: '2026-12-28', till: '2027-01-03' })
    expect(nastaEfterPerioden([tillagning('t1', '2026-12-24')], '2026-12-22')).toEqual({ datum: '2026-12-24', fran: '2026-12-23', till: '2026-12-27' })
    expect(nastaEfterPerioden(t, '2027-01-10')).toBeNull()
  })

  it('Vecka: vald veckas datum, från i dag om veckan har börjat', () => {
    expect(veckansInkopsperiod('2026-12-14', '2026-12-17')).toEqual({ fran: '2026-12-17', till: '2026-12-20' })
    expect(veckansInkopsperiod('2026-12-21', '2026-12-17')).toEqual({ fran: '2026-12-21', till: '2026-12-27' })
    expect(veckansInkopsperiod('2026-12-07', '2026-12-17')).toBeNull()
  })
})
