/** Fas 7d: källor, kategori, bildfil, näringsstatus och provlagat. All data är påhittad. */
import { describe, expect, it } from 'vitest'
import type { Maltid, Recept } from '../db/typer'
import { FIKTIVT_RECEPT, fiktivtRecept } from '../test/fiktivdata'
import { andelse, arGiltigBildfil, bildfilVarning, bildvarningar, foreslaBildfil, formatForTyp } from './bildfil'
import { matchaBilder, matchaFilnamn } from './bildmatchning'
import { receptfakta } from './fakta'
import { formularFranRecept, receptFranFormular } from './formular'
import {
  exporteraRecept,
  paverkanText,
  planeradPaverkan,
  planeraReceptimport,
  tillampaReceptval,
  tolkaImporttext,
  valideraRecept,
  type Receptpost,
} from './import'
import { arNaringsdatabas, delaKalla } from './kalla'
import { KATEGORIER, kategoriOchTaggar, receptsymbol, tolkaKategori, visadKategori } from './kategori'
import { antalFilter, filtreraRecept, TOMT_FILTER } from './lista'
import { provlagat, provlagatText } from './status'

const NU = '2027-01-10T19:30:00+01:00'

const RADATA = {
  namn: 'Testgryta från påhittade köket',
  portioner: 4,
  ingredienser: [{ namn: 'testlök', mangd: 1, enhet: 'st' }],
  instruktioner: ['Steg ett.'],
  naringPerPortion: { kcal: 500, protein: 48, kolhydrater: 40, fett: 15, fiber: 5 },
  kalla: 'Påhittade köket',
  upphovsperson: 'Kim Exempel',
  receptUrl: 'https://example.com/testgryta',
  naringskalla: 'Matvaretabellen',
  anpassning: 'Mindre grädde.',
  kategori: 'gryta',
  bildfil: 'testgryta.jpg',
  bildkalla: 'Eget foto',
  naringsstatus: 'beraknat',
}

/** Kopia av ett objekt utan de angivna fälten. */
const utan = (o: Record<string, unknown>, ...falt: string[]) => Object.fromEntries(Object.entries(o).filter(([n]) => !falt.includes(n)))

const validera = (d: unknown, nr = 1) => valideraRecept(d, nr, NU, () => `id-${nr}`)

describe('delaKalla (migrering till schemaversion 8)', () => {
  it('delar ”X, näring från Y” i källa och näringskälla', () => {
    expect(delaKalla('AI-coach, näring från Livsmedelsverket')).toEqual({ kalla: 'AI-coach', naringskalla: 'Livsmedelsverket' })
    expect(delaKalla('AI-coach, näring från Livsmedelsverket, fetaost uppskattad')).toEqual({ kalla: 'AI-coach', naringskalla: 'Livsmedelsverket, fetaost uppskattad' })
    expect(delaKalla('Påhittade köket – näringsvärden från Matvaretabellen')).toEqual({ kalla: 'Påhittade köket', naringskalla: 'Matvaretabellen' })
    expect(delaKalla('AI-coach (näring: Matvaretabellen)')).toEqual({ kalla: 'AI-coach', naringskalla: 'Matvaretabellen' })
  })

  it('bara näringskälla när texten bara handlar om näringen', () => {
    expect(delaKalla('Näring från Livsmedelsverket')).toEqual({ kalla: null, naringskalla: 'Livsmedelsverket' })
    expect(delaKalla('Matvaretabellen')).toEqual({ kalla: null, naringskalla: 'Matvaretabellen' })
    expect(delaKalla('Livsmedelsverket')).toEqual({ kalla: null, naringskalla: 'Livsmedelsverket' })
    expect(arNaringsdatabas('Matvaretabellen 2024')).toBe(true)
  })

  it('allt annat är receptets källa – även bara ”AI-coach”', () => {
    expect(delaKalla('AI-coach')).toEqual({ kalla: 'AI-coach', naringskalla: null })
    expect(delaKalla('Egen')).toEqual({ kalla: 'Egen', naringskalla: null })
    expect(delaKalla('Exempel')).toEqual({ kalla: 'Exempel', naringskalla: null })
    expect(delaKalla('Påhittade köket')).toEqual({ kalla: 'Påhittade köket', naringskalla: null })
    expect(delaKalla('Näringsrik husmanskost')).toEqual({ kalla: 'Näringsrik husmanskost', naringskalla: null })
    expect(delaKalla(null)).toEqual({ kalla: null, naringskalla: null })
    expect(delaKalla('  ')).toEqual({ kalla: null, naringskalla: null })
  })
})

