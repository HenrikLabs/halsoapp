import { describe, expect, it } from 'vitest'
import type { Ingrediens, Kategori, Tillagning } from '../db/typer'
import { FIKTIV_TESTGRYTA, fiktivtRecept } from '../test/fiktivdata'
import { Arbetskopia, TOMT_PLANLAGE } from './andringar'
import { byggInkopslista, forvaldPeriod, handlaforlopp, mangdtext, normaliseraMangd, visaMangd, type Inkopsindata } from './inkopslista'
import { bekraftaDag } from './maltider'
import { foreslaFordelning, planeraTillagning } from './tillagning'

const NU = '2027-01-10T18:00:00+01:00'
const ing = (namn: string, mangd: number | null, enhet: Ingrediens['enhet'], kategori: string | null = null, basvara = false): Ingrediens => ({
  namn,
  mangd,
  enhet,
  kategori,
  basvara,
  anteckning: null,
})

const GRATANG = fiktivtRecept({
  id: 'r-gratang',
  namn: 'Testgratäng',
  portioner: 4,
  ingredienser: [
    ing('kycklingfilé', 600, 'g', 'Kött och chark'),
    ing('potatis', 800, 'g', 'Frukt och grönt'),
    ing('gul lök', 1, 'st', 'Frukt och grönt'),
    ing('matlagningsgrädde', 2, 'dl', 'Mejeri och ägg'),
    ing('salt', 1, 'tsk', 'Kryddor', true),
    ing('svartpeppar', null, null, 'Kryddor', true),
  ],
})

const WOK = fiktivtRecept({
  id: 'r-wok',
  namn: 'Testwok',
  portioner: 2,
  ingredienser: [ing('Kycklingfilé', 2, 'st', 'Kött och chark'), ing('gul  lök', 0.5, 'st', 'Frukt och grönt'), ing('soja', 3, 'msk', 'Skafferi'), ing('chili', null, null, 'Kryddor')],
})

const KATEGORIER: Kategori[] = ['Frukt och grönt', 'Kött och chark', 'Mejeri och ägg', 'Skafferi', 'Kryddor'].map((namn, i) => ({
  id: `k${i}`,
  namn,
  ordning: i,
  skapad: NU,
  andrad: NU,
}))

function tillagning(id: string, receptId: string, receptNamn: string, datum: string, portioner: number, status: Tillagning['status'] = 'planerad'): Tillagning {
  return { id, receptId, receptNamn, naringPerPortion: GRATANG.naringPerPortion, datum, portioner, status, lagadDatum: null, betyg: null, betygAnteckning: null, skapad: NU, andrad: NU }
}

function indata(andra: Partial<Inkopsindata> = {}): Inkopsindata {
  return {
    fran: '2027-01-10',
    till: '2027-01-17',
    tillagningar: [],
    recept: [GRATANG, WOK],
    aterkommande: [],
    egna: [],
    basvaror: [],
    kategorier: KATEGORIER,
    varukategorier: new Map(),
    status: [],
    ...andra,
  }
}

const alla = (l: ReturnType<typeof byggInkopslista>) => l.sektioner.flatMap((s) => s.rader)
const rad = (l: ReturnType<typeof byggInkopslista>, namn: string) =>
  [...alla(l), ...l.kollaHemma, ...l.iKorgen, ...l.finnsHemma].find((r) => r.namn.toLowerCase() === namn)

