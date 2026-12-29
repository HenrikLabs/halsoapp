/** Fas 7b: portionsstorlek, åts inte, mina måltider, extra och alkohol, taggar, datakvalitet, rester som lunch, betyg och delning. */
import { describe, expect, it } from 'vitest'
import type { Dagslogg, Dagstagg, Inkopsstatus, Standardmaltid, Tillagning } from '../db/typer'
import { fiktivtRecept } from '../test/fiktivdata'
import { Arbetskopia, TOMT_PLANLAGE, slaIhop, type Andring, type Planlage } from './andringar'
import { dagkvalitet, dagkvalitetText, kontrolleraIntag } from './datakvalitet'
import {
  STANDARD_EXTRAVARDEN,
  alkoholtext,
  dagensExtra,
  extraNamn,
  laggTillAlkohol,
  laggTillExtra,
  summeraExtra,
  taBortEnExtra,
  tolkaExtravarden,
} from './extra'
import { byggInkopslista, inkopslistaSomText } from './inkopslista'
import {
  andraEgenMaltid,
  atsInte,
  bekraftaMaltid,
  egenMaltidAnvandBakat,
  foreslagenStorlek,
  maltidPa,
  matsalsinnehall,
  naringForEgenMaltid,
  namnForEgenMaltid,
  sattInnehall,
  sattPortionsstorlek,
  sparaSomMinMaltid,
  tolkaPortionsminne,
} from './maltider'
import { atetSumma, dagsnaring, portionsstorlekText } from './naring'
import { STANDARD_TAGGREGLER, arBortraknad, sattTagg, taBortTaggPaDag, taggarPa, taggdagar, taggperiodtext, tolkaTaggregler } from './taggar'
import { betygAttFraga, betygForTillagning, foreslaFordelning, planeraTillagning } from './tillagning'
import { FIKTIV_PROFIL, FIKTIV_TESTGRYTA } from '../test/fiktivdata'

const NU = '2027-01-10T18:00:00+01:00'
// Påhittad vecka: måndag 11 januari 2027 – söndag 17 januari 2027.
const SONDAG = '2027-01-10'
const MANDAG = '2027-01-11'
const TISDAG = '2027-01-12'
const ONSDAG = '2027-01-13'

const GRATANG = fiktivtRecept({ id: 'r-gratang', namn: 'Testgratäng', naringPerPortion: { kcal: 500, protein: 40, kolhydrater: 40, fett: 20, fiber: 4 } })
const SHAKE: Standardmaltid = {
  id: 's-shake',
  namn: 'Testshake',
  typ: 'mellanmal',
  beskrivning: null,
  naring: { kcal: 200, protein: 25, kolhydrater: null, fett: null, fiber: null },
  arkiverad: false,
  skapad: NU,
  andrad: NU,
}

function raknare(prefix = 'id') {
  let n = 0
  return () => `${prefix}-${++n}`
}

/** Gratäng söndag med 4 portioner: middag sön, mån, tis och en i frysen. */
function scenario(lage: Planlage = { ...TOMT_PLANLAGE, standardmaltider: [SHAKE] }) {
  const kopia = new Arbetskopia(lage, NU)
  const id = raknare()
  const tillagning = planeraTillagning(kopia, GRATANG, SONDAG, 4, foreslaFordelning(kopia.lage(), SONDAG, 4, 3), id)
  return { kopia, id, tillagning }
}

