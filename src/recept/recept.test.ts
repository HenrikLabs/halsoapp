import { describe, expect, it } from 'vitest'
import type { Ingrediens } from '../db/typer'
import { fiktivtRecept } from '../test/fiktivdata'
import { extraheraInstruktion } from './aiInstruktion'
import { bytesIDataUrl, malstorlek } from './bildstorlek'
import { receptsymbol } from './kategori'
import { ingrediensTillRad, tolkaIngrediensrad, tolkaIngredienstext, tolkaMangd } from './ingrediensrad'
import { TOMT_FILTER, antalFilter, filtreraRecept, sorteraRecept, taggarIBiblioteket } from './lista'
import { proteintathet, rimlighetskontroll, rimlighetstext } from './naring'
import { formateraMangd, skalaIngredienser } from './skalning'
import { kompakt, matcharSok, normaliseraNamn, sokform } from './sok'
import { FORESLAGNA_TAGGAR, TAGGLISTA, allaTaggar, taggarUtanforListan, taggnamn, tolkaTaggtext, vaxlaTaggIText } from './taggar'
import { ingredienserISteg } from './steg'

const ingrediens = (namn: string, mangd: number | null, enhet: Ingrediens['enhet']): Ingrediens => ({
  namn,
  mangd,
  enhet,
  kategori: null,
  basvara: false,
  anteckning: null,
})

describe('sökform och namn', () => {
  it('tar bort diakritiska tecken och skiljetecken', () => {
    expect(sokform('Kycklinggratäng!')).toBe('kycklinggratang')
    expect(sokform('Crème fraîche & ost 17 %')).toBe('creme fraiche ost 17')
    expect(sokform('Grøt med blåbær')).toBe('grot med blabaer')
    expect(kompakt('Kyckling-gratäng med potatis')).toBe('kycklinggratangmedpotatis')
  })

  it('normaliserar namn för dubbletter men behåller å, ä och ö', () => {
    expect(normaliseraNamn('  Kycklinggratäng   MED potatis ')).toBe('kycklinggratäng med potatis')
    expect(normaliseraNamn('Kycklinggratang')).not.toBe(normaliseraNamn('Kycklinggratäng'))
  })

  it('söker på alla ord', () => {
    expect(matcharSok(' kycklinggratang potatis ', 'gratäng kyckl')).toBe(true)
    expect(matcharSok(' kycklinggratang potatis ', 'gratäng fisk')).toBe(false)
  })
})

describe('rimlighetskontroll', () => {
  it('godkänner näring som går ihop', () => {
    const r = rimlighetskontroll({ kcal: 500, protein: 48, kolhydrater: 40, fett: 15, fiber: 5 })
    expect(r.status).toBe('ok') // 192 + 160 + 135 + 10 = 497
  })

  it('flaggar avvikelse över 15 % med text', () => {
    const r = rimlighetskontroll({ kcal: 650, protein: 48, kolhydrater: 40, fett: 15, fiber: 5 })
    expect(r.status).toBe('avviker')
    expect(rimlighetstext(r)).toBe('Angivet 650 kcal, beräknat 497 kcal (+31 %).')
    const lag = rimlighetskontroll({ kcal: 300, protein: 48, kolhydrater: 40, fett: 15, fiber: 5 })
    expect(rimlighetstext(lag)).toBe('Angivet 300 kcal, beräknat 497 kcal (−40 %).')
  })

  it('kan inte kontrollera när något saknas – saknat är inte 0', () => {
    expect(rimlighetskontroll({ kcal: 500, protein: 48, kolhydrater: 40, fett: 15, fiber: null }).status).toBe('kanInteKontrolleras')
    expect(rimlighetskontroll({ kcal: null, protein: 48, kolhydrater: 40, fett: 15, fiber: 5 }).status).toBe('kanInteKontrolleras')
  })

  it('räknar proteintäthet', () => {
    expect(proteintathet({ kcal: 500, protein: 50, kolhydrater: null, fett: null, fiber: null })).toBe(10)
    expect(proteintathet({ kcal: null, protein: 50, kolhydrater: null, fett: null, fiber: null })).toBeNull()
  })
})

