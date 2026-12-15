import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { Recept } from '../db/typer'
import { fiktivtRecept } from '../test/fiktivdata'
import {
  dagsloggFranJson,
  exporteraRecept,
  planeraReceptimport,
  samladeDagsloggar,
  slaIhop,
  tillampaReceptval,
  tolkaImporttext,
  unikKopianamn,
  valideraRecept,
  type Receptvalidering,
} from './import'

const NU = '2027-01-10T19:30:00+01:00'

function idgenerator() {
  let n = 0
  return () => `id-${++n}`
}

function receptJson(namn: string, extra: Record<string, unknown> = {}) {
  return {
    namn,
    portioner: 4,
    ingredienser: [{ namn: 'testpotatis', mangd: 800, enhet: 'g' }],
    instruktioner: ['Gör så här.'],
    naringPerPortion: { kcal: 500, protein: 48, kolhydrater: 40, fett: 15, fiber: 5 },
    ...extra,
  }
}

function kuvert(data: unknown[], typ = 'recept') {
  return JSON.stringify({ format: 'halsoapp', version: 1, typ, data })
}

function validera(texter: string): Receptvalidering[] {
  const ny = idgenerator()
  const t = tolkaImporttext(texter)
  return t.kuvert.filter((k) => k.typ === 'recept').flatMap((k) => k.data).map((d, i) => valideraRecept(d, i + 1, NU, ny))
}

