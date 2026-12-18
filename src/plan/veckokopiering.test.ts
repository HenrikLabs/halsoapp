/**
 * E4 · V1: att kopiera en vecka ska bara skapa de satser och portionskopplingar som behövs, aldrig
 * dubbletter, och säga vilka dagar som saknar mat. Påhittad vecka: måndag 11 – söndag 17 januari 2027,
 * kopieras till 18–24 januari. Söndagen före källveckan är 10 januari.
 */
import { afterEach, describe, expect, it } from 'vitest'
import { oppnaDatabas, type StadigDatabas } from '../db/databas'
import type { Recept } from '../db/typer'
import { FIKTIV_PROFIL, FIKTIV_TESTGRYTA, uniktNamn } from '../test/fiktivdata'
import { Arbetskopia, TOMT_PLANLAGE, angra, korPlanandring, lasPlanlage, type Planlage } from './andringar'
import { byggInkopslista } from './inkopslista'
import { kopieraVecka, kopieringstext, maltidPa, matsalsinnehall, sattInnehall, type Kopieringsresultat, type Plats } from './maltider'
import { planeraTillagning } from './tillagning'

const NU = '2027-01-10T18:00:00+01:00'
const SONDAG_FORE = '2027-01-10'
const MAN = '2027-01-11'
const TIS = '2027-01-12'
const ONS = '2027-01-13'
const TOR = '2027-01-14'
const NASTA_MAN = '2027-01-18'
const NASTA_TIS = '2027-01-19'
const NASTA_ONS = '2027-01-20'
const NASTA_SON = '2027-01-24'

function raknare(prefix = 'id') {
  let n = 0
  return () => `${prefix}-${++n}`
}

const middag = (datum: string): Plats => ({ datum, typ: 'middag' })

/**
 * Fyndet: Testgryta (600 g testkött, 4 portioner) på måndag med middag mån, tis och ons och en i frysen,
 * och matsal till lunch mån–tor. Sju måltider och en tillagning.
 */
function veckaMedGryta(recept: Recept = FIKTIV_TESTGRYTA, frys = 1) {
  const kopia = new Arbetskopia(TOMT_PLANLAGE, NU)
  const id = raknare('kalla')
  planeraTillagning(kopia, recept, MAN, 4, { maltider: [middag(MAN), middag(TIS), middag(ONS)], frys }, id)
  for (const d of [MAN, TIS, ONS, TOR]) sattInnehall(kopia, { datum: d, typ: 'lunch' }, matsalsinnehall(FIKTIV_PROFIL, 'normal', null), id)
  return kopia
}

const iNastaVecka = (lage: Planlage) => ({
  tillagningar: lage.tillagningar.filter((t) => t.datum >= NASTA_MAN && t.datum <= NASTA_SON),
  maltider: lage.maltider.filter((m) => m.datum >= NASTA_MAN && m.datum <= NASTA_SON),
})

/** Inköpslistans mängd för en vara i nästa vecka. */
function inkop(lage: Planlage, vara: string): string | undefined {
  const lista = byggInkopslista({
    fran: NASTA_MAN,
    till: NASTA_SON,
    tillagningar: lage.tillagningar,
    recept: [FIKTIV_TESTGRYTA],
    aterkommande: [],
    egna: [],
    basvaror: [],
    kategorier: [],
    varukategorier: new Map(),
    status: [],
  })
  return [...lista.sektioner.flatMap((s) => s.rader), ...lista.kollaHemma].find((r) => r.namn === vara)?.mangdtext
}