describe('enheter', () => {
  it('normaliserar vikt, volym och styck', () => {
    expect(normaliseraMangd(1.5, 'kg')).toEqual({ grupp: 'vikt', mangd: 1500 })
    expect(normaliseraMangd(2, 'dl')).toEqual({ grupp: 'volym', mangd: 200 })
    expect(normaliseraMangd(1, 'msk')).toEqual({ grupp: 'volym', mangd: 15 })
    expect(normaliseraMangd(1, 'tsk')).toEqual({ grupp: 'volym', mangd: 5 })
    expect(normaliseraMangd(1, 'krm')).toEqual({ grupp: 'volym', mangd: 1 })
    expect(normaliseraMangd(1, 'l')).toEqual({ grupp: 'volym', mangd: 1000 })
    expect(normaliseraMangd(3, 'st')).toEqual({ grupp: 'st', mangd: 3 })
    expect(normaliseraMangd(3, null)).toEqual({ grupp: 'utan', mangd: 3 })
  })

  it('visar i lämplig enhet', () => {
    expect(visaMangd('vikt', 1200)).toBe('1,2 kg')
    expect(visaMangd('vikt', 150)).toBe('150 g')
    expect(visaMangd('volym', 1500)).toBe('1,5 l')
    expect(visaMangd('volym', 250)).toBe('2,5 dl')
    // Köksmått för små volymer, räknat i ml i bakgrunden.
    expect(visaMangd('volym', 60)).toBe('0,6 dl')
    expect(visaMangd('volym', 50)).toBe('0,5 dl')
    expect(visaMangd('volym', 45)).toBe('3 msk')
    expect(visaMangd('volym', 22.5)).toBe('1 ½ msk')
    expect(visaMangd('volym', 15)).toBe('1 msk')
    expect(visaMangd('volym', 10)).toBe('2 tsk')
    expect(visaMangd('volym', 7.5)).toBe('1 ½ tsk')
    expect(visaMangd('volym', 5)).toBe('1 tsk')
    expect(visaMangd('volym', 2)).toBe('2 krm')
    expect(visaMangd('volym', 0.5)).toBe('½ krm')
    expect(visaMangd('st', 1.5)).toBe('1 ½ st')
  })

  it('avrundar först och väljer enhet sedan (S9)', () => {
    expect(visaMangd('vikt', 999.6)).toBe('1 kg')
    expect(visaMangd('vikt', 999.4)).toBe('999 g')
    expect(visaMangd('vikt', 1250)).toBe('1,25 kg')
    expect(visaMangd('vikt', 1234.4)).toBe('1,23 kg')
    expect(visaMangd('vikt', 2000)).toBe('2 kg')
    expect(visaMangd('volym', 999.6)).toBe('1 l')
    expect(visaMangd('volym', 996)).toBe('1 l')
    expect(visaMangd('volym', 990)).toBe('9,9 dl')
    expect(visaMangd('volym', 1250)).toBe('1,25 l')
    expect(visaMangd('volym', 14.9)).toBe('1 msk')
    expect(visaMangd('volym', 4.9)).toBe('1 tsk')
  })

  it('avrundar styck uppåt till närmaste halva (S9)', () => {
    expect(visaMangd('st', 1 / 3)).toBe('½ st')
    expect(visaMangd('st', 0.1)).toBe('½ st')
    expect(visaMangd('st', 1.2)).toBe('1 ½ st')
    expect(visaMangd('st', 2)).toBe('2 st')
    expect(visaMangd('st', 3 * (2 / 3))).toBe('2 st')
    expect(visaMangd('st', 2.6)).toBe('3 st')
  })

  it('slår aldrig ihop olika enhetsgrupper tyst', () => {
    expect(mangdtext(new Map([['vikt', 150], ['st', 2]]), false)).toBe('2 st + 150 g')
    expect(mangdtext(new Map(), true)).toBe('efter behov')
    expect(mangdtext(new Map([['vikt', 100]]), true)).toBe('100 g + efter behov')
  })
})

