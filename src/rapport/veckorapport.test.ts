import { describe, expect, it } from 'vitest'
import type { Dagslogg, Handelse, Maltid, Maltidsinnehall, Portion, Program, Standardmaltid, Tillagning } from '../db/typer'
import { FIKTIVT_PROGRAM, fiktivDagslogg } from '../test/fiktivdata'
import type { Planlage } from '../plan/andringar'
import { veckorapportMarkdown } from './markdown'
import { rapportvecka, samlaVecka, type Rapportindata } from './veckodata'
import { STANDARD_TAGGREGLER } from '../plan/taggar'

/*
 * Uppenbart påhittad testvecka med luckor: vecka 2 2027 (mån 11 – sön 17 jan), rapporten skapas på söndagen.
 */
const NU = '2027-01-10T19:30:00+01:00'
const spara = { skapad: NU, andrad: NU }
const MANDAG = '2027-01-11'
const SONDAG = '2027-01-17'

const logg = (datum: string, vikt: number | null, steg: number | null, mer: Partial<Dagslogg> = {}): Dagslogg => ({
  ...fiktivDagslogg(datum, vikt, steg),
  ...mer,
})

const dagsloggar: Dagslogg[] = [
  logg('2027-01-05', 81.0, null),
  logg('2027-01-07', 80.8, null),
  logg('2027-01-10', 80.6, null),
  logg('2027-01-11', 80.4, 6000, { energi: 3, hunger: 2, foljsamhet: 'ja', sovnTimmar: 7.5, sovnKvalitet: 4 }),
  logg('2027-01-12', null, 7000, { stegStatus: 'uppskattat' }),
  logg('2027-01-13', 80.2, null, { kommentar: 'Testkommentar | med streck' }),
  // 14 jan: ingenting registrerat
  logg('2027-01-15', 80.0, 8000, { foljsamhet: 'delvis' }),
  logg('2027-01-16', null, 5000),
  logg('2027-01-17', 79.9, null),
]

const gratang: Tillagning = {
  ...spara, id: 't1', receptId: 'r1', receptNamn: 'Testgratäng', datum: '2027-01-10', portioner: 4, status: 'lagad', lagadDatum: '2027-01-10', betyg: null, betygAnteckning: null,
  naringPerPortion: { kcal: 500, protein: 48, kolhydrater: null, fett: null, fiber: null },
}
const portion = (id: string, status: Portion['status'] = 'tillganglig', andrad = NU): Portion => ({
  ...spara, andrad, id, tillagningId: 't1', plats: 'kyl', status, frystDatum: null, tinadDatum: null,
})
const frukost: Standardmaltid = {
  ...spara, id: 's1', namn: 'Testgröt', typ: 'frukost', beskrivning: null, arkiverad: false,
  naring: { kcal: 350, protein: 12, kolhydrater: null, fett: null, fiber: null },
}
let n = 0
const maltid = (datum: string, typ: Maltid['typ'], innehall: Maltidsinnehall, status: Maltid['status'] = 'genomford', planerat: Maltidsinnehall | null = null): Maltid => ({
  ...spara, id: `m${++n}`, datum, typ, innehall, status, planerat, portionsstorlek: 1,
})
const matsal = (storlek: 'normal' | 'stor', beskrivning: string, kcal: number, protein: number): Maltidsinnehall => ({ sort: 'matsal', storlek, beskrivning, kcal, protein })