describe('portionsstorlek', () => {
  it('räknar om näringen men påverkar inte portionsförrådet', () => {
    const { kopia } = scenario()
    const m = maltidPa(kopia.lage(), { datum: MANDAG, typ: 'middag' })!
    sattPortionsstorlek(kopia, m.id, 1.5)
    bekraftaMaltid(kopia, m.id, MANDAG)
    const n = dagsnaring(kopia.lage(), MANDAG)
    expect(n.kant.kcal).toBe(750)
    expect(n.kant.protein).toBe(60)
    // En portion är fortfarande en portion i kylen.
    expect(kopia.lage().portioner.filter((p) => p.status === 'uppaten')).toHaveLength(1)
  })

  it('godtar bara ¾, 1, 1¼ och 1½ och bara för portioner och egna måltider', () => {
    const { kopia, id } = scenario()
    const m = maltidPa(kopia.lage(), { datum: MANDAG, typ: 'middag' })!
    expect(sattPortionsstorlek(kopia, m.id, 2)?.portionsstorlek).toBe(1)
    const matsal = sattInnehall(kopia, { datum: MANDAG, typ: 'lunch' }, matsalsinnehall(FIKTIV_PROFIL, 'normal', null), id)
    expect(sattPortionsstorlek(kopia, matsal.id, 1.5)?.portionsstorlek).toBe(1)
    expect(['¾', '1', '1¼', '1½'].join()).toBe([0.75, 1, 1.25, 1.5].map(portionsstorlekText).join())
  })

  it('föreslår senaste valet per recept när en måltid planeras', () => {
    const minne = tolkaPortionsminne({ 'recept:r-gratang': 1.25, 'egen:s-shake': 0.75, skrap: 7 })
    expect(minne).toEqual({ 'recept:r-gratang': 1.25, 'egen:s-shake': 0.75 })
    const kopia = new Arbetskopia({ ...TOMT_PLANLAGE, standardmaltider: [SHAKE] }, NU)
    const id = raknare()
    planeraTillagning(kopia, GRATANG, SONDAG, 2, foreslaFordelning(kopia.lage(), SONDAG, 2, 3), id, minne)
    expect(maltidPa(kopia.lage(), { datum: SONDAG, typ: 'middag' })?.portionsstorlek).toBe(1.25)
    const shake = sattInnehall(kopia, { datum: MANDAG, typ: 'mellanmal' }, { sort: 'standard', standardmaltidId: SHAKE.id, naring: null }, id, minne)
    expect(shake.portionsstorlek).toBe(0.75)
    expect(foreslagenStorlek({ sort: 'okant' }, kopia.lage(), minne)).toBe(1)
  })
})

describe('åts inte', () => {
  it('ett tryck, även på en tom plats, räknas som känt och släpper portionen', () => {
    const { kopia, id } = scenario()
    const tom = atsInte(kopia, { datum: MANDAG, typ: 'frukost' }, id)
    expect(tom).toMatchObject({ status: 'ej_aten', innehall: { sort: 'okant' } })
    const middag = maltidPa(kopia.lage(), { datum: MANDAG, typ: 'middag' })!
    atsInte(kopia, { datum: MANDAG, typ: 'middag' }, id)
    expect(kopia.hamta('maltid', middag.id)?.status).toBe('ej_aten')
    const n = dagsnaring(kopia.lage(), MANDAG)
    expect(n.ejAten).toBe(2)
    expect(n.saknas).toBe(0)
  })
})

