import { afterEach, describe, expect, it } from 'vitest'
import { lasAllaTabeller, oppnaDatabas, type StadigDatabas } from '../db/databas'
import type { Standardmaltid } from '../db/typer'
import { FIKTIV_PROFIL, fiktivtRecept, uniktNamn } from '../test/fiktivdata'
import { Arbetskopia, TOMT_PLANLAGE, angra, korPlanandring, lasPlanlage, slaIhop, tillampa, type Planlage } from './andringar'
import {
  atNagotAnnat,
  bekraftaDag,
  bekraftaMaltid,
  fyllStandardvecka,
  flyttaMaltid,
  kopieraVecka,
  ledigaPortioner,
  maltidPa,
  matsalsinnehall,
  portionensMaltid,
  sattInnehall,
  taBortMaltid,
} from './maltider'
import { dagsnaring, veckonaring } from './naring'
import { paminnelser, paminnelsetext } from './paminnelser'
import { dagarIKylen, flyttaPortion, inventering, slangPortion, taBortPortion } from './portioner'
import { andraPortioner, foreslaFordelning, markeraLagad, planeraTillagning, taBortTillagning, tillagningensMaltider } from './tillagning'

const NU = '2027-01-10T18:00:00+01:00'
// Påhittad vecka: måndag 11 januari 2027 – söndag 17 januari 2027. Söndagen före är 10 januari.
const SONDAG = '2027-01-10'
const MANDAG = '2027-01-11'
const TISDAG = '2027-01-12'
const ONSDAG = '2027-01-13'

const GRATANG = fiktivtRecept({ id: 'r-gratang', namn: 'Testgratäng', naringPerPortion: { kcal: 500, protein: 48, kolhydrater: 40, fett: 15, fiber: 5 } })

function raknare(prefix = 'id') {
  let n = 0
  return () => `${prefix}-${++n}`
}

const GROT: Standardmaltid = {
  id: 's-grot',
  namn: 'Testgröt',
  typ: 'frukost',
  beskrivning: null,
  naring: { kcal: 350, protein: 15, kolhydrater: 50, fett: 8, fiber: 6 },
  arkiverad: false,
  skapad: NU,
  andrad: NU,
}

/** Gratäng söndag, 4 portioner: middag sön, mån, tis och 1 i frysen. */
function gratangScenario(lage: Planlage = TOMT_PLANLAGE) {
  const kopia = new Arbetskopia(lage, NU)
  const id = raknare()
  const fordelning = foreslaFordelning(kopia.lage(), SONDAG, 4, 3)
  const tillagning = planeraTillagning(kopia, GRATANG, SONDAG, 4, fordelning, id)
  return { kopia, id, tillagning, fordelning }
}

describe('förslag på fördelning', () => {
  it('fyra portioner på söndag med tre dagars hållbarhet: sön, mån, tis och en i frysen', () => {
    const f = foreslaFordelning(TOMT_PLANLAGE, SONDAG, 4, 3)
    expect(f.maltider).toEqual([
      { datum: SONDAG, typ: 'middag' },
      { datum: MANDAG, typ: 'middag' },
      { datum: TISDAG, typ: 'middag' },
    ])
    expect(f.frys).toBe(1)
  })

  it('hoppar över middagar som redan är planerade', () => {
    const { kopia } = gratangScenario()
    const f = foreslaFordelning(kopia.lage(), MANDAG, 2, 3)
    expect(f.maltider).toEqual([{ datum: ONSDAG, typ: 'middag' }])
    expect(f.frys).toBe(1)
  })
})