describe('inköpslistan', () => {
  it('skalar efter tillagningens portioner och summerar samma råvara från olika recept', () => {
    const l = byggInkopslista(
      indata({
        tillagningar: [tillagning('t1', GRATANG.id, GRATANG.namn, '2027-01-10', 8), tillagning('t2', WOK.id, WOK.namn, '2027-01-12', 2)],
      }),
    )
    expect(rad(l, 'kycklingfilé')?.mangdtext).toBe('2 st + 1,2 kg')
    expect(rad(l, 'potatis')?.mangdtext).toBe('1,6 kg')
    expect(rad(l, 'gul lök')?.mangdtext).toBe('2 ½ st')
    expect(rad(l, 'gul lök')?.recept).toEqual(['Testgratäng', 'Testwok'])
    expect(rad(l, 'matlagningsgrädde')?.mangdtext).toBe('4 dl')
    expect(rad(l, 'soja')?.mangdtext).toBe('3 msk')
    expect(rad(l, 'chili')?.mangdtext).toBe('efter behov')
    expect(l.tillagningar).toBe(2)
  })

  it('basvaror hamnar under Kolla hemma, kategorierna i butikens ordning', () => {
    const l = byggInkopslista(
      indata({ tillagningar: [tillagning('t1', GRATANG.id, GRATANG.namn, '2027-01-10', 4)], basvaror: ['gul lök'] }),
    )
    expect(l.kollaHemma.map((r) => r.namn)).toEqual(['gul lök', 'salt', 'svartpeppar'])
    expect(l.sektioner.map((s) => s.namn)).toEqual(['Frukt och grönt', 'Kött och chark', 'Mejeri och ägg'])
    expect(l.kvar).toBe(3)
  })

  it('tar bara med planerade tillagningar inom perioden', () => {
    const l = byggInkopslista(
      indata({
        tillagningar: [
          tillagning('t1', GRATANG.id, GRATANG.namn, '2027-01-09', 4),
          tillagning('t2', GRATANG.id, GRATANG.namn, '2027-01-18', 4),
          tillagning('t3', GRATANG.id, GRATANG.namn, '2027-01-12', 4, 'lagad'),
        ],
      }),
    )
    expect(alla(l)).toEqual([])
    expect(l.tillagningar).toBe(0)
  })

  it('avbockade varor ligger i korgen, det som finns hemma för sig', () => {
    const l = byggInkopslista(
      indata({
        tillagningar: [tillagning('t1', GRATANG.id, GRATANG.namn, '2027-01-10', 4)],
        status: [
          { nyckel: 'potatis', avbockad: true, finnsHemma: false, bekraftat: { t1: { mangder: { vikt: 800 }, efterBehov: false, hemma: false } }, skapad: NU, andrad: NU },
          { nyckel: 'matlagningsgrädde', avbockad: false, finnsHemma: true, bekraftat: { t1: { mangder: { volym: 200 }, efterBehov: false, hemma: true } }, skapad: NU, andrad: NU },
        ],
      }),
    )
    expect(l.iKorgen.map((r) => r.namn)).toEqual(['potatis'])
    expect(l.finnsHemma.map((r) => r.namn)).toEqual(['matlagningsgrädde'])
    expect(alla(l).map((r) => r.namn)).toEqual(['gul lök', 'kycklingfilé'])
  })

  it('återkommande och egna varor, och en flyttad vara minns sin kategori', () => {
    const l = byggInkopslista(
      indata({
        tillagningar: [tillagning('t1', GRATANG.id, GRATANG.namn, '2027-01-10', 4)],
        aterkommande: [
          { id: 'a1', namn: 'Mjölk', mangd: 1, enhet: 'l', kategori: 'k2', aktiv: true, skapad: NU, andrad: NU },
          { id: 'a2', namn: 'Potatis', mangd: 200, enhet: 'g', kategori: null, aktiv: true, skapad: NU, andrad: NU },
          { id: 'a3', namn: 'Pausad', mangd: 1, enhet: 'st', kategori: null, aktiv: false, skapad: NU, andrad: NU },
        ],
        egna: [{ id: 'e1', text: 'Diskmedel', kategori: null, avbockad: false, skapad: NU, andrad: NU }],
        varukategorier: new Map([['kycklingfilé', 'k3']]),
      }),
    )
    expect(rad(l, 'mjölk')).toMatchObject({ mangdtext: '1 l', aterkommande: true, kategoriId: 'k2' })
    expect(rad(l, 'potatis')?.mangdtext).toBe('1 kg')
    expect(rad(l, 'pausad')).toBeUndefined()
    expect(rad(l, 'diskmedel')).toMatchObject({ nyckel: 'egen:e1', egenVaraId: 'e1', kategoriId: null })
    expect(l.sektioner.at(-1)?.namn).toBe('Utan kategori')
    expect(rad(l, 'kycklingfilé')?.kategoriId).toBe('k3')
  })

  it('en tillagning vars recept saknas visas som saknad', () => {
    const l = byggInkopslista(indata({ tillagningar: [tillagning('t1', 'borta', 'Bortglömd rätt', '2027-01-10', 4)] }))
    expect(l.saknarRecept).toEqual(['Bortglömd rätt'])
  })

  it('förvald period: i dag till och med nästa söndag', () => {
    expect(forvaldPeriod('2027-01-13')).toEqual({ fran: '2027-01-13', till: '2027-01-17' })
    expect(forvaldPeriod('2027-01-10')).toEqual({ fran: '2027-01-10', till: '2027-01-17' })
  })
})