describe('portionsskalning', () => {
  const ingredienser = [ingrediens('potatis', 800, 'g'), ingrediens('salt', null, null), ingrediens('lök', 1, 'st')]

  it('räknar om mängderna och lämnar okänd mängd okänd', () => {
    const skalade = skalaIngredienser(ingredienser, 4, 6)
    expect(skalade.map((i) => i.mangd)).toEqual([1200, null, 1.5])
    expect(skalaIngredienser(ingredienser, 4, 1)[0]?.mangd).toBe(200)
  })

  it('visar mängder utan falsk precision', () => {
    expect(formateraMangd(533.33, 'g')).toBe('533 g')
    expect(formateraMangd(2.5, 'g')).toBe('2,5 g')
    expect(formateraMangd(1.5, 'st')).toBe('1 ½ st')
    expect(formateraMangd(0.75, 'tsk')).toBe('¾ tsk')
    expect(formateraMangd(0.66, 'msk')).toBe('¾ msk')
    expect(formateraMangd(2, 'dl')).toBe('2 dl')
    expect(formateraMangd(1.33, 'dl')).toBe('1,3 dl')
    expect(formateraMangd(1.97, 'st')).toBe('2 st')
    expect(formateraMangd(null, 'g')).toBe('')
    expect(formateraMangd(3, null)).toBe('3')
  })
})

describe('ingrediensrader', () => {
  it('tolkar mängd, enhet, namn och anteckning', () => {
    expect(tolkaIngrediensrad('600 g kycklingfilé, tärnad')?.ingrediens).toMatchObject({
      namn: 'kycklingfilé',
      mangd: 600,
      enhet: 'g',
      anteckning: 'tärnad',
    })
    expect(tolkaIngrediensrad('1,5 dl matlagningsgrädde 15 %')?.ingrediens).toMatchObject({ mangd: 1.5, enhet: 'dl', namn: 'matlagningsgrädde 15 %' })
    expect(tolkaIngrediensrad('2 msk olja')?.ingrediens).toMatchObject({ mangd: 2, enhet: 'msk', namn: 'olja' })
    expect(tolkaIngrediensrad('½ tsk salt')?.ingrediens).toMatchObject({ mangd: 0.5, enhet: 'tsk' })
    expect(tolkaIngrediensrad('1 ½ dl mjölk')?.ingrediens).toMatchObject({ mangd: 1.5, enhet: 'dl' })
    expect(tolkaIngrediensrad('3 matskedar tomatpuré')?.ingrediens).toMatchObject({ mangd: 3, enhet: 'msk', namn: 'tomatpuré' })
  })

  it('tal utan enhet blir styck, rad utan tal blir okänd mängd', () => {
    expect(tolkaIngrediensrad('2 ägg')?.ingrediens).toMatchObject({ mangd: 2, enhet: 'st', namn: 'ägg' })
    expect(tolkaIngrediensrad('svartpeppar, efter smak')?.ingrediens).toMatchObject({
      mangd: null,
      enhet: null,
      namn: 'svartpeppar',
      anteckning: 'efter smak',
    })
  })

  it('räknar om cl till ml och säger det', () => {
    const rad = tolkaIngrediensrad('5 cl grädde')
    expect(rad?.ingrediens).toMatchObject({ mangd: 50, enhet: 'ml' })
    expect(rad?.varningar).toHaveLength(1)
  })

  it('gissar inte ett intervall', () => {
    const rad = tolkaIngrediensrad('1–2 st chili, färsk')
    expect(rad?.ingrediens).toMatchObject({ mangd: null, enhet: null, namn: 'chili', anteckning: '1–2 st, färsk' })
    expect(rad?.varningar).toHaveLength(1)
  })

  it('tolkar mängder', () => {
    expect(tolkaMangd('1/2')).toBe(0.5)
    expect(tolkaMangd('1 1/2')).toBe(1.5)
    expect(tolkaMangd('1½')).toBe(1.5)
    expect(tolkaMangd('abc')).toBeNull()
  })

  it('går fram och tillbaka utan att något ändras', () => {
    const poster: Ingrediens[] = [
      { ...ingrediens('kycklingfilé', 600, 'g'), anteckning: 'tärnad' },
      ingrediens('matlagningsgrädde 15 %', 2.5, 'dl'),
      ingrediens('salt', null, null),
      { ...ingrediens('svartpeppar', null, null), anteckning: 'efter smak' },
      ingrediens('gul lök', 1, 'st'),
      ingrediens('kanel', 0.25, 'tsk'),
    ]
    for (const p of poster) expect(tolkaIngrediensrad(ingrediensTillRad(p))?.ingrediens, ingrediensTillRad(p)).toEqual(p)
  })

  it('behåller kategori och basvara från tidigare ingrediens med samma namn', () => {
    const tidigare: Ingrediens[] = [{ ...ingrediens('Salt', 1, 'tsk'), kategori: 'Kryddor', basvara: true }]
    const rader = tolkaIngredienstext('2 tsk salt\n\n100 g ost', tidigare)
    expect(rader).toHaveLength(2)
    expect(rader[0]?.ingrediens).toMatchObject({ kategori: 'Kryddor', basvara: true, mangd: 2 })
    expect(rader[1]?.ingrediens).toMatchObject({ kategori: null, basvara: false })
  })
})