describe('planera en tillagning', () => {
  it('skapar en tillagning, fyra kommande portioner och tre måltider', () => {
    const { kopia, tillagning } = gratangScenario()
    const lage = kopia.lage()
    expect(lage.tillagningar).toHaveLength(1)
    expect(tillagning).toMatchObject({ receptId: GRATANG.id, receptNamn: 'Testgratäng', portioner: 4, status: 'planerad', datum: SONDAG })
    expect(lage.portioner.map((p) => [p.plats, p.status])).toEqual([
      ['kyl', 'kommande'],
      ['kyl', 'kommande'],
      ['kyl', 'kommande'],
      ['frys', 'kommande'],
    ])
    expect(lage.maltider.map((m) => [m.datum, m.typ, m.status])).toEqual([
      [SONDAG, 'middag', 'planerad'],
      [MANDAG, 'middag', 'planerad'],
      [TISDAG, 'middag', 'planerad'],
    ])
    expect(tillagningensMaltider(lage, tillagning.id)).toHaveLength(3)
    expect(ledigaPortioner(lage).map((p) => p.plats)).toEqual(['frys'])
  })

  it('markera lagad gör portionerna tillgängliga och frysportionen får frysdatum', () => {
    const { kopia, tillagning } = gratangScenario()
    markeraLagad(kopia, tillagning.id, SONDAG, { naringPerPortion: { ...GRATANG.naringPerPortion, kcal: 520 } })
    const lage = kopia.lage()
    expect(lage.tillagningar[0]).toMatchObject({ status: 'lagad', lagadDatum: SONDAG })
    expect(lage.tillagningar[0]?.naringPerPortion.kcal).toBe(520)
    expect(lage.portioner.every((p) => p.status === 'tillganglig')).toBe(true)
    expect(lage.portioner.find((p) => p.plats === 'frys')?.frystDatum).toBe(SONDAG)
  })

  it('fler portioner läggs i kylen, färre tar bort lediga först', () => {
    const { kopia, tillagning, id } = gratangScenario()
    expect(andraPortioner(kopia, tillagning.id, 6, id)).toBeNull()
    expect(kopia.alla('portion')).toHaveLength(6)
    expect(kopia.hamta('tillagning', tillagning.id)?.portioner).toBe(6)
    expect(andraPortioner(kopia, tillagning.id, 3, id)).toBeNull()
    const kvar = kopia.alla('portion')
    expect(kvar).toHaveLength(3)
    expect(kvar.every((p) => portionensMaltid(kopia.lage(), p.id))).toBe(true)
    expect(andraPortioner(kopia, tillagning.id, 2, id)).toContain('bokade')
    expect(kopia.alla('portion')).toHaveLength(3)
  })

  it('ta bort en planerad tillagning tar bort portioner och måltider', () => {
    const { kopia, tillagning } = gratangScenario()
    expect(taBortTillagning(kopia, tillagning.id)).toBeNull()
    expect(kopia.lage()).toEqual({ tillagningar: [], portioner: [], maltider: [], standardmaltider: [], extra: [] })
    expect(kopia.andringar()).toEqual([])
  })

  it('en lagad tillagning tas inte bort', () => {
    const { kopia, tillagning } = gratangScenario()
    markeraLagad(kopia, tillagning.id, SONDAG)
    expect(taBortTillagning(kopia, tillagning.id)).toContain('redan lagad')
  })
})