describe('mina måltider', () => {
  it('sparar en registrerad portion som egen måltid med näringen gånger storleken', () => {
    const { kopia, id } = scenario()
    const m = sattPortionsstorlek(kopia, maltidPa(kopia.lage(), { datum: MANDAG, typ: 'middag' })!.id, 1.25)!
    const naring = naringForEgenMaltid(m, kopia.lage())
    expect(naring).toEqual({ kcal: 625, protein: 50, kolhydrater: 50, fett: 25, fiber: 5 })
    expect(namnForEgenMaltid(m, kopia.lage())).toBe('Testgratäng')
    const egen = sparaSomMinMaltid(kopia, { namn: '  Testgratäng stor ', typ: 'middag', beskrivning: null, naring }, id)
    expect(egen).toMatchObject({ namn: 'Testgratäng stor', typ: 'middag', arkiverad: false })
    expect(sparaSomMinMaltid(kopia, { namn: ' ', typ: 'middag', beskrivning: null, naring }, id)).toBeNull()
  })

  it('matsal och äts ute ger sina uppskattade värden', () => {
    const kopia = new Arbetskopia(TOMT_PLANLAGE, NU)
    const matsal = { innehall: matsalsinnehall(FIKTIV_PROFIL, 'stor', 'Testgryta'), portionsstorlek: 1 }
    expect(naringForEgenMaltid(matsal, kopia.lage())).toMatchObject({ kcal: FIKTIV_PROFIL.matsal.stor.kcal, protein: FIKTIV_PROFIL.matsal.stor.protein })
    expect(namnForEgenMaltid(matsal, kopia.lage())).toBe('Testgryta')
    expect(naringForEgenMaltid({ innehall: { sort: 'ute', beskrivning: null, kcal: 900 }, portionsstorlek: 1 }, kopia.lage()).kcal).toBe(900)
  })

  it('nya värden ”från i dag” låser de gamla på tidigare dagar', () => {
    const kopia = new Arbetskopia({ ...TOMT_PLANLAGE, standardmaltider: [SHAKE] }, NU)
    const id = raknare()
    const shake = { sort: 'standard' as const, standardmaltidId: SHAKE.id, naring: null }
    const mandag = sattInnehall(kopia, { datum: MANDAG, typ: 'mellanmal' }, shake, id)
    bekraftaMaltid(kopia, mandag.id, MANDAG)
    sattInnehall(kopia, { datum: ONSDAG, typ: 'mellanmal' }, shake, id)
    expect(egenMaltidAnvandBakat(kopia.lage(), SHAKE.id, TISDAG)).toBe(1)
    andraEgenMaltid(kopia, SHAKE.id, { ...SHAKE.naring, kcal: 260 }, TISDAG)
    expect(dagsnaring(kopia.lage(), MANDAG).kant.kcal).toBe(200)
    expect(dagsnaring(kopia.lage(), ONSDAG).planerat.kcal).toBe(260)
    expect(egenMaltidAnvandBakat(kopia.lage(), SHAKE.id, TISDAG)).toBe(0)
  })

  it('nya värden ”även bakåt” räknar om historiken', () => {
    const kopia = new Arbetskopia({ ...TOMT_PLANLAGE, standardmaltider: [SHAKE] }, NU)
    const m = sattInnehall(kopia, { datum: MANDAG, typ: 'mellanmal' }, { sort: 'standard', standardmaltidId: SHAKE.id, naring: null }, raknare())
    bekraftaMaltid(kopia, m.id, MANDAG)
    andraEgenMaltid(kopia, SHAKE.id, { ...SHAKE.naring, kcal: 260 }, null)
    expect(dagsnaring(kopia.lage(), MANDAG).kant.kcal).toBe(260)
  })
})