describe('kategori', () => {
  it('tolkar värde, namn och synonymer', () => {
    expect(tolkaKategori('gratang')).toBe('gratang')
    expect(tolkaKategori('Gratäng')).toBe('gratang')
    expect(tolkaKategori('Ugnsrätt')).toBe('ugnsratt')
    expect(tolkaKategori('grytor')).toBe('gryta')
    expect(tolkaKategori('Tacos och wraps')).toBe('tacos')
    expect(tolkaKategori('Övrigt')).toBe('ovrigt')
    expect(tolkaKategori('dessert')).toBeNull()
    for (const k of KATEGORIER) expect(tolkaKategori(k)).toBe(k)
  })

  it('vald kategori används, annars räknas den fram ur namn och taggar som förut', () => {
    const r = { namn: 'Testlasagne', taggar: [], tillagningssatt: null }
    expect(receptsymbol(r)).toBe('pasta')
    expect(receptsymbol({ ...r, kategori: 'soppa' })).toBe('soppa')
    expect(receptsymbol({ ...r, kategori: 'gratang' })).toBe('gratang')
    expect(visadKategori({ ...r, kategori: null })).toBe('pasta')
    expect(visadKategori({ ...r, namn: 'Testgratäng', kategori: null })).toBe('gratang')
    expect(visadKategori({ ...r, namn: 'Testpaj', kategori: null })).toBe('ugnsratt')
    expect(visadKategori({ ...r, kategori: 'gratang' })).toBe('gratang')
  })

  it('taggraden upprepar inte kategorin', () => {
    const r = { namn: 'Testgratäng', tillagningssatt: null, kategori: 'gratang' as const }
    expect(kategoriOchTaggar({ ...r, taggar: ['vardag', 'gratäng', 'Gratänger', 'meal prep'] })).toEqual(['Gratäng', 'Vardag', 'Meal prep'])
    expect(kategoriOchTaggar({ ...r, kategori: null, taggar: ['soppa', 'vardag'] })).toEqual(['Gratäng', 'Soppa', 'Vardag'])
  })
})

describe('bildfil – filnamnsstandard', () => {
  it('godkänner bara a–z, 0–9, bindestreck och jpg, png eller webp', () => {
    for (const ok of ['kycklinggratang.jpg', 'chili-con-carne.png', 'pasta-2.webp', 'a.jpg']) expect(arGiltigBildfil(ok), ok).toBe(true)
    for (const fel of ['Kycklinggratang.jpg', 'kycklinggratäng.jpg', 'kyckling gratang.jpg', 'kyckling_gratang.jpg', 'kyckling--gratang.jpg', '-gratang.jpg', 'gratang.jpeg', 'gratang.JPG', 'gratang.gif', 'gratang', 'gratäng!.png']) {
      expect(arGiltigBildfil(fel), fel).toBe(false)
    }
  })

  it('föreslår ett filnamn ur receptnamnet: å, ä → a, ö → o, mellanslag → bindestreck', () => {
    expect(foreslaBildfil('Kycklinggratäng med potatis')).toBe('kycklinggratang-med-potatis.jpg')
    expect(foreslaBildfil('Ört- & ostpaj!', 'png')).toBe('ort-ostpaj.png')
    expect(foreslaBildfil('Testgryta', 'jpeg')).toBe('testgryta.jpg')
  })

  it('varnar med förslag men godkänner standarden', () => {
    expect(bildfilVarning('testgryta.jpg')).toBeNull()
    expect(bildfilVarning('Testgryta Röd.JPG')).toBe('Bildfilen ”Testgryta Röd.JPG” får bara innehålla a–z, 0–9 och bindestreck, med gemener. Förslag: testgryta-rod.jpg.')
    expect(bildfilVarning('testgryta.jpeg')).toContain('ska sluta på .jpg')
    expect(bildfilVarning('testgryta.heic')).toContain('har ändelsen .heic')
    expect(bildfilVarning('testgryta')).toContain('saknar filändelse')
  })

  it('formatet ska stämma med ändelsen', () => {
    expect(formatForTyp('image/jpeg')).toBe('jpg')
    expect(formatForTyp('image/heic')).toBeNull()
    expect(andelse('mapp/Testgryta.JPEG')).toBe('jpeg')
    expect(bildvarningar('testgryta.jpg', 'image/jpeg')).toEqual([])
    expect(bildvarningar('testgryta.jpeg', 'image/jpeg')).toHaveLength(1)
    expect(bildvarningar('testgryta.png', 'image/jpeg')).toEqual(['Filen är JPG men slutar på .png.'])
  })
})