describe('måltider', () => {
  it('matsal kopierar värdena från inställningarna', () => {
    expect(matsalsinnehall(FIKTIV_PROFIL, 'normal', 'kycklinggryta')).toEqual({
      sort: 'matsal',
      storlek: 'normal',
      beskrivning: 'kycklinggryta',
      kcal: FIKTIV_PROFIL.matsal.normal.kcal,
      protein: FIKTIV_PROFIL.matsal.normal.protein,
    })
    expect(matsalsinnehall(undefined, 'stor', null)).toMatchObject({ kcal: null, protein: null })
  })

  it('flytta till en upptagen plats byter plats', () => {
    const { kopia, id } = gratangScenario()
    const lunch = sattInnehall(kopia, { datum: MANDAG, typ: 'lunch' }, { sort: 'okant' }, id)
    const middag = maltidPa(kopia.lage(), { datum: MANDAG, typ: 'middag' })!
    flyttaMaltid(kopia, middag.id, { datum: MANDAG, typ: 'lunch' })
    expect(kopia.hamta('maltid', middag.id)).toMatchObject({ datum: MANDAG, typ: 'lunch' })
    expect(kopia.hamta('maltid', lunch.id)).toMatchObject({ datum: MANDAG, typ: 'middag' })
  })

  it('en portion som läggs på en ny plats lämnar den gamla', () => {
    const { kopia, id } = gratangScenario()
    const tisdag = maltidPa(kopia.lage(), { datum: TISDAG, typ: 'middag' })!
    if (tisdag.innehall.sort !== 'portion') throw new Error()
    sattInnehall(kopia, { datum: ONSDAG, typ: 'lunch' }, tisdag.innehall, id)
    expect(maltidPa(kopia.lage(), { datum: TISDAG, typ: 'middag' })).toBeUndefined()
    expect(portionensMaltid(kopia.lage(), tisdag.innehall.portionId)).toMatchObject({ datum: ONSDAG, typ: 'lunch' })
  })

  it('åt något annat sparar det planerade och frigör portionen', () => {
    const { kopia, id, tillagning } = gratangScenario()
    markeraLagad(kopia, tillagning.id, SONDAG)
    const plats = { datum: MANDAG, typ: 'middag' } as const
    const fore = maltidPa(kopia.lage(), plats)!
    const m = atNagotAnnat(kopia, plats, { sort: 'ute', beskrivning: 'pizza', kcal: 900 }, id)
    expect(m).toMatchObject({ status: 'genomford', innehall: { sort: 'ute', kcal: 900 }, planerat: fore.innehall })
    expect(ledigaPortioner(kopia.lage())).toHaveLength(2)
    // Ändras det igen behålls det ursprungliga planerade.
    const igen = atNagotAnnat(kopia, plats, { sort: 'okant' }, id)
    expect(igen.planerat).toEqual(fore.innehall)
  })

  it('åts inte räknas inte och portionen blir ledig', () => {
    const { kopia, id } = gratangScenario()
    const m = atNagotAnnat(kopia, { datum: SONDAG, typ: 'middag' }, 'ej_aten', id)
    expect(m.status).toBe('ej_aten')
    expect(ledigaPortioner(kopia.lage())).toHaveLength(2)
    expect(dagsnaring(kopia.lage(), SONDAG).planerat.antal).toBe(0)
  })

  it('ta bort en genomförd måltid gör portionen tillgänglig igen', () => {
    const { kopia, tillagning } = gratangScenario()
    markeraLagad(kopia, tillagning.id, SONDAG)
    bekraftaDag(kopia, SONDAG)
    const m = maltidPa(kopia.lage(), { datum: SONDAG, typ: 'middag' })!
    if (m.innehall.sort !== 'portion') throw new Error()
    expect(kopia.hamta('portion', m.innehall.portionId)?.status).toBe('uppaten')
    taBortMaltid(kopia, m.id)
    expect(kopia.hamta('portion', m.innehall.portionId)?.status).toBe('tillganglig')
  })

  it('bekräfta en dag markerar dagens tillagning som lagad och äter portionerna', () => {
    const { kopia } = gratangScenario()
    bekraftaDag(kopia, SONDAG)
    const lage = kopia.lage()
    expect(lage.tillagningar[0]).toMatchObject({ status: 'lagad', lagadDatum: SONDAG })
    expect(lage.maltider.filter((m) => m.status === 'genomford').map((m) => m.datum)).toEqual([SONDAG])
    expect(lage.portioner.filter((p) => p.status === 'uppaten')).toHaveLength(1)
    expect(lage.portioner.filter((p) => p.status === 'tillganglig')).toHaveLength(3)
  })

  it('kopierar en vecka till nästa med nya tillagningar och portioner', () => {
    const kopia = new Arbetskopia(TOMT_PLANLAGE, NU)
    const id = raknare()
    const f = foreslaFordelning(kopia.lage(), MANDAG, 4, 3)
    planeraTillagning(kopia, GRATANG, MANDAG, 4, f, id)
    sattInnehall(kopia, { datum: MANDAG, typ: 'lunch' }, matsalsinnehall(FIKTIV_PROFIL, 'latt', 'soppa'), id)
    bekraftaDag(kopia, MANDAG)
    atNagotAnnat(kopia, { datum: TISDAG, typ: 'middag' }, { sort: 'ute', beskrivning: null, kcal: null }, id)

    const nastaMandag = '2027-01-18'
    const r = kopieraVecka(kopia, MANDAG, nastaMandag, { matsal: { ...FIKTIV_PROFIL.matsal, latt: { kcal: 450, protein: 25 } } }, id)
    expect(r).toEqual({ tillagningar: 1, maltider: 4, upptagna: 0, finnsRedan: 0, saknarMat: [], ejKopierade: [] })
    const nya = kopia.alla('tillagning').filter((t) => t.datum === nastaMandag)
    expect(nya).toHaveLength(1)
    expect(nya[0]).toMatchObject({ status: 'planerad', portioner: 4, lagadDatum: null })
    const nyaMaltider = kopia.alla('maltid').filter((m) => m.datum >= nastaMandag)
    expect(nyaMaltider.every((m) => m.status === 'planerad' && m.planerat === null)).toBe(true)
    // Tisdagens avsteg kopieras som det som var planerat: gratängen.
    const tisdag = maltidPa(kopia.lage(), { datum: '2027-01-19', typ: 'middag' })
    expect(tisdag?.innehall.sort).toBe('portion')
    expect(maltidPa(kopia.lage(), { datum: nastaMandag, typ: 'lunch' })?.innehall).toMatchObject({ kcal: 450, beskrivning: 'soppa' })
    const nyaPortioner = kopia.alla('portion').filter((p) => p.tillagningId === nya[0]!.id)
    expect(nyaPortioner.map((p) => [p.plats, p.status])).toEqual([
      ['kyl', 'kommande'],
      ['kyl', 'kommande'],
      ['kyl', 'kommande'],
      ['frys', 'kommande'],
    ])
    // En andra kopiering till samma vecka fyller inga upptagna platser och skapar ingen ny tillagning (V1).
    expect(kopieraVecka(kopia, MANDAG, nastaMandag, FIKTIV_PROFIL, id)).toMatchObject({ tillagningar: 0, maltider: 0, upptagna: 4 })
    expect(kopia.alla('tillagning').filter((t) => t.datum === nastaMandag)).toHaveLength(1)
  })

  it('fyller standardveckan bara på tomma platser', () => {
    const { kopia, id } = gratangScenario({ ...TOMT_PLANLAGE, standardmaltider: [GROT] })
    sattInnehall(kopia, { datum: MANDAG, typ: 'lunch' }, { sort: 'okant' }, id)
    const antal = fyllStandardvecka(kopia, MANDAG, { frukostId: GROT.id, matsalDagar: [1, 2, 3, 4, 5], matsalStorlek: 'normal', resterDagar: [] }, FIKTIV_PROFIL, [GROT], id)
    expect(antal).toBe(7 + 4)
    expect(maltidPa(kopia.lage(), { datum: MANDAG, typ: 'lunch' })?.innehall.sort).toBe('okant')
    expect(maltidPa(kopia.lage(), { datum: '2027-01-16', typ: 'lunch' })).toBeUndefined()
    expect(fyllStandardvecka(kopia, MANDAG, { frukostId: GROT.id, matsalDagar: [1, 2, 3, 4, 5], matsalStorlek: 'normal', resterDagar: [] }, FIKTIV_PROFIL, [GROT], id)).toBe(0)
  })
})