describe('V1: upprepad kopiering ger samma plan och samma inköp', () => {
  it('två kopieringar ger en tillagning, fyra portioner och sju måltider – och 600 g testkött', () => {
    const kopia = veckaMedGryta()
    const id = raknare()
    const forsta = kopieraVecka(kopia, MAN, NASTA_MAN, FIKTIV_PROFIL, id)
    expect(forsta).toMatchObject({ tillagningar: 1, maltider: 7 })
    const efterForsta = iNastaVecka(kopia.lage())

    const andra = kopieraVecka(kopia, MAN, NASTA_MAN, FIKTIV_PROFIL, id)
    expect(andra).toMatchObject({ tillagningar: 0, maltider: 0 })
    const efterAndra = iNastaVecka(kopia.lage())
    expect(efterAndra.tillagningar).toHaveLength(1)
    expect(efterAndra.maltider).toHaveLength(7)
    expect(efterAndra).toEqual(efterForsta)
    expect(kopia.lage().portioner.filter((p) => p.tillagningId === efterAndra.tillagningar[0]!.id)).toHaveLength(4)
    expect(inkop(kopia.lage(), 'testkött')).toBe('600 g')
  })

  it('frysportioner följer med, och en tillagning bara för frysen kopieras en gång', () => {
    const kopia = new Arbetskopia(TOMT_PLANLAGE, NU)
    const id = raknare()
    planeraTillagning(kopia, FIKTIV_TESTGRYTA, TIS, 4, { maltider: [], frys: 4 }, id)
    expect(kopieraVecka(kopia, MAN, NASTA_MAN, FIKTIV_PROFIL, id).tillagningar).toBe(1)
    const ny = kopia.lage().tillagningar.find((t) => t.datum === NASTA_TIS)!
    expect(kopia.lage().portioner.filter((p) => p.tillagningId === ny.id).map((p) => p.plats)).toEqual(['frys', 'frys', 'frys', 'frys'])
    expect(kopieraVecka(kopia, MAN, NASTA_MAN, FIKTIV_PROFIL, id).tillagningar).toBe(0)
    expect(iNastaVecka(kopia.lage()).tillagningar).toHaveLength(1)
  })

  it('samma recept samma dag i målveckan hoppas över, och dess platser räknas som saknar mat', () => {
    const kopia = veckaMedGryta()
    const id = raknare()
    planeraTillagning(kopia, FIKTIV_TESTGRYTA, NASTA_MAN, 4, { maltider: [], frys: 0 }, id)
    const r = kopieraVecka(kopia, MAN, NASTA_MAN, FIKTIV_PROFIL, id)
    expect(r.tillagningar).toBe(0)
    expect(r.finnsRedan).toBe(1)
    expect(iNastaVecka(kopia.lage()).tillagningar).toHaveLength(1)
    expect(r.saknarMat).toEqual([middag(NASTA_MAN), middag(NASTA_TIS), middag(NASTA_ONS)])
  })

  it('en tillagning vars alla platser är upptagna, och som inte har frysportioner, skapas inte', () => {
    const kopia = veckaMedGryta(FIKTIV_TESTGRYTA, 0)
    const id = raknare()
    for (const d of [NASTA_MAN, NASTA_TIS, NASTA_ONS]) sattInnehall(kopia, middag(d), { sort: 'okant' }, id)
    const r = kopieraVecka(kopia, MAN, NASTA_MAN, FIKTIV_PROFIL, id)
    expect(r.tillagningar).toBe(0)
    expect(r.upptagna).toBe(3)
    expect(iNastaVecka(kopia.lage()).tillagningar).toHaveLength(0)
  })

  it('en tillagning utan måltider och utan frysportioner kopieras inte, men nämns', () => {
    const kopia = new Arbetskopia(TOMT_PLANLAGE, NU)
    const id = raknare()
    planeraTillagning(kopia, FIKTIV_TESTGRYTA, ONS, 4, { maltider: [], frys: 0 }, id)
    const r = kopieraVecka(kopia, MAN, NASTA_MAN, FIKTIV_PROFIL, id)
    expect(r.tillagningar).toBe(0)
    expect(r.ejKopierade).toEqual(['Testgryta'])
    expect(iNastaVecka(kopia.lage()).tillagningar).toHaveLength(0)
  })
})

describe('V1: matlådor från en tillagning före veckan tappas inte tyst', () => {
  it('gryta söndagen före med middag mån och tis: platserna lämnas tomma och listas som saknar mat', () => {
    const kopia = new Arbetskopia(TOMT_PLANLAGE, NU)
    const id = raknare()
    planeraTillagning(kopia, FIKTIV_TESTGRYTA, SONDAG_FORE, 4, { maltider: [middag(SONDAG_FORE), middag(MAN), middag(TIS)], frys: 1 }, id)
    sattInnehall(kopia, { datum: MAN, typ: 'lunch' }, matsalsinnehall(FIKTIV_PROFIL, 'normal', null), id)
    const r = kopieraVecka(kopia, MAN, NASTA_MAN, FIKTIV_PROFIL, id)
    expect(r).toMatchObject({ tillagningar: 0, maltider: 1 })
    expect(r.saknarMat).toEqual([middag(NASTA_MAN), middag(NASTA_TIS)])
    expect(maltidPa(kopia.lage(), middag(NASTA_MAN))).toBeUndefined()
    expect(maltidPa(kopia.lage(), middag(NASTA_TIS))).toBeUndefined()
  })
})

describe('V1: kvittot efter kopiering', () => {
  const ord = { klar: 'Förra veckan kopierad', redanPlanerad: 'Veckan är redan planerad – inget kopierades.', ingenPlan: 'Förra veckan har ingen plan att kopiera.' }
  const tomt: Kopieringsresultat = { tillagningar: 0, maltider: 0, upptagna: 0, finnsRedan: 0, saknarMat: [], ejKopierade: [] }

  it('säger vilka dagar som saknar mat', () => {
    const r: Kopieringsresultat = { ...tomt, maltider: 1, saknarMat: [middag(NASTA_MAN), { datum: NASTA_TIS, typ: 'lunch' }, middag(NASTA_TIS)] }
    expect(kopieringstext(r, ord)).toEqual({ kopierat: true, text: 'Förra veckan kopierad. Saknar mat: mån 18 jan (middag), tis 19 jan (lunch, middag).' })
  })

  it('nämner tillagningar som inte kopierades', () => {
    expect(kopieringstext({ ...tomt, maltider: 4, ejKopierade: ['Testgryta'] }, ord).text).toBe('Förra veckan kopierad. Kopierades inte, saknar måltider: Testgryta.')
  })

  it('en andra kopiering säger att veckan redan är planerad', () => {
    expect(kopieringstext({ ...tomt, upptagna: 7 }, ord)).toEqual({ kopierat: false, text: ord.redanPlanerad })
    expect(kopieringstext({ ...tomt, finnsRedan: 1 }, ord)).toEqual({ kopierat: false, text: ord.redanPlanerad })
    // Matlådor från veckan före saknas fortfarande: det nämns också vid en ny körning.
    expect(kopieringstext({ ...tomt, upptagna: 5, saknarMat: [middag(NASTA_MAN)] }, ord)).toEqual({
      kopierat: false,
      text: 'Veckan är redan planerad – inget kopierades. Saknar mat: mån 18 jan (middag).',
    })
  })

  it('ingen plan, eller bara matlådor från veckan före', () => {
    expect(kopieringstext(tomt, ord)).toEqual({ kopierat: false, text: ord.ingenPlan })
    expect(kopieringstext({ ...tomt, saknarMat: [middag(NASTA_MAN)] }, ord)).toEqual({ kopierat: false, text: 'Inget kunde kopieras. Saknar mat: mån 18 jan (middag).' })
  })
})