const lage: Planlage = {
  tillagningar: [gratang],
  portioner: [portion('p1', 'uppaten'), portion('p2', 'uppaten'), portion('p3'), portion('p4', 'kastad', '2027-01-14T20:00:00+01:00'), portion('p5')],
  standardmaltider: [frukost],
  extra: [
    { ...spara, id: 'e1', datum: '2027-01-13', sort: 'snacks', storlek: 'mellan', dryck: null, antal: 1, kcal: 300, standardglas: 0, text: 'testchips' },
    { ...spara, id: 'e2', datum: '2027-01-15', sort: 'alkohol', storlek: null, dryck: 'ol33', antal: 2, kcal: 280, standardglas: 2.2, text: null },
  ],
  maltider: [
    // mån: komplett – 350 + 700 + 500 = 1 550 kcal, 12 + 40 + 48 = 100 g
    maltid('2027-01-11', 'frukost', { sort: 'standard', standardmaltidId: 's1', naring: null }),
    maltid('2027-01-11', 'lunch', matsal('normal', 'testgryta', 700, 40)),
    maltid('2027-01-11', 'middag', { sort: 'portion', portionId: 'p1' }),
    // tis: okänd lunch – ofullständig
    maltid('2027-01-12', 'lunch', { sort: 'okant' }),
    maltid('2027-01-12', 'middag', { sort: 'portion', portionId: 'p2' }),
    // ons: åt något annat – komplett energi (350 + 700 + 900 + 300 extra = 2 250), protein okänt
    maltid('2027-01-13', 'frukost', { sort: 'standard', standardmaltidId: 's1', naring: null }),
    maltid('2027-01-13', 'lunch', matsal('normal', 'testgryta', 700, 40)),
    maltid('2027-01-13', 'middag', { sort: 'ute', beskrivning: 'testpizza', kcal: 900 }, 'genomford', { sort: 'portion', portionId: 'p3' }),
    // tor: inga måltider
    // fre: planerad men inte bekräftad
    maltid('2027-01-15', 'middag', { sort: 'portion', portionId: 'p3' }, 'planerad'),
    // lör: frukosten åts inte, stor matsalslunch, 1½ standardmiddag – komplett 0 + 900 + 525 = 1 425 kcal, 50 + 18 = 68 g
    maltid('2027-01-16', 'frukost', { sort: 'standard', standardmaltidId: 's1', naring: null }, 'ej_aten'),
    maltid('2027-01-16', 'lunch', matsal('stor', 'testsoppa', 900, 50)),
    { ...maltid('2027-01-16', 'middag', { sort: 'standard', standardmaltidId: 's1', naring: null }), portionsstorlek: 1.5 },
    // sön (i dag): planerad
    maltid('2027-01-17', 'middag', { sort: 'portion', portionId: 'p5' }, 'planerad'),
  ],
}

const program: Program = {
  ...FIKTIVT_PROGRAM,
  startdatum: '2027-01-04',
  mal: [
    ...FIKTIVT_PROGRAM.mal,
    { id: 'k', typ: 'kcal', varde: null, min: 1800, max: 2000, fran: null, enhet: 'kcal/dag', text: 'Energi per dag' },
    { id: 'p', typ: 'protein', varde: null, min: 120, max: null, fran: null, enhet: 'g protein/dag', text: 'Protein per dag' },
  ],
}

const handelser: Handelse[] = [
  { id: 'h1', tidpunkt: '2027-01-14T08:00:00+01:00', datum: '2027-01-14', typ: 'mal', text: 'Ändrat mål: testmål' },
  { id: 'h2', tidpunkt: '2027-01-03T08:00:00+01:00', datum: '2027-01-03', typ: 'program', text: 'Före veckan' },
]

const indata: Rapportindata = {
  dagsloggar,
  program: [program],
  lage,
  taggar: [{ ...spara, id: 'tg1', typ: 'sjuk', fran: '2027-01-14', till: '2027-01-14', text: null }],
  regler: STANDARD_TAGGREGLER,
  handelser,
  recept: [
    { namn: 'Nytt testrecept', skapad: '2027-01-12T18:00:00+01:00', arExempel: false },
    { namn: 'Exempelrecept', skapad: '2027-01-12T18:00:00+01:00', arExempel: true },
  ],
}

describe('vilken vecka rapporten gäller', () => {
  it('lördag och söndag: innevarande vecka, annars förra', () => {
    expect(rapportvecka('2027-01-17')).toBe(MANDAG)
    expect(rapportvecka('2027-01-16')).toBe(MANDAG)
    expect(rapportvecka('2027-01-18')).toBe(MANDAG)
    expect(rapportvecka('2027-01-15')).toBe('2027-01-04')
  })
})