describe('ingredienser i ett steg', () => {
  const ingredienser = [
    ingrediens('kycklingfilé', 600, 'g'),
    ingrediens('potatis', 800, 'g'),
    ingrediens('gul lök', 1, 'st'),
    ingrediens('matlagningsgrädde 15 %', 2, 'dl'),
    ingrediens('riven ost 17 %', 100, 'g'),
    ingrediens('salt', 1, 'tsk'),
  ]

  it('hittar ingredienser i böjd form', () => {
    const namn = (steg: string) => ingredienserISteg(steg, ingredienser).map((i) => i.namn)
    expect(namn('Skär kycklingen i bitar och lägg i formen med potatisen och löken.')).toEqual(['kycklingfilé', 'potatis', 'gul lök'])
    expect(namn('Salta och häll över grädden.')).toEqual(['matlagningsgrädde 15 %', 'salt'])
    expect(namn('Strö över osten.')).toEqual(['riven ost 17 %'])
    expect(namn('Sätt ugnen på 200 °C.')).toEqual([])
  })
})

describe('symbol per kategori', () => {
  const symbol = (namn: string, taggar: string[] = [], tillagningssatt: string | null = null) =>
    receptsymbol({ namn, taggar, tillagningssatt })

  it('härleds från namn, taggar och tillagningssätt', () => {
    expect(symbol('Kycklinggratäng med potatis')).toBe('gratang')
    expect(symbol('Potatisgratin')).toBe('gratang')
    expect(symbol('Äppelpaj')).toBe('ugn')
    expect(symbol('Kycklingtacos i ugn')).toBe('tacos')
    expect(symbol('Lasagne')).toBe('pasta')
    expect(symbol('Chili con carne')).toBe('gryta')
    expect(symbol('Linssoppa')).toBe('soppa')
    expect(symbol('Havregrynsgröt')).toBe('frukost')
    expect(symbol('Mammas specialare', ['gryta'])).toBe('gryta')
    expect(symbol('Mammas specialare', [], 'ugn')).toBe('ugn')
    expect(symbol('Mammas specialare')).toBe('ovrigt')
  })
})