describe('extra och alkohol', () => {
  const varden = tolkaExtravarden({ storlek: { mellan: 320 }, alkohol: { vin: -5 } })

  it('tolkar inställningar och ersätter ogiltiga värden med standard', () => {
    expect(varden.storlek).toEqual({ liten: 150, mellan: 320, stor: 500 })
    expect(varden.alkohol.vin).toBe(STANDARD_EXTRAVARDEN.alkohol.vin)
    expect(tolkaExtravarden(undefined)).toEqual(STANDARD_EXTRAVARDEN)
  })

  it('flera extra samma dag, med valfri text', () => {
    const kopia = new Arbetskopia(TOMT_PLANLAGE, NU)
    const id = raknare()
    laggTillExtra(kopia, MANDAG, 'snacks', 'mellan', ' chips ', varden, id)
    laggTillExtra(kopia, MANDAG, 'efterratt', 'liten', '', varden, id)
    const { extra } = dagensExtra(kopia.lage(), MANDAG)
    expect(extra.map(extraNamn)).toEqual(['Snacks och godis, mellan – chips', 'Efterrätt, litet'])
    expect(summeraExtra(extra).extra).toEqual({ antal: 2, kcal: 470, standardglas: 0 })
  })

  it('samma dryck samma dag ökar antalet; minska tar bort en i taget', () => {
    const kopia = new Arbetskopia(TOMT_PLANLAGE, NU)
    const id = raknare()
    laggTillAlkohol(kopia, MANDAG, 'ol33', varden, id)
    const ol = laggTillAlkohol(kopia, MANDAG, 'ol33', varden, id)
    laggTillAlkohol(kopia, MANDAG, 'vin', varden, id)
    laggTillAlkohol(kopia, MANDAG, 'vin', varden, id)
    expect(ol).toMatchObject({ antal: 2, kcal: 280, standardglas: 2.2 })
    expect(extraNamn(ol)).toBe('Öl 33 cl × 2')
    const s = summeraExtra(kopia.alla('extra')).alkohol
    expect(s).toEqual({ antal: 4, kcal: 520, standardglas: 4.6 })
    expect(alkoholtext(s)).toBe('4 drycker (≈ 4,6 standardglas) ≈ 520 kcal')
    taBortEnExtra(kopia, ol.id)
    expect(kopia.hamta('extra', ol.id)).toMatchObject({ antal: 1, kcal: 140, standardglas: 1.1 })
    taBortEnExtra(kopia, ol.id)
    expect(kopia.hamta('extra', ol.id)).toBeUndefined()
  })

  it('räknas in i det som ätits och redovisas separat, men aldrig i proteinet', () => {
    const { kopia, id } = scenario()
    bekraftaMaltid(kopia, maltidPa(kopia.lage(), { datum: MANDAG, typ: 'middag' })!.id, MANDAG)
    laggTillExtra(kopia, MANDAG, 'snacks', 'stor', null, varden, id)
    laggTillAlkohol(kopia, MANDAG, 'ol50', varden, id)
    const n = dagsnaring(kopia.lage(), MANDAG)
    expect(n.extra.kcal).toBe(500)
    expect(n.alkohol).toEqual({ antal: 1, kcal: 215, standardglas: 1.6 })
    expect(atetSumma(n)).toEqual({ kcal: 500 + 500 + 215, protein: 40, antal: 3 })
  })
})

describe('taggar', () => {
  const nyttId = raknare('t')
  function tillampa(taggar: Dagstagg[], andringar: Andring[]): Dagstagg[] {
    const per = new Map(taggar.map((t) => [t.id, t]))
    for (const a of andringar) {
      if (a.efter === undefined) per.delete(a.nyckel as string)
      else per.set(a.nyckel as string, a.efter as Dagstagg)
    }
    return [...per.values()]
  }

  it('en tagg per dag i följd slås ihop till en period', () => {
    let taggar = tillampa([], sattTagg([], 'sjuk', MANDAG, MANDAG, null, NU, nyttId))
    taggar = tillampa(taggar, sattTagg(taggar, 'sjuk', TISDAG, TISDAG, null, NU, nyttId))
    taggar = tillampa(taggar, sattTagg(taggar, 'resa', TISDAG, TISDAG, null, NU, nyttId))
    expect(taggar.filter((t) => t.typ === 'sjuk')).toEqual([expect.objectContaining({ fran: MANDAG, till: TISDAG })])
    // En period som fyller luckan mellan två perioder slår ihop alla tre.
    taggar = tillampa(taggar, sattTagg(taggar, 'sjuk', '2027-01-14', '2027-01-15', null, NU, nyttId))
    taggar = tillampa(taggar, sattTagg(taggar, 'sjuk', ONSDAG, ONSDAG, null, NU, nyttId))
    expect(taggar.filter((t) => t.typ === 'sjuk')).toEqual([expect.objectContaining({ fran: MANDAG, till: '2027-01-15' })])
    expect(taggperiodtext(taggar.find((t) => t.typ === 'sjuk')!)).toBe('Sjuk mån 11 jan–fre 15 jan')
    expect(taggdagar(taggar.find((t) => t.typ === 'sjuk')!, TISDAG, '2027-01-17')).toBe(4)
  })

  it('”annat” slås bara ihop med samma text', () => {
    let taggar = tillampa([], sattTagg([], 'annat', MANDAG, MANDAG, 'flytt', NU, nyttId))
    taggar = tillampa(taggar, sattTagg(taggar, 'annat', TISDAG, TISDAG, 'kalas', NU, nyttId))
    expect(taggar).toHaveLength(2)
  })

  it('att ta bort en dag mitt i en period delar den', () => {
    let taggar = tillampa([], sattTagg([], 'resa', MANDAG, '2027-01-15', null, NU, nyttId))
    taggar = tillampa(taggar, taBortTaggPaDag(taggar, 'resa', ONSDAG, NU, nyttId))
    expect(taggar.map((t) => [t.fran, t.till]).sort()).toEqual([[MANDAG, TISDAG], ['2027-01-14', '2027-01-15']])
    taggar = tillampa(taggar, taBortTaggPaDag(taggar, 'resa', MANDAG, NU, nyttId))
    expect(taggarPa(taggar, MANDAG)).toEqual([])
    expect(taggarPa(taggar, TISDAG)).toHaveLength(1)
  })

  it('räknar bort sjuk och resa som standard, men inte fest', () => {
    const taggar = tillampa([], [...sattTagg([], 'fest', MANDAG, MANDAG, null, NU, nyttId), ...sattTagg([], 'sjuk', TISDAG, TISDAG, null, NU, nyttId)])
    expect(arBortraknad(taggar, MANDAG, STANDARD_TAGGREGLER)).toBe(false)
    expect(arBortraknad(taggar, TISDAG, STANDARD_TAGGREGLER)).toBe(true)
    const regler = tolkaTaggregler({ fest: true, sjuk: 'ja' })
    expect(regler.fest).toBe(true)
    expect(regler.sjuk).toBe(true)
    expect(arBortraknad(taggar, MANDAG, regler)).toBe(true)
  })
})