describe('tolerant tolkning', () => {
  it('läser exemplet i IMPORTFORMAT.md utan fel eller varningar', () => {
    const md = readFileSync(new URL('../../docs/IMPORTFORMAT.md', import.meta.url), 'utf8')
    const avsnitt = md.slice(md.indexOf('## 3. Recept'), md.indexOf('## 4. Veckomeny'))
    const t = tolkaImporttext(avsnitt)
    expect(t.fel).toEqual([])
    expect(t.kuvert).toHaveLength(1)
    const [v] = validera(avsnitt)
    expect(v?.fel).toEqual([])
    expect(v?.varningar).toEqual([])
    expect(v?.recept).toMatchObject({
      namn: 'Kycklinggratäng med potatis',
      portioner: 4,
      kalla: 'Påhittade köket',
      naringskalla: null,
      naringsstatus: 'uppskattat',
      kategori: 'gratang',
    })
    expect(v?.recept?.ingredienser).toHaveLength(9)
    expect(v?.recept?.ingredienser[6]).toMatchObject({ namn: 'smör', basvara: true, anteckning: 'till formen' })
    expect(v?.recept?.ingredienser[7]).toMatchObject({ namn: 'salt', basvara: true })
    expect(v?.recept?.ingredienser[8]).toMatchObject({ mangd: null, enhet: null, anteckning: 'efter smak' })
  })

  it('läser text från en AI-chatt med förklaring och kodstaket', () => {
    const text = `Här är två recept:\n\n\`\`\`json\n${kuvert([receptJson('Ett'), receptJson('Två')])}\n\`\`\`\n\nSmaklig måltid!`
    const t = tolkaImporttext(text)
    expect(t.fel).toEqual([])
    expect(t.kuvert[0]?.data).toHaveLength(2)
  })

  it('läser flera kodblock och en lista med kuvert', () => {
    const tva = `\`\`\`json\n${kuvert([receptJson('Ett')])}\n\`\`\`\ntext\n\`\`\`\n${kuvert([receptJson('Två')])}\n\`\`\``
    expect(tolkaImporttext(tva).kuvert).toHaveLength(2)
    const lista = `[${kuvert([receptJson('Ett')])}, ${kuvert([receptJson('Två')])}]`
    expect(tolkaImporttext(lista).kuvert).toHaveLength(2)
  })

  it('läser JSON utanför kodblocken också och säger det (B2)', () => {
    const tio = Array.from({ length: 10 }, (_, i) => receptJson(`Testrätt ${i + 1}`))
    const text = `Här är tio recept:\n${kuvert(tio)}\n\nOch ett till:\n\`\`\`json\n${kuvert([receptJson('Testrätt 11')])}\n\`\`\``
    const t = tolkaImporttext(text)
    expect(t.fel).toEqual([])
    expect(t.kuvert.flatMap((k) => k.data)).toHaveLength(11)
    expect(t.varningar).toContain('Text utanför kodblocken lästes också. Kontrollera att inget kommer med två gånger.')
  })

  it('varnar för text utanför kodblocken som inte går att läsa (B2)', () => {
    const text = `Exempel: { "namn": trasig \n\`\`\`json\n${kuvert([receptJson('Ett')])}\n\`\`\``
    const t = tolkaImporttext(text)
    expect(t.fel).toEqual([])
    expect(t.kuvert[0]?.data).toHaveLength(1)
    expect(t.varningar).toContain('Det finns text utanför kodblocken som inte lästes.')
  })

  it('vanlig text utanför kodblocken ger ingen varning', () => {
    const t = tolkaImporttext(`Här är receptet!\n\`\`\`json\n${kuvert([receptJson('Ett')])}\n\`\`\`\nSmaklig måltid!`)
    expect(t.varningar).toEqual([])
  })

  it('hittar JSON i löptext utan kodstaket', () => {
    const t = tolkaImporttext(`Varsågod: ${kuvert([receptJson('Ett')])} Hör av dig!`)
    expect(t.kuvert).toHaveLength(1)
  })

  it('rättar typografiska citattecken och avslutande kommatecken och säger det', () => {
    const trasig = '{ ”format”: ”halsoapp”, ”version”: 1, ”typ”: ”recept”, ”data”: [ { ”namn”: ”Ett”, ”portioner”: 2, ”ingredienser”: [ { ”namn”: ”ägg”, ”mangd”: 2, ”enhet”: ”st”, }, ], ”instruktioner”: [”Koka.”], }, ], }'
    const t = tolkaImporttext(trasig)
    expect(t.fel).toEqual([])
    expect(t.rattningar).toHaveLength(2)
    expect(t.kuvert[0]?.data).toHaveLength(1)
  })

  it('ändrar inte giltig JSON som innehåller typografiska citattecken i text', () => {
    const t = tolkaImporttext(kuvert([receptJson('Mormors ”bästa” gratäng')]))
    expect(t.rattningar).toEqual([])
    expect(validera(kuvert([receptJson('Mormors ”bästa” gratäng')]))[0]?.namn).toBe('Mormors ”bästa” gratäng')
  })

  it('gissar typ när kuvertet saknas, med varning', () => {
    const t = tolkaImporttext(JSON.stringify([receptJson('Ett'), receptJson('Två')]))
    expect(t.kuvert).toEqual([expect.objectContaining({ typ: 'recept' })])
    expect(t.varningar).toHaveLength(1)
    const ett = tolkaImporttext(JSON.stringify(receptJson('Ett')))
    expect(ett.kuvert[0]?.data).toHaveLength(1)
  })

  it('avvisar nyare version och okänd typ', () => {
    expect(tolkaImporttext(JSON.stringify({ format: 'halsoapp', version: 2, typ: 'recept', data: [] })).fel[0]).toContain('nyare än appen')
    expect(tolkaImporttext(JSON.stringify({ format: 'halsoapp', version: 1, typ: 'konstig', data: [] })).fel[0]).toContain('okänd typ')
  })

  it('ger fel för text som inte går att läsa', () => {
    expect(tolkaImporttext('Hej, jag har inga recept i dag.').fel).toHaveLength(1)
    expect(tolkaImporttext('{ "namn": ').fel).toHaveLength(1)
    expect(tolkaImporttext('   ').fel).toEqual([])
  })

  it('känner igen radformat', () => {
    const t = tolkaImporttext('datum;vikt;steg\n2027-01-11;80,0;6500\n2027-01-12;;7200')
    expect(t.radformat).toHaveLength(1)
    expect(t.kuvert).toEqual([])
  })

  it('slår ihop flera filer', () => {
    const t = slaIhop([tolkaImporttext(kuvert([receptJson('Ett')])), tolkaImporttext(kuvert([receptJson('Två')]))])
    expect(t.kuvert).toHaveLength(2)
  })
})