describe('receptlistan', () => {
  const recept = [
    fiktivtRecept({ id: 'a', namn: 'Äppelpaj', betyg: 5, naringPerPortion: { kcal: 400, protein: 5, kolhydrater: 60, fett: 15, fiber: 3 }, totalTidMin: 50, aktivTidMin: 15, taggar: ['helg'], skapad: '2027-01-01T10:00:00+01:00' }),
    fiktivtRecept({ id: 'b', namn: 'Biffgryta', betyg: null, naringPerPortion: { kcal: 600, protein: 45, kolhydrater: 30, fett: 30, fiber: 4 }, totalTidMin: 90, aktivTidMin: 20, taggar: ['gryta', 'meal prep'], favorit: true, skapad: '2027-01-03T10:00:00+01:00' }),
    fiktivtRecept({ id: 'c', namn: 'Chiligryta', betyg: 3, naringPerPortion: { kcal: null, protein: null, kolhydrater: null, fett: null, fiber: null }, totalTidMin: null, aktivTidMin: null, taggar: ['Gryta', 'snabbt'], skapad: '2027-01-02T10:00:00+01:00' }),
    fiktivtRecept({ id: 'd', namn: 'Arkiverad kyckling', arkiverad: true, naringPerPortion: { kcal: 500, protein: 60, kolhydrater: 30, fett: 10, fiber: 2 } }),
    fiktivtRecept({ id: 'e', namn: 'Kycklingwok', betyg: 4, naringPerPortion: { kcal: 450, protein: 45, kolhydrater: 40, fett: 10, fiber: 4 }, totalTidMin: 25, aktivTidMin: 25, taggar: [], skapad: '2027-01-04T10:00:00+01:00' }),
  ]
  const ids = (r: { id: string }[]) => r.map((x) => x.id)

  it('döljer arkiverade och söker i namn, taggar och ingredienser', () => {
    expect(ids(filtreraRecept(recept, TOMT_FILTER))).toEqual(['a', 'b', 'c', 'e'])
    expect(ids(filtreraRecept(recept, { ...TOMT_FILTER, sok: 'gryta' }))).toEqual(['b', 'c'])
    expect(ids(filtreraRecept(recept, { ...TOMT_FILTER, sok: 'testpotatis kyckl' }))).toEqual(['e'])
    expect(ids(filtreraRecept(recept, { ...TOMT_FILTER, sok: 'appel' }))).toEqual(['a'])
    expect(ids(filtreraRecept(recept, { ...TOMT_FILTER, arkiverade: true }))).toEqual(['d'])
  })

  it('filtrerar på favoriter, kategorier, taggar och bild', () => {
    expect(ids(filtreraRecept(recept, { ...TOMT_FILTER, favoriter: true }))).toEqual(['b'])
    expect(ids(filtreraRecept(recept, { ...TOMT_FILTER, kategorier: ['gryta'] }))).toEqual(['b', 'c', 'e'])
    expect(ids(filtreraRecept(recept, { ...TOMT_FILTER, kategorier: ['ugnsratt', 'gryta'] }))).toEqual(['a', 'b', 'c', 'e'])
    expect(ids(filtreraRecept(recept, { ...TOMT_FILTER, kategorier: ['pasta'] }))).toEqual([])
    expect(ids(filtreraRecept(recept, { ...TOMT_FILTER, taggar: ['gryta'] }))).toEqual(['b', 'c'])
    expect(ids(filtreraRecept(recept, { ...TOMT_FILTER, taggar: ['gryta', 'meal prep'] }))).toEqual(['b'])
    expect(ids(filtreraRecept(recept, { ...TOMT_FILTER, bild: 'med' }, new Set(['a'])))).toEqual(['a'])
    expect(ids(filtreraRecept(recept, { ...TOMT_FILTER, bild: 'utan' }, new Set(['a'])))).toEqual(['b', 'c', 'e'])
  })

  it('okänt värde uppfyller aldrig ett filter', () => {
    expect(ids(filtreraRecept(recept, { ...TOMT_FILTER, minProtein: 40 }))).toEqual(['b', 'e'])
    expect(ids(filtreraRecept(recept, { ...TOMT_FILTER, maxKcal: 500 }))).toEqual(['a', 'e'])
    expect(ids(filtreraRecept(recept, { ...TOMT_FILTER, maxTid: 60 }))).toEqual(['a', 'e'])
    expect(ids(filtreraRecept(recept, { ...TOMT_FILTER, minBetyg: 4 }))).toEqual(['a', 'e'])
    expect(ids(filtreraRecept(recept, { ...TOMT_FILTER, maxKolhydrater: 30 }))).toEqual(['b'])
    expect(ids(filtreraRecept(recept, { ...TOMT_FILTER, maxKolhydrater: 40 }))).toEqual(['b', 'e'])
  })

  it('räknar taggar som valda filter', () => {
    expect(antalFilter(TOMT_FILTER)).toBe(0)
    expect(antalFilter({ ...TOMT_FILTER, taggar: ['keto'], maxKolhydrater: 20 })).toBe(2)
    expect(antalFilter({ ...TOMT_FILTER, kategorier: ['pasta', 'soppa'], favoriter: true })).toBe(3)
  })

  it('sorterar med okända värden sist', () => {
    const aktiva = filtreraRecept(recept, TOMT_FILTER)
    expect(ids(sorteraRecept(aktiva, 'namn'))).toEqual(['b', 'c', 'e', 'a'])
    expect(ids(sorteraRecept(aktiva, 'betyg'))).toEqual(['a', 'e', 'c', 'b'])
    expect(ids(sorteraRecept(aktiva, 'protein'))).toEqual(['b', 'e', 'a', 'c'])
    expect(ids(sorteraRecept(aktiva, 'proteintathet'))).toEqual(['e', 'b', 'a', 'c'])
    expect(ids(sorteraRecept(aktiva, 'tid'))).toEqual(['e', 'a', 'b', 'c'])
    expect(ids(sorteraRecept(aktiva, 'kcal'))).toEqual(['a', 'e', 'b', 'c'])
    expect(ids(sorteraRecept(aktiva, 'senast'))).toEqual(['e', 'b', 'c', 'a'])
  })

  it('listar taggar, vanligast först, oberoende av stora bokstäver', () => {
    expect(taggarIBiblioteket(recept)).toEqual([
      { tagg: 'gryta', antal: 2 },
      { tagg: 'helg', antal: 1 },
      { tagg: 'meal prep', antal: 1 },
      { tagg: 'snabbt', antal: 1 },
    ])
  })

  it('klarar 500 recept snabbt', () => {
    const manga = Array.from({ length: 500 }, (_, i) =>
      fiktivtRecept({ id: `r${i}`, namn: `Testrätt ${i}`, betyg: ((i % 5) + 1) as 1, taggar: i % 2 ? ['gryta'] : ['ugnsrätt'] }),
    )
    const start = performance.now()
    const resultat = sorteraRecept(filtreraRecept(manga, { ...TOMT_FILTER, sok: 'rätt 4', taggar: ['gryta'] }), 'betyg')
    expect(performance.now() - start).toBeLessThan(200)
    expect(resultat.length).toBeGreaterThan(0)
  })
})