describe('datakvalitet per dag', () => {
  const logg = (datum: string, vikt: number | null): Pick<Dagslogg, 'datum' | 'vikt'> => ({ datum, vikt })

  function komplettDag(kopia: Arbetskopia, datum: string, id: () => string) {
    sattInnehall(kopia, { datum, typ: 'frukost' }, { sort: 'standard', standardmaltidId: SHAKE.id, naring: null }, id)
    sattInnehall(kopia, { datum, typ: 'lunch' }, matsalsinnehall(FIKTIV_PROFIL, 'normal', null), id)
    for (const m of kopia.alla('maltid').filter((x) => x.datum === datum)) bekraftaMaltid(kopia, m.id, datum)
  }

  it('komplett med vikt och alla huvudmåltider; åts inte räknas som känt', () => {
    const { kopia, id } = scenario()
    komplettDag(kopia, MANDAG, id)
    const u = { lage: kopia.lage(), dagsloggar: [logg(MANDAG, 80)], taggar: [], regler: STANDARD_TAGGREGLER }
    expect(dagkvalitet(u, MANDAG, ONSDAG).status).toBe('komplett')

    atsInte(kopia, { datum: MANDAG, typ: 'middag' }, id)
    expect(dagkvalitet({ ...u, lage: kopia.lage() }, MANDAG, ONSDAG)).toMatchObject({ status: 'komplett', intagKomplett: true })
  })

  it('delvis när vikt, en huvudmåltid eller bekräftelse saknas', () => {
    const { kopia, id } = scenario()
    komplettDag(kopia, MANDAG, id)
    const u = { lage: kopia.lage(), dagsloggar: [], taggar: [], regler: STANDARD_TAGGREGLER }
    const utanVikt = dagkvalitet(u, MANDAG, ONSDAG)
    expect(utanVikt).toMatchObject({ status: 'delvis', intagKomplett: true, harVikt: false })
    expect(dagkvalitetText(utanVikt)).toBe('Delvis: vikt saknas')

    // Tisdag: bara middag, planerad.
    const tis = dagkvalitet({ ...u, dagsloggar: [logg(TISDAG, 80)] }, TISDAG, ONSDAG)
    expect(tis.intag).toMatchObject({ saknade: ['frukost', 'lunch'], obekraftade: 1 })
    expect(dagkvalitetText(tis)).toBe('Delvis: frukost saknas, lunch saknas, 1 ej bekräftad')
  })

  it('ett mellanmål som finns måste också vara bekräftat, och okänt innehåll saknar näring', () => {
    const { kopia, id } = scenario()
    komplettDag(kopia, MANDAG, id)
    sattInnehall(kopia, { datum: MANDAG, typ: 'mellanmal' }, { sort: 'okant' }, id)
    expect(kontrolleraIntag(kopia.lage().maltider.filter((m) => m.datum === MANDAG), kopia.lage())).toMatchObject({ komplett: false, obekraftade: 1 })
    bekraftaMaltid(kopia, maltidPa(kopia.lage(), { datum: MANDAG, typ: 'mellanmal' })!.id, MANDAG)
    expect(kontrolleraIntag(kopia.lage().maltider.filter((m) => m.datum === MANDAG), kopia.lage())).toMatchObject({ komplett: false, utanNaring: 1 })
  })

  it('bortraknad med en tagg som räknas bort, och ingen status för framtida dagar', () => {
    const { kopia, id } = scenario()
    komplettDag(kopia, MANDAG, id)
    const taggar = sattTagg([], 'sjuk', MANDAG, MANDAG, null, NU, () => 'tagg').map((a) => a.efter as Dagstagg)
    const u = { lage: kopia.lage(), dagsloggar: [logg(MANDAG, 80)], taggar, regler: STANDARD_TAGGREGLER }
    expect(dagkvalitet(u, MANDAG, ONSDAG).status).toBe('bortraknad')
    expect(dagkvalitet(u, '2027-01-14', ONSDAG).status).toBeNull()
    expect(dagkvalitet(u, ONSDAG, ONSDAG).status).toBe('delvis')
  })
})