describe('scenario: gratäng på söndag, fyra portioner, tre äts och en fryses', () => {
  it('inköpslistan räknar ingredienserna en gång, för fyra portioner', () => {
    const kopia = new Arbetskopia(TOMT_PLANLAGE, NU)
    let n = 0
    const id = () => `id-${++n}`
    planeraTillagning(kopia, GRATANG, '2027-01-10', 4, foreslaFordelning(kopia.lage(), '2027-01-10', 4, 3), id)
    const lage = kopia.lage()
    expect(lage.maltider).toHaveLength(3)
    expect(lage.portioner.filter((p) => p.plats === 'frys')).toHaveLength(1)

    const l = byggInkopslista(indata({ tillagningar: lage.tillagningar }))
    expect(rad(l, 'kycklingfilé')?.mangdtext).toBe('600 g')
    expect(rad(l, 'potatis')?.mangdtext).toBe('800 g')
    expect(rad(l, 'gul lök')?.mangdtext).toBe('1 st')
    expect(rad(l, 'matlagningsgrädde')?.mangdtext).toBe('2 dl')
    expect(rad(l, 'salt')?.mangdtext).toBe('1 tsk')

    // När gratängen är lagad (Ja på söndagen) försvinner den från listan.
    bekraftaDag(kopia, '2027-01-10')
    expect(byggInkopslista(indata({ tillagningar: kopia.lage().tillagningar })).kvar).toBe(0)
  })
})

describe('handlaforlopp', () => {
  it('räknar Kolla hemma som kvar och det i korgen i totalen', () => {
    const rad = { nyckel: 'x' } as unknown as Parameters<typeof handlaforlopp>[0]['iKorgen'][number]
    expect(handlaforlopp({ kvar: 14, kollaHemma: [rad, rad], iKorgen: [rad] })).toEqual({ kvar: 16, av: 17, iKorgen: 1 })
  })
  it('tom lista ger noll av noll', () => {
    expect(handlaforlopp({ kvar: 0, kollaHemma: [], iKorgen: [] })).toEqual({ kvar: 0, av: 0, iKorgen: 0 })
  })
})

describe('P1: valt antal portioner följer med till inköpslistan', () => {
  it('receptet är för 4 med 600 g, 6 planerade portioner ger 900 g – och receptet ändras inte', () => {
    const fore = structuredClone(FIKTIV_TESTGRYTA)
    const kopia = new Arbetskopia(TOMT_PLANLAGE, NU)
    let n = 0
    const id = () => `id-${++n}`
    planeraTillagning(kopia, FIKTIV_TESTGRYTA, '2027-01-10', 6, foreslaFordelning(kopia.lage(), '2027-01-10', 6, 3), id)
    const lage = kopia.lage()
    expect(lage.tillagningar[0]?.portioner).toBe(6)
    expect(lage.portioner).toHaveLength(6)

    const l = byggInkopslista(indata({ tillagningar: lage.tillagningar, recept: [FIKTIV_TESTGRYTA] }))
    expect(rad(l, 'testkött')?.mangdtext).toBe('900 g')
    expect(rad(l, 'krossade tomater')?.mangdtext).toBe('600 g')
    expect(FIKTIV_TESTGRYTA).toEqual(fore)
  })
})