describe('kyl och frys', () => {
  it('flytta till frysen och tillbaka sätter datum', () => {
    const { kopia, tillagning } = gratangScenario()
    markeraLagad(kopia, tillagning.id, SONDAG)
    const kyl = kopia.alla('portion').find((p) => p.plats === 'kyl')!
    flyttaPortion(kopia, kyl.id, 'frys', MANDAG)
    expect(kopia.hamta('portion', kyl.id)).toMatchObject({ plats: 'frys', frystDatum: MANDAG, tinadDatum: null })
    flyttaPortion(kopia, kyl.id, 'kyl', ONSDAG)
    expect(kopia.hamta('portion', kyl.id)).toMatchObject({ plats: 'kyl', tinadDatum: ONSDAG })
    expect(dagarIKylen(kopia.hamta('portion', kyl.id)!, kopia.hamta('tillagning', tillagning.id), '2027-01-14')).toBe(1)
  })

  it('släng sparar portionen som kastad och tar bort den planerade måltiden', () => {
    const { kopia, tillagning } = gratangScenario()
    markeraLagad(kopia, tillagning.id, SONDAG)
    const tisdag = maltidPa(kopia.lage(), { datum: TISDAG, typ: 'middag' })!
    if (tisdag.innehall.sort !== 'portion') throw new Error()
    expect(slangPortion(kopia, tisdag.innehall.portionId)).toBeNull()
    expect(kopia.hamta('portion', tisdag.innehall.portionId)?.status).toBe('kastad')
    expect(maltidPa(kopia.lage(), { datum: TISDAG, typ: 'middag' })).toBeUndefined()
    expect(kopia.hamta('tillagning', tillagning.id)?.portioner).toBe(4)
  })

  it('ta bort en portion som aldrig fanns minskar tillagningens antal', () => {
    const { kopia, tillagning } = gratangScenario()
    const frys = kopia.alla('portion').find((p) => p.plats === 'frys')!
    expect(taBortPortion(kopia, frys.id)).toBeNull()
    expect(kopia.hamta('portion', frys.id)).toBeUndefined()
    expect(kopia.hamta('tillagning', tillagning.id)?.portioner).toBe(3)
  })

  it('en uppäten portion kan varken slängas eller tas bort', () => {
    const { kopia } = gratangScenario()
    bekraftaDag(kopia, SONDAG)
    const uppaten = kopia.alla('portion').find((p) => p.status === 'uppaten')!
    expect(slangPortion(kopia, uppaten.id)).toContain('uppäten')
    expect(taBortPortion(kopia, uppaten.id)).toContain('uppäten')
  })

  it('inventeringen visar portioner per rätt med plats och måltid', () => {
    const { kopia, tillagning } = gratangScenario()
    markeraLagad(kopia, tillagning.id, SONDAG)
    bekraftaDag(kopia, SONDAG)
    const inv = inventering(kopia.lage(), MANDAG)
    expect(inv).toHaveLength(1)
    expect(inv[0]?.kyl.map((r) => [r.maltid?.datum, r.dagarIKylen])).toEqual([
      [MANDAG, 1],
      [TISDAG, 1],
    ])
    expect(inv[0]?.frys.map((r) => r.dagarIFrysen)).toEqual([1])
  })
})