describe('rester som lunch', () => {
  const mall = { resterDagar: [1, 2], matsalDagar: [2, 3, 4, 5] }

  it('fyller lunch på resterdagar i tidsordning, aldrig samma dag eller matsalsdagar', () => {
    // Söndag, 3 dagars hållbarhet: middag sön, lunch mån (rester), middag mån, (tis är matsal) middag tis.
    const f = foreslaFordelning(TOMT_PLANLAGE, SONDAG, 5, 3, mall)
    expect(f.maltider).toEqual([
      { datum: SONDAG, typ: 'middag' },
      { datum: MANDAG, typ: 'lunch' },
      { datum: MANDAG, typ: 'middag' },
      { datum: TISDAG, typ: 'middag' },
    ])
    expect(f.frys).toBe(1)
  })

  it('utan resterdagar blir det som förut: bara middagar', () => {
    expect(foreslaFordelning(TOMT_PLANLAGE, SONDAG, 4, 3, { resterDagar: [], matsalDagar: [] }).maltider.map((p) => p.typ)).toEqual(['middag', 'middag', 'middag'])
  })

  it('hoppar över upptagna luncher', () => {
    const kopia = new Arbetskopia(TOMT_PLANLAGE, NU)
    sattInnehall(kopia, { datum: MANDAG, typ: 'lunch' }, { sort: 'okant' }, raknare())
    const f = foreslaFordelning(kopia.lage(), SONDAG, 3, 2, mall)
    expect(f.maltider).toEqual([{ datum: SONDAG, typ: 'middag' }, { datum: MANDAG, typ: 'middag' }])
  })
})

describe('betyg efter matlagning', () => {
  const lagad = (id: string, lagadDatum: string, betyg: Tillagning['betyg'] = null): Tillagning => ({
    id, receptId: 'r', receptNamn: 'Testgratäng', naringPerPortion: GRATANG.naringPerPortion, datum: lagadDatum, portioner: 4,
    status: 'lagad', lagadDatum, betyg, betygAnteckning: null, skapad: NU, andrad: NU,
  })

  it('anteckningen läggs till med datum i receptets anteckningar', () => {
    expect(betygForTillagning(lagad('a', SONDAG), 'Gammal anteckning', 4, ' Mer salt ')).toEqual({
      receptBetyg: 4,
      receptAnteckningar: 'Gammal anteckning\n2027-01-10: Mer salt',
      betygAnteckning: 'Mer salt',
    })
    expect(betygForTillagning(lagad('a', SONDAG), null, 5, '')).toEqual({ receptBetyg: 5, receptAnteckningar: null, betygAnteckning: null })
  })

  it('frågar bara dagen efter, om betyg saknas och raden inte stängts', () => {
    const t = [lagad('a', SONDAG), lagad('b', SONDAG, 3), lagad('c', MANDAG), lagad('d', SONDAG)]
    expect(betygAttFraga(t, MANDAG, ['d']).map((x) => x.id)).toEqual(['a'])
    expect(betygAttFraga(t, TISDAG, []).map((x) => x.id)).toEqual(['c'])
  })
})