describe('bildmatchning: bildfil först, receptnamnet som reserv', () => {
  const RECEPT = [
    { id: 'a', namn: 'Kycklinggratäng', bildfil: 'gratang-a.jpg' },
    { id: 'b', namn: 'Testgryta', bildfil: 'kycklinggratang.jpg' },
    { id: 'c', namn: 'Chili con carne', bildfil: null },
  ]

  it('exakt bildfil vinner över receptnamnet, och versaler spelar ingen roll', () => {
    expect(matchaFilnamn('kycklinggratang.jpg', RECEPT)).toMatchObject({ status: 'saker', receptId: 'b', via: 'bildfil', notis: null })
    expect(matchaFilnamn('Bilder/KYCKLINGGRATANG.JPG', RECEPT)).toMatchObject({ status: 'saker', receptId: 'b', via: 'bildfil' })
  })

  it('samma namn med annan ändelse eller ”(1)” räknas som samma bildfil, med en notis', () => {
    expect(matchaFilnamn('kycklinggratang.webp', RECEPT)).toMatchObject({ status: 'saker', receptId: 'b', via: 'bildfil', notis: 'Receptets bildfil är kycklinggratang.jpg – filen heter kycklinggratang.webp.' })
    expect(matchaFilnamn('kycklinggratang (1).jpg', RECEPT)).toMatchObject({ status: 'saker', receptId: 'b', via: 'bildfil' })
  })

  it('utan träff på bildfil används receptnamnet: å, ä, ö, mellanslag, bindestreck och specialtecken', () => {
    expect(matchaFilnamn('chili-con-carne.jpg', RECEPT)).toMatchObject({ status: 'saker', receptId: 'c', via: 'namn' })
    expect(matchaFilnamn('Chili con carne!.png', RECEPT)).toMatchObject({ status: 'saker', receptId: 'c', via: 'namn' })
    expect(matchaFilnamn('chili_con_carne.webp', RECEPT)).toMatchObject({ status: 'saker', receptId: 'c', via: 'namn' })
    expect(matchaFilnamn('Kycklinggratäng.jpg', [{ id: 'x', namn: 'Kycklinggratäng', bildfil: null }])).toMatchObject({ status: 'saker', receptId: 'x', via: 'namn' })
    expect(matchaFilnamn('IMG_4711.jpg', RECEPT)).toMatchObject({ status: 'ingen', via: null })
  })

  it('två recept med samma bildfil ger ”flera”', () => {
    const dubbel = [...RECEPT, { id: 'd', namn: 'Annat', bildfil: 'kycklinggratang.jpg' }]
    expect(matchaFilnamn('kycklinggratang.jpg', dubbel)).toMatchObject({ status: 'flera', receptId: null, kandidater: ['b', 'd'], via: 'bildfil' })
  })

  it('matchaBilder markerar två bilder till samma recept', () => {
    const m = matchaBilder(['kycklinggratang.jpg', 'kycklinggratang.png'], RECEPT)
    expect(m.map((x) => x.sammaReceptSom)).toEqual([null, 0])
  })
})