describe('validering av recept', () => {
  const ett = (r: unknown) => valideraRecept(r, 1, NU, () => 'nytt-id')

  it('kräver namn, portioner, ingredienser och instruktioner', () => {
    const v = ett({ beskrivning: 'tomt' })
    expect(v.recept).toBeNull()
    expect(v.fel).toEqual(['Namn saknas.', 'Antal portioner saknas.', 'Ingredienser saknas.', 'Instruktioner saknas.'])
  })

  it('läser tal skrivna som text med komma', () => {
    const v = ett(receptJson('Ett', { portioner: '4', naringPerPortion: { kcal: '500', protein: '48,0', kolhydrater: 40, fett: 15, fiber: 5 } }))
    expect(v.recept?.portioner).toBe(4)
    expect(v.recept?.naringPerPortion.protein).toBe(48)
  })

  it('varnar för orimliga portioner och näring som inte går ihop – men stoppar inte', () => {
    const v = ett(receptJson('Ett', { portioner: 80, naringPerPortion: { kcal: 650, protein: 48, kolhydrater: 40, fett: 15, fiber: 5 } }))
    expect(v.recept).not.toBeNull()
    expect(v.varningar).toEqual(['80 portioner ser orimligt ut.', 'Näringen går inte ihop: Angivet 650 kcal, beräknat 497 kcal (+31 %).'])
  })

  it('näring som inte kan kontrolleras ger en varning men stoppar inte (S6)', () => {
    const v = ett(receptJson('Ett', { naringPerPortion: { kcal: 500, protein: 40 } }))
    expect(v.recept).not.toBeNull()
    expect(v.varningar).toEqual(['Näringen kan inte kontrolleras – något värde saknas.'])
    const utan = ett(receptJson('Ett', { naringPerPortion: undefined }))
    expect(utan.recept).not.toBeNull()
    expect(utan.varningar).toEqual(['Näring saknas och sparas som okänd.'])
  })

  it('negativ tid: tydlig varning och okänt värde (S7)', () => {
    const v = ett(receptJson('Ett', { aktivTidMin: -5, totalTidMin: 'snabbt' }))
    expect(v.recept?.aktivTidMin).toBeNull()
    expect(v.recept?.totalTidMin).toBeNull()
    expect(v.varningar).toEqual(['Aktiv tid kan inte vara negativ och sparas som okänd.', 'Total tid ”snabbt” kan inte läsas och sparas som okänd.'])
  })

  it('saknad näring är okänd, aldrig 0', () => {
    const v = ett(receptJson('Ett', { naringPerPortion: { kcal: 500 } }))
    expect(v.recept?.naringPerPortion).toEqual({ kcal: 500, protein: null, kolhydrater: null, fett: null, fiber: null })
    expect(ett(receptJson('Ett', { naringPerPortion: undefined })).recept?.naringPerPortion.kcal).toBeNull()
  })

  it('tolkar enhetssynonymer och räknar om cl', () => {
    const v = ett(receptJson('Ett', { ingredienser: [{ namn: 'grädde', mangd: 5, enhet: 'cl' }, { namn: 'mjöl', mangd: 2, enhet: 'deciliter' }] }))
    expect(v.recept?.ingredienser.map((i) => [i.mangd, i.enhet])).toEqual([[50, 'ml'], [2, 'dl']])
    expect(v.varningar).toEqual(['grädde: 5 cl är omräknat till 50 ml.'])
  })

  it('gissar aldrig en okänd enhet', () => {
    const v = ett(receptJson('Ett', { ingredienser: [{ namn: 'krossade tomater', mangd: 2, enhet: 'paket', anteckning: 'à 400 g' }] }))
    expect(v.recept?.ingredienser[0]).toMatchObject({ mangd: null, enhet: null, anteckning: '2 paket, à 400 g' })
    expect(v.varningar[0]).toContain('okänd enhet ”paket”')
  })

  it('tar emot ingredienser skrivna som text, med varning', () => {
    const v = ett(receptJson('Ett', { ingredienser: ['600 g kycklingfilé, tärnad'] }))
    expect(v.recept?.ingredienser[0]).toMatchObject({ namn: 'kycklingfilé', mangd: 600, enhet: 'g', anteckning: 'tärnad' })
    expect(v.varningar).toHaveLength(1)
  })

  it('listar okända fält och hämtar aldrig bilder', () => {
    const v = ett(receptJson('Ett', { bild: 'https://exempel.invalid/bild.jpg', id: 'x', ingredienser: [{ namn: 'ägg', pris: 3 }] }))
    expect(v.okandaFalt).toEqual(['bild', 'ingredienser.pris'])
    expect(JSON.stringify(v.recept)).not.toContain('exempel.invalid')
    expect(v.recept?.id).toBe('nytt-id')
  })

  it('normaliserar taggar och läser betyg och favorit', () => {
    const v = ett(receptJson('Ett', { taggar: ['Vardag', 'vardag', ' Gratäng '], betyg: 4, favorit: true }))
    expect(v.recept?.taggar).toEqual(['vardag', 'gratäng'])
    expect(v.recept).toMatchObject({ betyg: 4, favorit: true, arExempel: false, arkiverad: false })
    expect(ett(receptJson('Ett', { betyg: 9 })).varningar).toHaveLength(1)
  })
})