describe('dela inköpslistan', () => {
  it('ren text per kategori, utan avbockade varor och det som finns hemma', () => {
    const recept = fiktivtRecept({
      id: 'r1',
      namn: 'Testgryta',
      ingredienser: [
        { namn: 'gul lök', mangd: 2, enhet: 'st', kategori: 'Grönt', basvara: false, anteckning: null },
        { namn: 'krossade tomater', mangd: 400, enhet: 'g', kategori: 'Konserver', basvara: false, anteckning: null },
        { namn: 'salt', mangd: 1, enhet: 'tsk', kategori: null, basvara: true, anteckning: null },
      ],
    })
    const kopia = new Arbetskopia(TOMT_PLANLAGE, NU)
    const t = planeraTillagning(kopia, recept, MANDAG, 4, { maltider: [], frys: 0 }, raknare())
    const status: Inkopsstatus[] = [{ nyckel: 'gul lök', avbockad: true, finnsHemma: false, bekraftat: { [t.id]: { mangder: { st: 2 }, efterBehov: false, hemma: false } }, skapad: NU, andrad: NU }]
    const lista = byggInkopslista({
      fran: MANDAG, till: '2027-01-17', tillagningar: [t], recept: [recept], aterkommande: [], egna: [], basvaror: ['salt'],
      kategorier: [], varukategorier: new Map(), status,
    })
    const text = inkopslistaSomText(lista)
    expect(text).toContain('krossade tomater, 400 g')
    expect(text).not.toContain('gul lök')
    expect(text.trim().endsWith('- salt, 1 tsk')).toBe(true)
    expect(text.indexOf('Kolla hemma')).toBeGreaterThan(text.indexOf('krossade tomater'))
  })
})

// slaIhop används för att säkerställa att ändringslistor kan slås ihop med extra-tabellen.
it('extra kan ångras som andra planändringar', () => {
  const kopia = new Arbetskopia(TOMT_PLANLAGE, NU)
  laggTillExtra(kopia, MANDAG, 'dryck', 'liten', null, STANDARD_EXTRAVARDEN, raknare())
  const andringar = slaIhop(kopia.andringar())
  expect(andringar).toEqual([expect.objectContaining({ tabell: 'extra', fore: undefined })])
})

describe('P3: loggad portionsstorlek justerar näringen men inte lådorna', () => {
  it('en loggad 1,5 portion av grundreceptet (600 kcal) ger 900 kcal och förbrukar bara en låda', () => {
    const kopia = new Arbetskopia(TOMT_PLANLAGE, NU)
    const id = raknare()
    planeraTillagning(kopia, FIKTIV_TESTGRYTA, SONDAG, 4, foreslaFordelning(kopia.lage(), SONDAG, 4, 3), id)
    const lador = kopia.lage().portioner.map((p) => p.id)
    const m = maltidPa(kopia.lage(), { datum: MANDAG, typ: 'middag' })!
    sattPortionsstorlek(kopia, m.id, 1.5)
    bekraftaMaltid(kopia, m.id, MANDAG)

    expect(dagsnaring(kopia.lage(), MANDAG).kant.kcal).toBe(900)
    expect(dagsnaring(kopia.lage(), MANDAG).kant.protein).toBe(60)
    // Samma fyra lådor som förut, ingen ny, och bara den ätna är förbrukad.
    const efter = kopia.lage().portioner
    expect(efter.map((p) => p.id)).toEqual(lador)
    expect(efter.filter((p) => p.status === 'uppaten')).toHaveLength(1)
    expect(efter.filter((p) => p.status === 'uppaten')[0]?.id).toBe(m.innehall.sort === 'portion' ? m.innehall.portionId : null)
  })
})