describe('V1: dubbeltryck och Ångra i databasen', () => {
  const oppna: StadigDatabas[] = []
  afterEach(() => {
    for (const db of oppna.splice(0)) db.close()
  })
  async function databasMedVecka() {
    const db = await oppnaDatabas(uniktNamn())
    oppna.push(db)
    const kalla = veckaMedGryta()
    await korPlanandring(db, NU, (k) => {
      for (const t of kalla.alla('tillagning')) k.satt('tillagning', t)
      for (const p of kalla.alla('portion')) k.satt('portion', p)
      for (const m of kalla.alla('maltid')) k.satt('maltid', m)
    })
    return db
  }
  const sorterat = (lage: Planlage) => ({
    tillagningar: [...lage.tillagningar].sort((a, b) => a.id.localeCompare(b.id)),
    portioner: [...lage.portioner].sort((a, b) => a.id.localeCompare(b.id)),
    maltider: [...lage.maltider].sort((a, b) => a.id.localeCompare(b.id)),
  })

  it('två tryck samtidigt ger en tillagning och sju måltider, inte dubbelt', async () => {
    const db = await databasMedVecka()
    const id = raknare('tryck')
    await Promise.all([
      korPlanandring(db, NU, (k) => void kopieraVecka(k, MAN, NASTA_MAN, FIKTIV_PROFIL, id)),
      korPlanandring(db, NU, (k) => void kopieraVecka(k, MAN, NASTA_MAN, FIKTIV_PROFIL, id)),
    ])
    const nasta = iNastaVecka(await lasPlanlage(db))
    expect(nasta.tillagningar).toHaveLength(1)
    expect(nasta.maltider).toHaveLength(7)
    expect(inkop(await lasPlanlage(db), 'testkött')).toBe('600 g')
  })

  it('en asynkron ändring stoppas innan något skrivs, så att transaktionen aldrig väntar utanför databasen', async () => {
    const db = await databasMedVecka()
    const fore = sorterat(await lasPlanlage(db))
    const asynkron = (async (k: Arbetskopia) => void kopieraVecka(k, MAN, NASTA_MAN, FIKTIV_PROFIL, raknare('async'))) as unknown as (k: Arbetskopia) => void
    await expect(korPlanandring(db, NU, asynkron)).rejects.toThrow('En planändring får inte vara asynkron.')
    expect(sorterat(await lasPlanlage(db))).toEqual(fore)
  })

  it('en ny körning efter att den första sparats ändrar ingenting', async () => {
    const db = await databasMedVecka()
    const id = raknare('ny')
    await korPlanandring(db, NU, (k) => void kopieraVecka(k, MAN, NASTA_MAN, FIKTIV_PROFIL, id))
    const fore = sorterat(await lasPlanlage(db))
    const andringar = await korPlanandring(db, NU, (k) => void kopieraVecka(k, MAN, NASTA_MAN, FIKTIV_PROFIL, id))
    expect(andringar).toEqual([])
    expect(sorterat(await lasPlanlage(db))).toEqual(fore)
  })

  // Vecka kopierar förra veckan till vald vecka; söndagsflödet kopierar veckan som gått till nästa.
  // Båda kör samma ändring genom korPlanandring, och Ångra skriver tillbaka det som fanns före.
  it.each([
    ['Vecka: förra veckan till vald vecka', MAN, NASTA_MAN],
    ['söndagsflödet: veckan som gått till nästa', MAN, NASTA_MAN],
  ])('Ångra efter kopiering (%s) ger exakt läget före', async (_namn, fran, till) => {
    const db = await databasMedVecka()
    const fore = sorterat(await lasPlanlage(db))
    const andringar = await korPlanandring(db, NU, (k) => void kopieraVecka(k, fran, till, FIKTIV_PROFIL, raknare('angra')))
    expect(andringar.length).toBeGreaterThan(0)
    await angra(db, andringar)
    expect(sorterat(await lasPlanlage(db))).toEqual(fore)
  })
})
