import { describe, expect, it } from 'vitest'
import type { Standardmaltid } from '../db/typer'
import { FIKTIV_PROFIL, fiktivtRecept } from '../test/fiktivdata'
import { Arbetskopia, TOMT_PLANLAGE, type Planlage } from './andringar'
import { maltidPa, sattInnehall } from './maltider'
import { dagsnaring } from './naring'
import { raknaVeckomeny, tillampaVeckomeny, tolkaVeckomeny, vantarPaRecept } from './veckomeny'

const NU = '2027-01-10T18:00:00+01:00'
const GRATANG = fiktivtRecept({ id: 'r-gratang', namn: 'Testgratäng', portioner: 4, naringPerPortion: { kcal: 500, protein: 48, kolhydrater: 40, fett: 15, fiber: 5 } })
const RECEPT = [GRATANG]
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

function raknare() {
  let n = 0
  return () => `id-${++n}`
}

/** Exemplet ur IMPORTFORMAT.md med påhittade namn. */
const MENY = {
  namn: 'Testvecka',
  tillagningar: [{ ref: 'gratang', recept: 'testgratäng', datum: '2027-01-10', portioner: 4, frys: 1 }],
  maltider: [
    { datum: '2027-01-10', typ: 'middag', sort: 'portion', tillagning: 'gratang' },
    { datum: '2027-01-11', typ: 'frukost', sort: 'standard', standard: 'Testgröt' },
    { datum: '2027-01-11', typ: 'lunch', sort: 'matsal', storlek: 'normal' },
    { datum: '2027-01-11', typ: 'middag', sort: 'portion', tillagning: 'gratang' },
    { datum: '2027-01-12', typ: 'frukost', sort: 'standard', standard: 'Testsmoothie' },
    { datum: '2027-01-12', typ: 'lunch', sort: 'matsal', storlek: 'latt', beskrivning: 'soppa' },
    { datum: '2027-01-12', typ: 'middag', sort: 'portion', tillagning: 'gratang' },
    { datum: '2027-01-13', typ: 'middag', sort: 'ute', beskrivning: 'hos vänner' },
  ],
}

function importera(meny: unknown, lage: Planlage = { ...TOMT_PLANLAGE, standardmaltider: [GROT] }, krockval: 'behall' | 'ersatt' = 'behall') {
  const plan = tolkaVeckomeny(meny, lage, RECEPT, [])
  const kopia = new Arbetskopia(lage, NU)
  const resultat = tillampaVeckomeny(kopia, plan, krockval, RECEPT, FIKTIV_PROFIL, raknare())
  return { plan, kopia, resultat, lage: kopia.lage() }
}