describe('påminnelser', () => {
  it('laga i dag, ta fram ur frysen och ät eller frys', () => {
    const { kopia, tillagning, id } = gratangScenario()
    expect(paminnelser(kopia.lage(), SONDAG, 3).map((p) => p.sort)).toEqual(['laga'])
    expect(paminnelsetext(paminnelser(kopia.lage(), SONDAG, 3)[0]!)).toBe('Laga testgratäng i dag, 4 portioner')
    expect(paminnelsetext(paminnelser(kopia.lage(), MANDAG, 3)[0]!)).toBe('Testgratäng skulle lagas i går')

    markeraLagad(kopia, tillagning.id, SONDAG)
    const frys = kopia.alla('portion').find((p) => p.plats === 'frys')!
    sattInnehall(kopia, { datum: '2027-01-15', typ: 'middag' }, { sort: 'portion', portionId: frys.id }, id)
    const torsdag = paminnelser(kopia.lage(), '2027-01-14', 3)
    expect(torsdag.find((p) => p.sort === 'tina')).toMatchObject({ portionId: frys.id, imorgon: true })
    expect(paminnelsetext(torsdag.find((p) => p.sort === 'tina')!)).toBe('Ta fram testgratäng ur frysen till i morgon')

    // Tisdagens portion åts inte – på onsdag har den legat 3 dagar i kylen.
    atNagotAnnat(kopia, { datum: TISDAG, typ: 'middag' }, 'ej_aten', id)
    const onsdag = paminnelser(kopia.lage(), ONSDAG, 3).find((p) => p.sort === 'kyl')
    expect(onsdag).toMatchObject({ dagar: 3, portionIds: [expect.any(String)] })
    expect(paminnelsetext(onsdag!)).toBe('Testgratäng, 1 portion i kylen sedan 3 dagar – ät eller frys')
  })

  it('en kylportion som ska ätas i dag ger ingen påminnelse', () => {
    const { kopia, tillagning } = gratangScenario()
    markeraLagad(kopia, tillagning.id, '2027-01-07')
    expect(paminnelser(kopia.lage(), SONDAG, 3).filter((p) => p.sort === 'kyl').map((p) => p.sort === 'kyl' && p.portionIds.length)).toEqual([2])
  })
})

