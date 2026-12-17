import { describe, expect, it } from 'vitest'
import { forvaltBildval, matchaBilder, matchaFilnamn, rensaFilnamn } from './bildmatchning'

const RECEPT = [
  { id: 'gratang', namn: 'Kycklinggratäng med potatis' },
  { id: 'gratang2', namn: 'Kycklinggratäng' },
  { id: 'chili', namn: 'Chili con carne' },
  { id: 'tacos', namn: 'Kycklingtacos i ugn' },
  { id: 'lasagne', namn: 'Lasagne' },
  { id: 'lasagne-veg', namn: 'Vegetarisk lasagne' },
  { id: 'gryta', namn: 'Krämig kycklinggryta' },
]

describe('rensaFilnamn', () => {
  it('tar bort ändelse, brus och diakritiska tecken', () => {
    expect(rensaFilnamn('kycklinggratang.jpg')).toBe('kycklinggratang')
    expect(rensaFilnamn('Chili-con_carne (1).JPEG')).toBe('chili con carne')
    expect(rensaFilnamn('IMG_20270110_chili.jpg')).toBe('chili')
    expect(rensaFilnamn('lasagne-kopia.webp')).toBe('lasagne')
    expect(rensaFilnamn('Bilder/Kycklingtacos i ugn.png')).toBe('kycklingtacos i ugn')
    expect(rensaFilnamn('IMG_4711.jpg')).toBe('')
  })
})

describe('matchaFilnamn', () => {
  it('säker träff när namnet är lika, även utan mellanslag och å, ä, ö', () => {
    expect(matchaFilnamn('kycklinggratang.jpg', RECEPT)).toMatchObject({ status: 'saker', receptId: 'gratang2' })
    expect(matchaFilnamn('chiliconcarne.jpg', RECEPT)).toMatchObject({ status: 'saker', receptId: 'chili' })
    expect(matchaFilnamn('Chili con carne.webp', RECEPT)).toMatchObject({ status: 'saker', receptId: 'chili' })
  })

  it('förslag när receptnamnet börjar med filnamnet', () => {
    const utanKort = RECEPT.filter((r) => r.id !== 'gratang2')
    expect(matchaFilnamn('kycklinggratang.jpg', utanKort)).toMatchObject({ status: 'forslag', receptId: 'gratang' })
    expect(matchaFilnamn('kycklingtacos.jpg', RECEPT)).toMatchObject({ status: 'forslag', receptId: 'tacos' })
  })

  it('förslag när filnamnet innehåller hela receptnamnet eller orden liknar', () => {
    expect(matchaFilnamn('basta-chili-con-carne-recept.jpg', RECEPT)).toMatchObject({ status: 'forslag', receptId: 'chili' })
    expect(matchaFilnamn('kramig-kycklinggryta-med-ris.jpg', RECEPT)).toMatchObject({ status: 'forslag', receptId: 'gryta' })
  })

  it('flera möjliga när två recept är lika troliga', () => {
    const m = matchaFilnamn('lasagne vegetarisk.jpg', [
      { id: 'a', namn: 'Lasagne vegetarisk ugn' },
      { id: 'b', namn: 'Lasagne vegetarisk gryta' },
    ])
    expect(m.status).toBe('flera')
    expect(m.receptId).toBeNull()
    expect(m.kandidater.sort()).toEqual(['a', 'b'])
  })

  it('ingen träff', () => {
    expect(matchaFilnamn('pannkakor.jpg', RECEPT)).toMatchObject({ status: 'ingen', receptId: null, kandidater: [] })
    expect(matchaFilnamn('IMG_4711.jpg', RECEPT).status).toBe('ingen')
  })
})

describe('matchaBilder', () => {
  it('väljer bara en bild per recept', () => {
    const m = matchaBilder(['chili.jpg', 'pannkakor.jpg', 'Chili con carne (1).jpg'], RECEPT)
    expect(m.map((x) => [x.status, x.receptId, x.sammaReceptSom])).toEqual([
      ['forslag', 'chili', null],
      ['ingen', null, null],
      ['saker', 'chili', 0],
    ])
  })
})

/** E1 · S3: inget tyst bildbyte. Krav i docs/UTVECKLINGSUPPDRAG.md, avsnitt 05. */
describe('S3: förval i Lägg till bilder', () => {
  const ingenHarBild = () => false

  it('S3: en säker träff till ett recept utan foto är förvald', () => {
    const [m] = matchaBilder(['chili-con-carne.jpg'], RECEPT)
    expect(forvaltBildval(m!, ingenHarBild)).toBe(true)
  })

  it('S3: ett förslag (osäker träff) kräver eget val', () => {
    const [m] = matchaBilder(['kycklingtacos.jpg'], RECEPT)
    expect(m?.status).toBe('forslag')
    expect(forvaltBildval(m!, ingenHarBild)).toBe(false)
  })

  it('S3: flera möjliga och ingen träff är aldrig förvalda', () => {
    const [flera, ingen] = matchaBilder(['lasagne-vegetarisk-lasagne-mix.jpg', 'IMG_4711.jpg'], RECEPT)
    expect(forvaltBildval(flera!, ingenHarBild)).toBe(false)
    expect(forvaltBildval(ingen!, ingenHarBild)).toBe(false)
  })

  it('S3: en säker träff till ett recept som redan har foto kräver eget val (ersättning)', () => {
    const [m] = matchaBilder(['chili-con-carne.jpg'], RECEPT)
    expect(forvaltBildval(m!, (id) => id === 'chili')).toBe(false)
  })

  it('S3: namnkonflikt – den andra filen till samma recept är inte förvald', () => {
    const [forsta, andra] = matchaBilder(['chili-con-carne.jpg', 'Chili con carne (1).jpg'], RECEPT)
    expect(forvaltBildval(forsta!, ingenHarBild)).toBe(true)
    expect(forvaltBildval(andra!, ingenHarBild)).toBe(false)
  })

  it('S3 godkänt: ett tvetydigt förslag mot ett recept med foto lämnar fotot orört (inget väljs)', () => {
    const matchningar = matchaBilder(['kycklinggratang.jpg', 'lasagne.jpg'], RECEPT.filter((r) => r.id !== 'gratang2'))
    const harBild = (id: string) => id === 'gratang' || id === 'lasagne'
    const valda = matchningar.filter((m) => forvaltBildval(m, harBild)).map((m) => m.receptId)
    expect(valda).toEqual([])
  })
})