describe('import av veckomeny', () => {
  it('exemplet: en tillagning, tre middagar, en i frysen, ny standardmåltid utan näring', () => {
    const { plan, resultat, lage } = importera(MENY)
    expect(plan.fel).toEqual([])
    expect(plan.maltider.filter((m) => m.fel)).toEqual([])
    expect(plan.nyaStandard.map((n) => n.namn)).toEqual(['Testsmoothie'])
    expect(resultat).toEqual({ tillagningar: 1, maltider: 8, nyaStandard: 1 })

    expect(lage.tillagningar).toHaveLength(1)
    expect(lage.tillagningar[0]).toMatchObject({ receptId: 'r-gratang', portioner: 4, datum: '2027-01-10' })
    expect(lage.portioner.filter((p) => p.plats === 'frys')).toHaveLength(1)
    const ny = lage.standardmaltider.find((s) => s.namn === 'Testsmoothie')!
    expect(ny.naring.kcal).toBeNull()
    expect(ny.typ).toBe('frukost')

    // Matsalsvärden kopieras från inställningarna.
    const lunch = maltidPa(lage, { datum: '2027-01-11', typ: 'lunch' })!
    expect(lunch.innehall).toMatchObject({ sort: 'matsal', storlek: 'normal', kcal: FIKTIV_PROFIL.matsal.normal.kcal })

    // Måndagens näring: gröt + matsal + en portion gratäng (planerat).
    const dag = dagsnaring(lage, '2027-01-11')
    expect(dag.planerat.antal).toBe(3)
  })

  it('recept som saknas ger fel för tillagningen och dess måltider', () => {
    const meny = { tillagningar: [{ ref: 'x', recept: 'Finns inte', datum: '2027-01-10', portioner: 2 }], maltider: [{ datum: '2027-01-10', typ: 'middag', sort: 'portion', tillagning: 'x' }] }
    const { plan, resultat } = importera(meny)
    expect(plan.tillagningar[0]!.fel).toContain('finns inte i biblioteket')
    expect(plan.maltider[0]!.fel).toBe('Tillagningen kan inte importeras.')
    expect(resultat).toEqual({ tillagningar: 0, maltider: 0, nyaStandard: 0 })
  })

  it('recept i samma import väntar tills det har importerats', () => {
    const meny = { tillagningar: [{ ref: 'n', recept: 'Nytt testrecept', datum: '2027-01-10', portioner: 2 }], maltider: [] }
    const plan = tolkaVeckomeny(meny, TOMT_PLANLAGE, RECEPT, ['Nytt testrecept'])
    expect(plan.tillagningar[0]!.fel).toBeNull()
    expect(vantarPaRecept(plan)).toEqual(['Nytt testrecept'])
  })

  it('fler måltider och frysportioner än portioner ger fel', () => {
    const meny = {
      tillagningar: [{ ref: 'g', recept: 'Testgratäng', datum: '2027-01-10', portioner: 2, frys: 1 }],
      maltider: [
        { datum: '2027-01-10', typ: 'middag', sort: 'portion', tillagning: 'g' },
        { datum: '2027-01-11', typ: 'middag', sort: 'portion', tillagning: 'g' },
      ],
    }
    const { plan, resultat } = importera(meny)
    expect(plan.tillagningar[0]!.fel).toBe('2 måltider och 1 i frysen, men bara 2 portioner.')
    expect(plan.maltider.every((m) => m.fel)).toBe(true)
    expect(resultat.tillagningar).toBe(0)
  })

  it('en portion kan inte ätas före tillagningsdagen, två måltider på samma plats ger fel', () => {
    const meny = {
      tillagningar: [{ ref: 'g', recept: 'Testgratäng', datum: '2027-01-11', portioner: 4 }],
      maltider: [
        { datum: '2027-01-10', typ: 'middag', sort: 'portion', tillagning: 'g' },
        { datum: '2027-01-11', typ: 'middag', sort: 'okant' },
        { datum: '2027-01-11', typ: 'middag', sort: 'portion', tillagning: 'g' },
        { datum: 'i morgon', typ: 'lunch', sort: 'okant' },
        { datum: '2027-01-12', typ: 'brunch', sort: 'okant' },
      ],
    }
    const { plan } = importera(meny)
    expect(plan.maltider.map((m) => m.fel !== null)).toEqual([true, false, true, true, true])
    expect(plan.tillagningar[0]!.fel).toBeNull()
  })

  it('krock med planerad måltid: behåll eller ersätt; registrerad måltid rörs aldrig', () => {
    const kopia = new Arbetskopia({ ...TOMT_PLANLAGE, standardmaltider: [GROT] }, NU)
    const id = raknare()
    sattInnehall(kopia, { datum: '2027-01-11', typ: 'frukost' }, { sort: 'okant' }, id)
    const lunch = sattInnehall(kopia, { datum: '2027-01-11', typ: 'lunch' }, { sort: 'okant' }, id)
    kopia.andra('maltid', lunch.id, { status: 'genomford' })
    const fore = kopia.lage()

    const plan = tolkaVeckomeny(MENY, fore, RECEPT, [])
    expect(plan.maltider[1]!.krock).not.toBeNull()
    expect(plan.maltider[2]!.hoppasOver).toBe('Redan registrerad.')
    expect(raknaVeckomeny(plan, 'behall').maltider).toBe(6)
    expect(raknaVeckomeny(plan, 'ersatt').maltider).toBe(7)

    const behall = importera(MENY, fore, 'behall').lage
    expect(maltidPa(behall, { datum: '2027-01-11', typ: 'frukost' })!.innehall).toEqual({ sort: 'okant' })
    const ersatt = importera(MENY, fore, 'ersatt').lage
    expect(maltidPa(ersatt, { datum: '2027-01-11', typ: 'frukost' })!.innehall).toEqual({ sort: 'standard', standardmaltidId: 's-grot', naring: null })
    expect(maltidPa(ersatt, { datum: '2027-01-11', typ: 'lunch' })!.innehall).toEqual({ sort: 'okant' })
  })

  it('samma meny två gånger ger inte dubbla tillagningar', () => {
    const forsta = importera(MENY).lage
    const andra = importera(MENY, forsta, 'ersatt')
    expect(andra.plan.tillagningar[0]!.finnsRedan).toBe(true)
    expect(andra.lage.tillagningar).toHaveLength(1)
    expect(andra.lage.standardmaltider.filter((s) => s.namn === 'Testsmoothie')).toHaveLength(1)
  })

  it('standardmåltider med näring i menyn skapas med näringen; befintliga rörs inte', () => {
    const meny = {
      ...MENY,
      standardmaltider: [
        { namn: 'testsmoothie', typ: 'frukost', beskrivning: 'bär och yoghurt', naring: { kcal: 300, protein: 20, kolhydrater: 35, fett: 8, fiber: 5 } },
        { namn: 'Testgröt', naring: { kcal: 999 } },
        { namn: 'Testmellis', typ: 'mellanmal', naring: { kcal: '150', protein: -3 } },
      ],
    }
    const { plan, lage } = importera(meny)
    expect(plan.befintligaStandard).toEqual(['Testgröt'])
    expect(plan.nyaStandard.map((n) => n.namn)).toEqual(['testsmoothie', 'Testmellis'])

    const smoothie = lage.standardmaltider.find((s) => s.namn === 'testsmoothie')!
    expect(smoothie).toMatchObject({ typ: 'frukost', beskrivning: 'bär och yoghurt', naring: { kcal: 300, protein: 20 } })
    // Måltiden använder den nya standardmåltiden och räknas som känd.
    expect(maltidPa(lage, { datum: '2027-01-12', typ: 'frukost' })!.innehall).toEqual({ sort: 'standard', standardmaltidId: smoothie.id, naring: null })
    expect(dagsnaring(lage, '2027-01-12').planerat.saknas).toBe(0)

    // Appens version behålls.
    expect(lage.standardmaltider.find((s) => s.id === 's-grot')!.naring.kcal).toBe(350)

    // Oläsliga värden blir okända, aldrig 0, och ger en varning. Oanvända standardmåltider skapas också.
    const mellis = plan.nyaStandard.find((n) => n.namn === 'Testmellis')!
    expect(mellis.typ).toBe('mellanmal')
    expect(mellis.naring).toMatchObject({ kcal: 150, protein: null })
    expect(mellis.varningar.join(' ')).toContain('protein')
  })

  it('standardmåltid utan näring i menyn skapas med okänd näring', () => {
    const { plan, lage } = importera(MENY)
    expect(plan.nyaStandard[0]!.naring.kcal).toBeNull()
    expect(dagsnaring(lage, '2027-01-12').planerat.saknas).toBe(1)
  })

  it('felaktig struktur ger fel utan att något sparas', () => {
    expect(tolkaVeckomeny('text', TOMT_PLANLAGE, RECEPT, []).fel).toHaveLength(1)
    expect(tolkaVeckomeny({ maltider: {} }, TOMT_PLANLAGE, RECEPT, []).fel).toHaveLength(1)
    const { plan } = importera({ tillagningar: [{ ref: 'a', recept: 'Testgratäng', datum: '2027-01-10', portioner: 0 }, { ref: 'a' }] })
    expect(plan.tillagningar.map((t) => t.fel)).toEqual(['Portioner ska vara ett heltal 1–50.', '”a” finns två gånger.'])
  })
})