describe('ångra', () => {
  const oppna: StadigDatabas[] = []
  afterEach(() => {
    for (const db of oppna.splice(0)) db.close()
  })

  async function nyDatabas() {
    const db = await oppnaDatabas(uniktNamn())
    oppna.push(db)
    return db
  }

  it('tillämpa och ångra återställer databasen exakt', async () => {
    const db = await nyDatabas()
    const forsta = await korPlanandring(db, NU, (kopia) => {
      planeraTillagning(kopia, GRATANG, SONDAG, 4, foreslaFordelning(kopia.lage(), SONDAG, 4, 3), raknare('a'))
    })
    const fore = await lasAllaTabeller(db)

    const id = raknare('b')
    const andra = await korPlanandring(db, '2027-01-11T07:00:00+01:00', (kopia) => {
      markeraLagad(kopia, kopia.alla('tillagning')[0]!.id, SONDAG)
      atNagotAnnat(kopia, { datum: MANDAG, typ: 'middag' }, { sort: 'okant' }, id)
      slangPortion(kopia, kopia.alla('portion').find((p) => p.plats === 'frys')!.id)
    })
    expect(andra.length).toBeGreaterThan(0)
    expect((await lasPlanlage(db)).portioner.some((p) => p.status === 'kastad')).toBe(true)

    await angra(db, andra)
    expect(await lasAllaTabeller(db)).toEqual(fore)

    await angra(db, forsta)
    const tomt = await lasPlanlage(db)
    expect(tomt).toEqual({ tillagningar: [], portioner: [], maltider: [], standardmaltider: [], extra: [] })
  })

  it('slår ihop ändringar på samma post', async () => {
    const db = await nyDatabas()
    const id = raknare()
    const a = await korPlanandring(db, NU, (k) => void sattInnehall(k, { datum: MANDAG, typ: 'lunch' }, { sort: 'okant' }, id))
    const b = await korPlanandring(db, NU, (k) => taBortMaltid(k, k.alla('maltid')[0]!.id))
    expect(slaIhop(a, b)).toEqual([])
    const c = await korPlanandring(db, NU, (k) => void sattInnehall(k, { datum: MANDAG, typ: 'lunch' }, { sort: 'okant' }, id))
    await tillampa(db, [])
    await angra(db, slaIhop(c))
    expect(await db.maltid.count()).toBe(0)
  })
})

describe('scenario: gratäng på söndag, fyra portioner, tre äts och en fryses', () => {
  it('ger rätt näring per dag och fryst portion räknas inte', () => {
    const { kopia, tillagning } = gratangScenario({ ...TOMT_PLANLAGE, standardmaltider: [GROT] })
    const id = raknare('x')
    sattInnehall(kopia, { datum: MANDAG, typ: 'frukost' }, { sort: 'standard', standardmaltidId: GROT.id, naring: null }, id)
    sattInnehall(kopia, { datum: MANDAG, typ: 'lunch' }, matsalsinnehall(FIKTIV_PROFIL, 'normal', 'kycklinggryta'), id)

    // Före bekräftelse är allt planerat.
    const sondagPlan = dagsnaring(kopia.lage(), SONDAG)
    expect(sondagPlan.planerat).toMatchObject({ antal: 1, kcal: 500, protein: 48 })
    expect(sondagPlan.kant.antal).toBe(0)

    // Måndag morgon: Ja på kostplanen i går.
    bekraftaDag(kopia, SONDAG)
    const sondag = dagsnaring(kopia.lage(), SONDAG)
    expect(sondag.kant).toEqual({ antal: 1, kcal: 500, protein: 48, proteinOkant: 0 })
    expect(sondag.planerat.antal).toBe(0)
    expect(kopia.hamta('tillagning', tillagning.id)?.status).toBe('lagad')

    const mandag = dagsnaring(kopia.lage(), MANDAG)
    expect(mandag.planerat).toMatchObject({ antal: 3, kcal: 500 + 350 + FIKTIV_PROFIL.matsal.normal.kcal! })
    bekraftaDag(kopia, MANDAG)
    const mandagAtet = dagsnaring(kopia.lage(), MANDAG)
    expect(mandagAtet.kant).toMatchObject({ antal: 2, kcal: 850 })
    expect(mandagAtet.uppskattat).toMatchObject({ antal: 1, kcal: FIKTIV_PROFIL.matsal.normal.kcal })

    bekraftaDag(kopia, TISDAG)
    expect(dagsnaring(kopia.lage(), TISDAG).kant).toMatchObject({ antal: 1, kcal: 500 })
    // Frysportionen är inte uppäten och räknas inte någon dag.
    expect(kopia.alla('portion').filter((p) => p.status === 'uppaten')).toHaveLength(3)
    expect(kopia.alla('portion').filter((p) => p.plats === 'frys' && p.status === 'tillganglig')).toHaveLength(1)
    expect(dagsnaring(kopia.lage(), ONSDAG)).toMatchObject({ saknas: 0, kant: { antal: 0 }, planerat: { antal: 0 } })

    const vecka = veckonaring(kopia.lage(), MANDAG)
    expect(vecka.kant).toMatchObject({ antal: 3, kcal: 1350 })
    expect(vecka.uppskattat.antal).toBe(1)
  })

  it('okänt innehåll och okänd näring räknas som saknas, aldrig som 0', () => {
    const kopia = new Arbetskopia(TOMT_PLANLAGE, NU)
    const id = raknare()
    atNagotAnnat(kopia, { datum: MANDAG, typ: 'lunch' }, { sort: 'okant' }, id)
    atNagotAnnat(kopia, { datum: MANDAG, typ: 'middag' }, { sort: 'ute', beskrivning: 'restaurang', kcal: null }, id)
    atNagotAnnat(kopia, { datum: MANDAG, typ: 'frukost' }, { sort: 'ute', beskrivning: null, kcal: 600 }, id)
    const s = dagsnaring(kopia.lage(), MANDAG)
    expect(s.saknas).toBe(2)
    expect(s.uppskattat).toEqual({ antal: 1, kcal: 600, protein: 0, proteinOkant: 1 })
  })
})