describe('import av de nya fälten', () => {
  it('läser alla nya fält utan varningar', () => {
    const v = validera(RADATA)
    expect(v.fel).toEqual([])
    expect(v.varningar).toEqual([])
    expect(v.okandaFalt).toEqual([])
    expect(v.recept).toMatchObject({
      kalla: 'Påhittade köket',
      upphovsperson: 'Kim Exempel',
      receptUrl: 'https://example.com/testgryta',
      naringskalla: 'Matvaretabellen',
      anpassning: 'Mindre grädde.',
      kategori: 'gryta',
      bildfil: 'testgryta.jpg',
      bildkalla: 'Eget foto',
      naringsstatus: 'beraknat',
    })
  })

  it('saknade fält blir null och näringsstatus uppskattat', () => {
    const bara = utan(RADATA, 'kalla', 'upphovsperson', 'receptUrl', 'naringskalla', 'anpassning', 'kategori', 'bildfil', 'bildkalla', 'naringsstatus')
    const v = validera(bara)
    expect(v.varningar).toEqual([])
    expect(v.recept).toMatchObject({ kalla: null, upphovsperson: null, receptUrl: null, naringskalla: null, anpassning: null, kategori: null, bildfil: null, bildkalla: null, naringsstatus: 'uppskattat' })
  })

  it('accepterar alla tre näringsstatusar, även kontrollerat', () => {
    for (const s of ['uppskattat', 'beraknat', 'kontrollerat'] as const) expect(validera({ ...RADATA, naringsstatus: s }).recept?.naringsstatus).toBe(s)
    expect(validera({ ...RADATA, naringsstatus: 'Beräknat' }).recept?.naringsstatus).toBe('beraknat')
  })

  it('varnar men stoppar inte: okänd status, okänd kategori, länk som inte är http och bildfil utanför standarden', () => {
    const v = validera({ ...RADATA, naringsstatus: 'säker', kategori: 'dessert', receptUrl: 'javascript:alert(1)', bildfil: 'Testgryta.JPG' })
    expect(v.fel).toEqual([])
    expect(v.recept).toMatchObject({ naringsstatus: 'uppskattat', kategori: null, receptUrl: null, bildfil: 'Testgryta.JPG' })
    expect(v.varningar).toHaveLength(4)
    expect(v.varningar.join(' ')).toContain('Förslag: testgryta.jpg')
  })

  it('varnar men stoppar inte för taggar som inte står i listan', () => {
    const v = validera({ ...RADATA, taggar: ['Vardag', 'Testtagg', 'meal prep', 'testtagg', 'Annan testtagg'] })
    expect(v.fel).toEqual([])
    expect(v.recept?.taggar).toEqual(['vardag', 'testtagg', 'meal prep', 'annan testtagg'])
    expect(v.varningar).toEqual(['Taggarna ”testtagg”, ”annan testtagg” står inte i listan över taggar (Vardag, Helg, Meal prep, Frysvänligt). Receptet importeras ändå.'])
    expect(validera({ ...RADATA, taggar: ['Helg', 'Frysvänligt'] }).varningar).toEqual([])
  })

  it('varnar för en bildfil som redan används av ett annat recept eller två gånger i importen', () => {
    const befintligt = fiktivtRecept({ id: 'r1', namn: 'Annat testrecept', bildfil: 'testgryta.jpg' })
    const plan = planeraReceptimport([befintligt], [validera(RADATA, 1), validera({ ...RADATA, namn: 'Testgryta två' }, 2)])
    expect(plan[0]?.validering.varningar).toEqual(['Bildfilen ”testgryta.jpg” används redan av ”Annat testrecept”. Filnamnet ska vara unikt.'])
    expect(plan[1]?.validering.varningar).toEqual(['Bildfilen ”testgryta.jpg” används också av ”Testgryta från påhittade köket” i importen. Filnamnet ska vara unikt.'])
  })

  it('samma bildfil på receptet som ersätts är ingen krock', () => {
    const befintligt = fiktivtRecept({ id: 'r1', namn: RADATA.namn, bildfil: 'testgryta.jpg' })
    const plan = planeraReceptimport([befintligt], [validera(RADATA)])
    expect(plan[0]?.validering.varningar).toEqual([])
  })

  it('exporten har med de nya fälten och kan importeras igen likadant', () => {
    const r = validera(RADATA).recept as Recept
    const [kuvert] = tolkaImporttext(exporteraRecept([r])).kuvert
    const igen = validera(kuvert?.data[0])
    expect(igen.varningar).toEqual([])
    expect({ ...igen.recept, id: r.id }).toEqual(r)
  })
})