describe('dubbletter', () => {
  const befintlig: Recept = fiktivtRecept({
    id: 'gammal',
    namn: 'Kycklinggratäng',
    portioner: 4,
    ingredienser: [{ namn: 'testpotatis', mangd: 800, enhet: 'g', kategori: null, basvara: false, anteckning: null }],
    instruktioner: ['Gör så här.'],
    naringPerPortion: { kcal: 500, protein: 48, kolhydrater: 40, fett: 15, fiber: 5 },
    aktivTidMin: null,
    totalTidMin: null,
    beskrivning: null,
    tillagningssatt: null,
    taggar: [],
    kalla: null,
    betyg: 5,
    favorit: true,
    anteckningar: 'Mer ost.',
  })

  it('delar upp i läggs till, dubblett, hoppas över och fel', () => {
    const v = validera(
      kuvert([
        receptJson('Ny rätt'),
        receptJson('  KYCKLINGGRATÄNG '), // samma recept, namnet stavat annorlunda
        receptJson('Ny rätt'), // dubblett i importen
        { namn: 'Trasig' },
      ]),
    )
    const plan = planeraReceptimport([befintlig], v)
    expect(plan.map((p) => p.grupp)).toEqual(['laggsTill', 'dubblett', 'hoppasOver', 'fel'])
    // Annan stavning av namnet räknas som en ändring, men samma recept.
    expect(plan[1]?.grupp === 'dubblett' && plan[1].andradeFalt).toEqual(['namn'])

    const andrad = planeraReceptimport([befintlig], validera(kuvert([receptJson('Kycklinggratäng', { portioner: 6 })])))
    expect(andrad[0]?.grupp === 'dubblett' && andrad[0].andradeFalt).toEqual(['portioner'])
    const likadan = planeraReceptimport([befintlig], validera(kuvert([receptJson('Kycklinggratäng')])))
    expect(likadan[0]?.grupp).toBe('hoppasOver')
  })

  it('jämför inte mot arkiverade recept', () => {
    const plan = planeraReceptimport([{ ...befintlig, arkiverad: true }], validera(kuvert([receptJson('Kycklinggratäng', { portioner: 6 })])))
    expect(plan[0]?.grupp).toBe('laggsTill')
  })

  it('hoppa över är förval: inget skrivs', () => {
    const plan = planeraReceptimport([befintlig], validera(kuvert([receptJson('Kycklinggratäng', { portioner: 6 })])))
    expect(tillampaReceptval(plan, () => 'hoppaOver', [befintlig])).toEqual({ nya: [], ersatta: [], andringar: {} })
  })

  it('ersätt behåller id (och därmed bilden), betyg, favorit och egna anteckningar', () => {
    const plan = planeraReceptimport([befintlig], validera(kuvert([receptJson('Kycklinggratäng', { portioner: 6 })])))
    const { nya, ersatta } = tillampaReceptval(plan, () => 'ersatt', [befintlig])
    expect(nya).toEqual([])
    expect(ersatta[0]).toMatchObject({ id: 'gammal', portioner: 6, betyg: 5, favorit: true, anteckningar: 'Mer ost.', skapad: befintlig.skapad })
  })

  it('kopia får ett ledigt namn', () => {
    const plan = planeraReceptimport(
      [befintlig, fiktivtRecept({ id: 'k2', namn: 'Kycklinggratäng (2)' })],
      validera(kuvert([receptJson('Kycklinggratäng', { portioner: 6 })])),
    )
    const { nya } = tillampaReceptval(plan, () => 'kopia', [befintlig, fiktivtRecept({ id: 'k2', namn: 'Kycklinggratäng (2)' })])
    expect(nya[0]?.namn).toBe('Kycklinggratäng (3)')
    expect(unikKopianamn('Ett', new Set())).toBe('Ett (2)')
  })
})