describe('P3: en minskning som går ut över bokade eller ätna portioner stoppas', () => {
  /** Lagad gratäng: söndag och måndag uppätna, tisdag bokad, en ledig i frysen. */
  function lagadSats(kopia: Arbetskopia) {
    const id = raknare()
    const tillagning = planeraTillagning(kopia, GRATANG, SONDAG, 4, foreslaFordelning(kopia.lage(), SONDAG, 4, 3), id)
    markeraLagad(kopia, tillagning.id, SONDAG)
    for (const datum of [SONDAG, MANDAG]) bekraftaMaltid(kopia, maltidPa(kopia.lage(), { datum, typ: 'middag' })!.id, datum)
    return { tillagning, id }
  }

  it('lagad sats: under 3 portioner stoppas och ingenting ändras, till 3 tas den lediga bort', () => {
    const kopia = new Arbetskopia(TOMT_PLANLAGE, NU)
    const { tillagning, id } = lagadSats(kopia)
    expect(kopia.alla('portion').map((p) => p.status).sort()).toEqual(['tillganglig', 'tillganglig', 'uppaten', 'uppaten'])
    const fore = structuredClone(kopia.lage())

    for (const antal of [2, 1]) {
      expect(andraPortioner(kopia, tillagning.id, antal, id)).toBe('3 portioner är redan bokade på måltider eller uppätna. Ta bort dem från måltiderna först.')
      expect(kopia.lage()).toEqual(fore)
    }

    expect(andraPortioner(kopia, tillagning.id, 3, id)).toBeNull()
    const kvar = kopia.alla('portion')
    expect(kvar).toHaveLength(3)
    expect(kvar.some((p) => p.plats === 'frys')).toBe(false)
    expect(kvar.filter((p) => p.status === 'uppaten')).toHaveLength(2)
    expect(kopia.hamta('tillagning', tillagning.id)?.portioner).toBe(3)
  })

  it('en stoppad minskning skriver ingenting i databasen', async () => {
    const db = await oppnaDatabas(uniktNamn())
    let tillagningId = ''
    await korPlanandring(db, NU, (kopia) => {
      tillagningId = lagadSats(kopia).tillagning.id
    })
    const fore = await lasAllaTabeller(db)
    // Samma väg som knappen Färre portioner (kor i vecka/stod.tsx): fel → ångra det som ändrats.
    let fel: string | null = null
    const andringar = await korPlanandring(db, '2027-01-12T07:00:00+01:00', (kopia) => {
      fel = andraPortioner(kopia, tillagningId, 2, raknare('ny'))
    })
    if (fel && andringar.length > 0) await angra(db, andringar)
    expect(fel).toContain('bokade på måltider eller uppätna')
    expect(andringar).toEqual([])
    expect(await lasAllaTabeller(db)).toEqual(fore)
    db.close()
  })
})