describe('veckorapport för en vecka med luckor', () => {
  const r = samlaVecka(indata, MANDAG, SONDAG)

  it('räknar datakvaliteten utan att hitta på värden', () => {
    expect(r.sondag).toBe(SONDAG)
    expect(r.vecka).toEqual({ ar: 2027, vecka: 2 })
    expect(r.kvalitet).toMatchObject({ morgondagar: 7, kvallsdagar: 6, vikt: 4, steg: 4, sovn: 1, energi: 1, hunger: 1, foljsamhet: 2 })
    expect(r.kvalitet.maltider).toEqual({ registrerade: 11, kanda: 5, uppskattade: 4, saknas: 1, obekraftade: 1, ejAtna: 1 })
    // Torsdag är markerad som sjuk (räknas bort). Lördag har komplett intag men ingen vikt.
    expect(r.dagar.map((d) => d.status)).toEqual(['komplett', 'delvis', 'komplett', 'bortraknad', 'delvis', 'delvis', 'delvis'])
    expect(r.kvalitet.dagar).toEqual({ komplett: 2, delvis: 4, bortraknad: 1 })
    expect(r.markerade).toEqual([{ typ: 'sjuk', fran: '2027-01-14', till: '2027-01-14', text: null, bortraknad: true }])
  })

  it('jämför bara dagar med komplett näring med målen', () => {
    expect(r.mal).toEqual({ kcal: { min: 1800, max: 2000 }, protein: { min: 120, max: null } })
    // Komplett intag kräver frukost, lunch och middag. ”Åts inte” räknas som 0, extra ingår i energin.
    expect(r.dagar.map((d) => d.komplett)).toEqual([true, false, true, false, false, true, false])
    expect(r.dagar.map((d) => d.kcal)).toEqual([1550, null, 2250, null, null, 1425, null])
    expect(r.dagar.map((d) => d.protein)).toEqual([100, null, null, null, null, 68, null])
    expect(r.dagar[1]?.saknade).toEqual(['frukost'])
    expect(r.jamforelse).toMatchObject({ kompletta: 3, bortraknade: 0, kcalLage: 'under', proteinDagar: 2, proteinSnitt: 84, proteinLage: 'under' })
    expect(r.jamforelse.kcalSnitt).toBeCloseTo(1741.7, 1)
    expect(r.naring.extra).toEqual({ antal: 1, kcal: 300, standardglas: 0 })
    expect(r.naring.alkohol).toEqual({ antal: 2, kcal: 280, standardglas: 2.2 })
  })

  it('räknar vikten med luckor', () => {
    expect(r.vikt.medel).toEqual({ medel: (80.4 + 80.2 + 80.0 + 79.9) / 4, antal: 4 })
    expect(r.vikt.forraMedel.antal).toBe(3)
    expect(r.vikt.trend).not.toBeNull()
    expect(r.vikt.forandring).toBeLessThan(0)
    expect(r.steg).toEqual({ medel: 6500, antal: 4 })
  })

  it('samlar avvikelser och förändringar i veckan', () => {
    expect(r.avvikelser).toEqual([
      'ons: åt något annat till middag – Äts ute – testpizza (planerat: Testgratäng)',
      'ons: ”Testkommentar | med streck”',
      'tor: en portion Testgratäng slängdes',
      'fre: följde kostplanen delvis',
      'lör: frukost åts inte (planerat: Testgröt)',
    ])
    expect(r.forandringar).toEqual([
      { datum: '2027-01-12', text: 'Nytt recept: Nytt testrecept' },
      { datum: '2027-01-14', text: 'Ändrat mål: testmål' },
    ])
  })

  it('en vecka utan vägningar säger att trenden bygger på äldre vägningar (S5)', () => {
    const v = samlaVecka(indata, '2027-01-18', '2027-01-24')
    expect(v.vikt.medel.antal).toBe(0)
    expect(v.vikt.trend).not.toBeNull()
    expect(v.vikt.senasteVagning).toBe(r.vikt.senasteVagning)
    expect(veckorapportMarkdown(v, '', '')).toMatch(/- Trendvikt vid veckans slut: \d+,\d kg \(inga vägningar i veckan – bygger på äldre vägningar, senast \d+ jan 2027\)/)
    expect(veckorapportMarkdown(r, '', '')).not.toContain('bygger på äldre vägningar')
  })

  it('många nya recept samma dag blir en rad (S4)', () => {
    const sextio = Array.from({ length: 60 }, (_, i) => ({ namn: `Testrätt ${i + 1}`, skapad: '2027-01-13T20:00:00+01:00', arExempel: false }))
    const tre = Array.from({ length: 3 }, (_, i) => ({ namn: `Testsoppa ${i + 1}`, skapad: '2027-01-15T20:00:00+01:00', arExempel: false }))
    const v = samlaVecka({ ...indata, recept: [...indata.recept, ...sextio, ...tre] }, MANDAG, SONDAG)
    expect(v.forandringar.map((f) => f.text)).toEqual([
      'Nytt recept: Nytt testrecept',
      '60 nya recept',
      'Ändrat mål: testmål',
      'Nytt recept: Testsoppa 1',
      'Nytt recept: Testsoppa 2',
      'Nytt recept: Testsoppa 3',
    ])
  })

  it('Markdown: målen överst och tydligt vad som saknas', () => {
    const text = veckorapportMarkdown(r, 'En testreflektion.', 'En testfråga?')
    const rader = text.split('\n')
    expect(rader[0]).toBe('# Veckorapport vecka 2, 2027')
    expect(text).toContain('| mån 11 jan | 80,4 | 6 000 | 7,5 h, 4/5 | 3/5 | 2/5 | – | ja | ≈ 1 550 kcal (under), ≈ 100 g protein (under) |')
    expect(text).toContain('| tis 12 jan | – | ≈ 7 000 | – | – | – | – | – | ofullständig: minst ≈ 500 kcal (frukost saknas, 1 måltid utan näring) |')
    expect(text).toContain('- 1 planerad måltid från passerade dagar är inte bekräftad')
    // Målen kommer före allt annat innehåll.
    expect(text.indexOf('## Mål')).toBeLessThan(text.indexOf('## Vikt'))
    expect(text).toContain('- **Energi:** 1 800–2 000 kcal/dag')
    expect(text).toContain('- **Protein:** minst 120 g protein/dag')
    expect(text).toContain('- Teststeg: 8 000 steg per dag')
    expect(text).toContain('**Veckan mot målen:** 3 av 7 dagar har komplett näring – snitt ≈ 1 740 kcal/dag (under målet), ≈ 84 g protein/dag (under målet) (2 dagar med känt protein).')
    expect(text).toContain(
      'Jämförs inte: tis (frukost saknas, 1 måltid utan näring), tor (inga måltider registrerade), fre (frukost och lunch saknas, 1 måltid inte bekräftad), sön (frukost och lunch saknas, 1 måltid inte bekräftad).',
    )
    expect(text).toContain('- Middag: Testgröt (1½ portion) – ≈ 530 kcal, ≈ 18 g protein · känt')
    expect(text).toContain('- Extra: Snacks och godis, mellan – testchips – ≈ 300 kcal · uppskattat')
    expect(text).toContain('- Alkohol: Öl 33 cl × 2 – ≈ 280 kcal · uppskattat')
    expect(text).toContain('- Alkohol totalt: 2 drycker (≈ 2,2 standardglas) ≈ 280 kcal')
    expect(text).toContain('- Markerad: sjuk')
    expect(text).toContain('## Markerade dagar\n\n- Sjuk tor 14 jan · räknas bort från analysen')
    expect(text).toContain('- Dagstatus: 2 kompletta (vikt och komplett näring), 4 delvis, 1 räknas bort')
    // Dag för dag: saknat är ”–”, söndagens kvällsfält väntar.
    expect(text).toContain('| tor 14 jan | – | – | – | – | – | – | – | – |')
    expect(text).toContain('| tis 12 jan | – | ≈ 7 000 |')
    expect(text).toMatch(/\| sön 17 jan \| 79,9 \| väntar \| – \| väntar \| väntar \| väntar \| väntar \|/)
    expect(text).toContain('- Lunch: Okänt · näring saknas')
    expect(text).toContain('- Lunch: Matsal, normal – testgryta – ≈ 700 kcal, ≈ 40 g protein · uppskattat')
    expect(text).toContain('- Middag: Äts ute – testpizza (i stället för planerat: Testgratäng) – ≈ 900 kcal · uppskattat')
    expect(text).toContain('- Frukost: Testgröt · åts inte')
    expect(text).toContain('- Inga måltider registrerade')
    expect(text).toContain('- Saknas: 1 äten måltid utan näring')
    expect(text).toContain('- Vikt: 4 av 7 dagar')
    expect(text).toContain('- Steg: 4 av 6 dagar')
    expect(text).toContain('Söndagens steg, energi, hunger, mättnad och kostplan registreras morgonen efter och väntar.')
    // Streck i fritext bryter inte tabeller eller listor.
    expect(text).toContain('”Testkommentar / med streck”')
    expect(text).toContain('## Mina reflektioner\n\nEn testreflektion.')
    expect(text).toContain('## Frågor till coachen\n\nEn testfråga?')
    // Inga hårda mellanslag i texten som klistras in.
    expect(text).not.toMatch(/[\u00a0\u202f]/)
  })

  it('utan mål, program och data: säger att det saknas i stället för att visa 0', () => {
    const tom = samlaVecka({ dagsloggar: [], program: [], lage: { tillagningar: [], portioner: [], maltider: [], standardmaltider: [], extra: [] }, handelser: [], recept: [] }, MANDAG, '2027-01-25')
    const text = veckorapportMarkdown(tom, '  ', '')
    expect(text).toContain('**Program:** inget aktivt program')
    expect(text).toContain('- **Energi:** inget mål angivet')
    expect(text).toContain('ingen dag har komplett näring')
    expect(text).toContain('- Veckomedel: saknas – inga vägningar')
    expect(text).toContain('- Steg: saknas (0 av 7 dagar)')
    expect(text).not.toContain('väntar och')
    expect(text).not.toContain('## Mina reflektioner')
    expect(text).not.toMatch(/\b0 kcal\/dag/)
  })
})

describe('avsnittet Insikter', () => {
  it('står efter Mål och före Vikt, och saknas när det inte räknats', () => {
    const r = samlaVecka(indata, MANDAG, SONDAG)
    const med = veckorapportMarkdown({ ...r, insikter: ['- **Läge:** påhittad rad.'] }, '', '')
    expect(med.indexOf('## Mål')).toBeLessThan(med.indexOf('## Insikter'))
    expect(med.indexOf('## Insikter')).toBeLessThan(med.indexOf('## Vikt'))
    expect(med).toContain('## Insikter\n\n- **Läge:** påhittad rad.\n')
    expect(veckorapportMarkdown(r, '', '')).not.toContain('## Insikter')
  })
})