describe('ersätt vid import', () => {
  const befintligt = fiktivtRecept({
    id: 'gammal',
    namn: RADATA.namn,
    betyg: 5,
    favorit: true,
    anteckningar: 'Mer testost.',
    bildfil: 'gammal-bild.jpg',
    bildkalla: 'Eget foto',
    kategori: 'gratang',
  })

  it('behåller bildfil, bildkälla och kategori när importen saknar dem – och räknar dem inte som ändrade', () => {
    const plan = planeraReceptimport([befintligt], [validera({ ...utan(RADATA, 'bildfil', 'bildkalla', 'kategori'), portioner: 6 })])
    const post = plan[0] as Extract<Receptpost, { grupp: 'dubblett' }>
    expect(post.andradeFalt).not.toContain('bildfil')
    expect(post.andradeFalt).not.toContain('kategori')
    const { ersatta, andringar } = tillampaReceptval(plan, () => 'ersatt', [befintligt])
    expect(ersatta[0]).toMatchObject({ id: 'gammal', portioner: 6, betyg: 5, favorit: true, anteckningar: 'Mer testost.', bildfil: 'gammal-bild.jpg', bildkalla: 'Eget foto', kategori: 'gratang' })
    expect(andringar?.gammal).toContain('portioner')
  })

  it('tar importens bildfil och kategori när de finns', () => {
    const plan = planeraReceptimport([befintligt], [validera(RADATA)])
    const { ersatta } = tillampaReceptval(plan, () => 'ersatt', [befintligt])
    expect(ersatta[0]).toMatchObject({ bildfil: 'testgryta.jpg', kategori: 'gryta', betyg: 5 })
  })

  it('förhandsgranskningen visar hur många planerade tillagningar och måltider som får nya värden', () => {
    const tillagningar = [
      { id: 't1', receptId: 'gammal', status: 'planerad' as const },
      { id: 't2', receptId: 'gammal', status: 'lagad' as const },
      { id: 't3', receptId: 'annat', status: 'planerad' as const },
    ]
    const portioner = [
      { id: 'p1', tillagningId: 't1' },
      { id: 'p2', tillagningId: 't1' },
      { id: 'p3', tillagningId: 't2' },
    ]
    const maltid = (portionId: string, status: Maltid['status']) => ({ status, innehall: { sort: 'portion' as const, portionId } })
    const paverkan = planeradPaverkan(tillagningar, portioner, [maltid('p1', 'planerad'), maltid('p2', 'planerad'), maltid('p3', 'genomford')])
    expect(paverkan.get('gammal')).toEqual({ tillagningar: 1, maltider: 2 })
    expect(paverkanText(paverkan.get('gammal'))).toBe('1 planerad tillagning (2 måltider) får de nya värdena.')
    expect(paverkanText({ tillagningar: 2, maltider: 1 })).toBe('2 planerade tillagningar (1 måltid) får de nya värdena.')
    expect(paverkanText(undefined)).toBeNull()

    const plan = planeraReceptimport([befintligt], [validera({ ...RADATA, portioner: 6 })], paverkan)
    expect(plan[0]).toMatchObject({ grupp: 'dubblett', planerat: { tillagningar: 1, maltider: 2 } })
  })
})

describe('provlagat och näringsstatus i listan', () => {
  const recept = [
    fiktivtRecept({ id: 'a', namn: 'Test A', naringsstatus: 'uppskattat' }),
    fiktivtRecept({ id: 'b', namn: 'Test B', naringsstatus: 'beraknat' }),
    fiktivtRecept({ id: 'c', namn: 'Test C', naringsstatus: 'kontrollerat' }),
  ]
  const lagade = provlagat([
    { receptId: 'b', status: 'lagad' },
    { receptId: 'b', status: 'lagad' },
    { receptId: 'c', status: 'planerad' },
    { receptId: 'a', status: 'struken' },
  ])

  it('räknar bara lagade tillagningar', () => {
    expect(lagade).toEqual(new Map([['b', 2]]))
    expect(provlagatText(0)).toBeNull()
    expect(provlagatText(1)).toBe('Provlagat 1 gång')
    expect(provlagatText(3)).toBe('Provlagat 3 gånger')
  })

  it('filtrerar på näringsstatus och provlagade', () => {
    const ids = (f: Partial<typeof TOMT_FILTER>) => filtreraRecept(recept, { ...TOMT_FILTER, ...f }, new Set(), lagade).map((r) => r.id)
    expect(ids({})).toEqual(['a', 'b', 'c'])
    expect(ids({ naringsstatus: 'kontrollerat' })).toEqual(['c'])
    expect(ids({ provlagade: true })).toEqual(['b'])
    expect(antalFilter({ ...TOMT_FILTER, naringsstatus: 'beraknat', provlagade: true })).toBe(2)
  })

  it('näringen i listan visas alltid med ≈, även när den är kontrollerad', () => {
    const kontrollerat: Recept = { ...FIKTIVT_RECEPT, naringsstatus: 'kontrollerat' }
    expect(receptfakta(kontrollerat)).toMatch(/^≈ /)
  })
})

describe('receptformuläret med de nya fälten', () => {
  it('går fram och tillbaka med alla fält', () => {
    const r = validera(RADATA).recept as Recept
    expect(receptFranFormular(formularFranRecept(r), r, NU)).toEqual({ ok: true, recept: { ...r, andrad: NU } })
  })

  it('tomma fält blir null, kategori kan räknas fram och länken måste vara http eller https', () => {
    const f = formularFranRecept(FIKTIVT_RECEPT)
    const ok = receptFranFormular({ ...f, upphovsperson: '  ', kategori: '', naringsstatus: 'kontrollerat' }, FIKTIVT_RECEPT, NU)
    expect(ok.ok && ok.recept).toMatchObject({ upphovsperson: null, kategori: null, naringsstatus: 'kontrollerat' })
    const fel = receptFranFormular({ ...f, receptUrl: 'example.com' }, FIKTIVT_RECEPT, NU)
    expect(!fel.ok && fel.fel.receptUrl).toBeTruthy()
  })
})