describe('taggar', () => {
  it('har en fast lista med stor första bokstav, sparad med gemener', () => {
    expect(TAGGLISTA).toEqual(['Vardag', 'Helg', 'Meal prep', 'Frysvänligt'])
    expect(FORESLAGNA_TAGGAR).toEqual(['vardag', 'helg', 'meal prep', 'frysvänligt'])
  })

  it('visar taggar med listans stavning, och egna med stor första bokstav', () => {
    expect(taggnamn('meal prep')).toBe('Meal prep')
    expect(taggnamn(' MEAL  PREP ')).toBe('Meal prep')
    expect(taggnamn('frysvänligt')).toBe('Frysvänligt')
    expect(taggnamn('ölkorv')).toBe('Ölkorv')
    expect(taggnamn('')).toBe('')
  })

  it('hittar taggar utanför listan, utan dubbletter', () => {
    expect(taggarUtanforListan(['Vardag', 'kyckling', 'Kyckling', 'meal prep', 'keto', ''])).toEqual(['kyckling', 'keto'])
    expect(taggarUtanforListan(['helg', 'Frysvänligt'])).toEqual([])
  })

  it('tolkar taggfältet med gemener och utan dubbletter', () => {
    expect(tolkaTaggtext(' Keto, lågkolhydrat ,keto,, Min  egen ')).toEqual(['keto', 'lågkolhydrat', 'min egen'])
  })

  it('lägger till och tar bort en tagg i fältet', () => {
    expect(vaxlaTaggIText('vardag', 'Keto')).toBe('vardag, keto')
    expect(vaxlaTaggIText('vardag, keto', 'keto')).toBe('vardag')
    expect(vaxlaTaggIText('', 'helg')).toBe('helg')
  })

  it('visar förslagen först och sedan egna taggar i bokstavsordning', () => {
    const alla = allaTaggar([
      { tagg: 'gryta', antal: 2 },
      { tagg: 'zucchini', antal: 1 },
      { tagg: 'barnvänligt', antal: 3 },
    ])
    expect(alla.slice(0, FORESLAGNA_TAGGAR.length).map((t) => t.tagg)).toEqual([...FORESLAGNA_TAGGAR])
    expect(alla.find((t) => t.tagg === 'helg')).toEqual({ tagg: 'helg', antal: 0, forslag: true })
    expect(alla.slice(FORESLAGNA_TAGGAR.length)).toEqual([
      { tagg: 'barnvänligt', antal: 3, forslag: false },
      { tagg: 'gryta', antal: 2, forslag: false },
      { tagg: 'zucchini', antal: 1, forslag: false },
    ])
  })
})