describe('dagslogg i JSON', () => {
  it('en orimlig vikt i JSON stoppar posten (S8)', () => {
    const { rader, fel } = samladeDagsloggar(tolkaImporttext(kuvert([{ datum: '2027-01-11', vikt: 800 }, { datum: '2027-01-12', vikt: 80.5 }], 'dagslogg')), '2027-01-20')
    expect(rader.map((r) => r.datum)).toEqual(['2027-01-12'])
    expect(fel.map((f) => f.orsak.replace(/\s/g, ' '))).toEqual(['Vikten 800,0 kg är orimlig (30–300 kg) och importeras inte.'])
  })

  it('blir rader med vikt och steg och varnar för det som inte importeras än', () => {
    const { rader, fel } = dagsloggFranJson(
      [
        { datum: '2027-01-11', vikt: 80.0, steg: 6500 },
        { datum: '2027-01-12', vikt: null, steg: '7 200', energi: 4 },
        { datum: '2027-01-13', sovnTimmar: 7.5 },
        { datum: 'i går', vikt: 80 },
      ],
      '2027-01-20',
    )
    expect(rader.map((r) => [r.datum, r.vikt, r.steg])).toEqual([
      ['2027-01-11', 80, 6500],
      ['2027-01-12', null, 7200],
    ])
    expect(rader[1]?.varningar).toEqual(['Importeras inte än: energi.'])
    expect(fel.map((f) => f.radnummer)).toEqual([3, 4])
  })

  it('slår ihop radformat och JSON utan dubbla datum', () => {
    const t = slaIhop([
      tolkaImporttext('2027-01-11;80,0;6500'),
      tolkaImporttext(kuvert([{ datum: '2027-01-11', vikt: 81 }, { datum: '2027-01-12', vikt: 80.5 }], 'dagslogg')),
    ])
    const { rader, fel } = samladeDagsloggar(t, '2027-01-20')
    expect(rader.map((r) => r.datum)).toEqual(['2027-01-11', '2027-01-12'])
    expect(fel).toHaveLength(1)
  })
})

describe('export av receptbiblioteket', () => {
  it('kan importeras igen till samma recept, utan bilder och arkiverade', () => {
    const recept = [
      fiktivtRecept({ id: 'a', namn: 'Ett', betyg: 4, favorit: true, anteckningar: 'Gott.' }),
      fiktivtRecept({ id: 'b', namn: 'Arkiverat', arkiverad: true }),
    ]
    const text = exporteraRecept(recept)
    expect(text).not.toContain('"id"')
    const [v] = validera(text)
    expect(v?.fel).toEqual([])
    const original = recept[0] as Recept
    expect({ ...v?.recept, id: original.id, skapad: original.skapad, andrad: original.andrad }).toEqual(original)
    expect(validera(text)).toHaveLength(1)
  })
})