describe('bilder', () => {
  it('skalar ner utan att förstora och behåller proportionerna', () => {
    expect(malstorlek(4000, 3000, 720)).toEqual({ bredd: 720, hojd: 540 })
    expect(malstorlek(3000, 4000, 160)).toEqual({ bredd: 120, hojd: 160 })
    expect(malstorlek(500, 300, 720)).toEqual({ bredd: 500, hojd: 300 })
  })

  it('räknar ungefärlig storlek på en data-URL', () => {
    expect(bytesIDataUrl('data:image/webp;base64,VGVzdA==')).toBe(4)
    expect(bytesIDataUrl('data:image/webp;base64,VGVzdGJpbGQ=')).toBe(8)
  })
})

describe('AI-instruktionen', () => {
  it('plockar ut textblocket ur markdown', () => {
    const md = 'Rubrik\n\n````text\nRad ett\n\n```json\n{}\n```\nRad två\n````\n\nSlut'
    expect(extraheraInstruktion(md)).toBe('Rad ett\n\n```json\n{}\n```\nRad två')
    expect(extraheraInstruktion('inget block')).toBeNull()
  })
})

describe('AI-instruktionen i docs', () => {
  it('finns som textblock och beskriver formatet', async () => {
    const { readFileSync } = await import('node:fs')
    const md = readFileSync(new URL('../../docs/AI-INSTRUKTION.md', import.meta.url), 'utf8')
    const text = extraheraInstruktion(md)
    expect(text).not.toBeNull()
    expect(text).toContain('"format": "halsoapp"')
    expect(text).toContain('## Mina preferenser')
  })

  it('har den fasta tagglistan med exakt stavning och ber om konsekventa ingrediensnamn', async () => {
    const { readFileSync } = await import('node:fs')
    const text = extraheraInstruktion(readFileSync(new URL('../../docs/AI-INSTRUKTION.md', import.meta.url), 'utf8')) ?? ''
    expect(text).toContain(TAGGLISTA.map((t) => `"${t}"`).join(', '))
    for (const namn of ['"gul lök"', '"kycklingfilé"', '"krossade tomater"']) expect(text).toContain(namn)
  })

  it('ber om näring för standardmåltider i veckomenyn', async () => {
    const { readFileSync } = await import('node:fs')
    const text = extraheraInstruktion(readFileSync(new URL('../../docs/AI-INSTRUKTION.md', import.meta.url), 'utf8')) ?? ''
    expect(text).toContain('"standardmaltider"')
    expect(text).toContain('"naring"')
  })
})
