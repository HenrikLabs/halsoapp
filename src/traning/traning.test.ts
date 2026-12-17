import { describe, expect, it } from 'vitest'
import { fiktivDagslogg, FIKTIVT_PROGRAM } from '../test/fiktivdata'
import type { Pass, Passmall, Traningsprogram, Vana, Vanregistrering } from '../db/typer'
import { forslagITur } from './forslag'
import { dagtext, formateraDistans, laggUtPass, misstanktGenomfort, nyttPass, omarkeradePass, passbladVal, passdetaljer, simDistansKm, tolkaPass, type Passfalt } from './pass'
import { nastaSteg, progressionsforslag, tillampaProgression } from './progression'
import { aktivitetsvecka, senasteVeckor, testgrupper } from './statistik'
import { sattStegmal, stegforslag, stegmalVid } from './stegmal'
import { aktivaVanor, alkoholfriaAndringar, foreslaKoppling, harAlkohol, kanLaggaTillVana, vantext, vanvecka } from './vanor'

const NU = '2027-01-10T19:30:00+01:00'
const MANDAG = '2027-01-11'
let n = 0
const id = () => `id-${++n}`

const falt = (f: Partial<Passfalt>): Passfalt => ({ typ: 'promenad', minuter: '', distansKm: '', langder: '', bassangM: '25', anstrangning: null, ...f })

const MALL_PROMENAD: Passmall = { id: 'mall-p', namn: 'Testpromenad', typ: 'promenad', veckodagar: [1, 3, 5], varaktighetMin: 30, ovningar: [] }
const MALL_KROPP: Passmall = {
  id: 'mall-k',
  namn: 'Testcirkel',
  typ: 'kroppsvikt',
  veckodagar: [2],
  varaktighetMin: 20,
  ovningar: [
    { namn: 'Testknäböj', set: 2, reps: 10, sekunder: null, belastningKg: null },
    { namn: 'Testplanka', set: 2, reps: null, sekunder: 20, belastningKg: null },
  ],
}
const TRANINGSPROGRAM: Traningsprogram = {
  id: 'tp',
  namn: 'Fiktivt träningsprogram',
  startdatum: '2027-01-12',
  slutdatum: '2027-01-15',
  pass: [MALL_PROMENAD, MALL_KROPP],
  arkiverad: false,
  skapad: NU,
  andrad: NU,
}

describe('pass', () => {
  it('räknar simdistans från längder och bassäng', () => {
    expect(simDistansKm({ langder: 40, bassangM: 25 })).toBe(1)
    expect(simDistansKm({ langder: 7, bassangM: 33 })).toBe(0.231)
  })

  it('tolkar ett simpass: distansen räknas fram och sparas i km', () => {
    const t = tolkaPass(falt({ typ: 'simning', minuter: '35', langder: '40', bassangM: '25', anstrangning: 3 }))
    expect(t).toEqual({ ok: true, varden: { typ: 'simning', varaktighetMin: 35, distansKm: 1, simning: { langder: 40, bassangM: 25 }, anstrangning: 3 } })
  })

  it('tomma fält blir okända, aldrig 0', () => {
    const t = tolkaPass(falt({ typ: 'simning', bassangM: '' }))
    expect(t).toEqual({ ok: true, varden: { typ: 'simning', varaktighetMin: null, distansKm: null, simning: null, anstrangning: null } })
    expect(tolkaPass(falt({ typ: 'kroppsvikt', distansKm: '3' }))).toMatchObject({ ok: true, varden: { distansKm: null } })
  })

  it('accepterar decimalkomma och avvisar orimliga värden', () => {
    expect(tolkaPass(falt({ minuter: '30', distansKm: '2,5' }))).toMatchObject({ ok: true, varden: { distansKm: 2.5 } })
    expect(tolkaPass(falt({ minuter: '0' }))).toMatchObject({ ok: false, fel: { minuter: expect.any(String) } })
    expect(tolkaPass(falt({ minuter: '30,5' }))).toMatchObject({ ok: false })
    expect(tolkaPass(falt({ distansKm: 'två' }))).toMatchObject({ ok: false, fel: { distansKm: expect.any(String) } })
    expect(tolkaPass(falt({ typ: 'simning', langder: '20', bassangM: '' }))).toMatchObject({ ok: false, fel: { bassangM: expect.any(String) } })
    expect(tolkaPass(falt({ typ: 'simning', langder: '20', bassangM: '5' }))).toMatchObject({ ok: false })
  })

  it('lägger ut programmets pass på rätt veckodagar inom programmets datum och från i dag', () => {
    const pass = laggUtPass(TRANINGSPROGRAM, MANDAG, MANDAG, id, NU)
    // Programmet börjar tisdag 12 och slutar fredag 15: tis (kropp), ons (promenad), fre (promenad).
    expect(pass.map((p) => [p.datum, p.passmallId])).toEqual([
      ['2027-01-12', 'mall-k'],
      ['2027-01-13', 'mall-p'],
      ['2027-01-15', 'mall-p'],
    ])
    expect(pass[0]).toMatchObject({ status: 'planerad', kalla: 'program', namn: 'Testcirkel', varaktighetMin: 20 })
    expect(pass[0]?.ovningar).not.toBe(MALL_KROPP.ovningar)
    expect(laggUtPass(TRANINGSPROGRAM, MANDAG, '2027-01-14', id, NU).map((p) => p.datum)).toEqual(['2027-01-15'])
    expect(laggUtPass({ ...TRANINGSPROGRAM, arkiverad: true }, MANDAG, MANDAG, id, NU)).toEqual([])
  })

  it('hittar gårdagens omarkerade pass', () => {
    const a = nyttPass('a', MANDAG, { typ: 'promenad', status: 'planerad' }, NU, 'program')
    const b = nyttPass('b', MANDAG, { typ: 'simning' }, NU)
    expect(omarkeradePass([a, b], MANDAG)).toEqual([a])
  })

  it('beskriver ett pass kort', () => {
    expect(passdetaljer({ varaktighetMin: 30, distansKm: 2.5, simning: null })).toEqual(['30 min', '2,5 km'])
    expect(passdetaljer({ varaktighetMin: null, distansKm: 1, simning: { langder: 40, bassangM: 25 } })).toEqual(['40 × 25 m', '1 000 m'])
    expect(formateraDistans(3.456, false)).toBe('3,46 km')
  })
})

describe('stegmål', () => {
  const program = sattStegmal({ ...FIKTIVT_PROGRAM, startdatum: '2026-12-01', mal: [] }, 7000, '2026-12-01', id, NU)
  const idag = '2027-01-15'
  /** 14 dagar till och med i går med givna steg. */
  const loggar = (steg: (number | null)[]) => steg.map((s, i) => fiktivDagslogg(`2027-01-${String(i + 1).padStart(2, '0')}`, null, s))

  it('sparar stegmålet och låter gamla mål gälla sina dagar', () => {
    expect(stegmalVid(program, '2027-01-01')).toBe(7000)
    const hojt = sattStegmal(program, 7500, '2027-01-10', id, NU)
    expect(stegmalVid(hojt, '2027-01-09')).toBe(7000)
    expect(stegmalVid(hojt, '2027-01-10')).toBe(7500)
    // Samma dag igen ersätter.
    expect(sattStegmal(hojt, 8000, '2027-01-10', id, NU).mal.filter((m) => m.typ === 'steg')).toHaveLength(2)
    expect(stegmalVid(null, idag)).toBeNull()
  })

  it('föreslår +500 när målet nåtts 10 av 14 dagar', () => {
    const steg = [8000, 8000, 8000, 8000, 8000, 8000, 8000, 8000, 8000, 8000, 5000, 5000, 5000, 5000]
    expect(stegforslag(program, loggar(steg), idag, null)).toEqual({ nuvarande: 7000, nytt: 7500, nadda: 10, kanda: 14 })
  })

  it('dagar utan steg räknas inte som nådda', () => {
    const steg = [8000, 8000, 8000, 8000, 8000, 8000, 8000, 8000, 8000, null, null, null, null, null]
    expect(stegforslag(program, loggar(steg), idag, null)).toBeNull()
  })

  it('inget förslag strax efter en ändring, efter Inte nu, över taket eller utan mål', () => {
    const steg = Array<number>(14).fill(16000)
    expect(stegforslag(sattStegmal(program, 7500, '2027-01-05', id, NU), loggar(steg), idag, null)).toBeNull()
    expect(stegforslag(program, loggar(steg), idag, '2027-01-05')).toBeNull()
    expect(stegforslag(program, loggar(steg), idag, '2026-12-31')).not.toBeNull()
    expect(stegforslag(sattStegmal(program, 15000, '2026-12-20', id, NU), loggar(steg), idag, null)).toBeNull()
    expect(stegforslag({ ...program, mal: [] }, loggar(steg), idag, null)).toBeNull()
    expect(stegforslag(sattStegmal(program, 14800, '2026-12-20', id, NU), loggar(steg), idag, null)?.nytt).toBe(15000)
  })
})

describe('progression', () => {
  const genomfort = (datum: string, anstrangning: 1 | 2 | 3 | 4 | 5 | null, mall = MALL_KROPP): Pass =>
    nyttPass(datum, datum, { typ: mall.typ, passmallId: mall.id, anstrangning }, NU, 'program')

  it('ökar reps eller sekunder för övningar, och tid för promenader', () => {
    expect(nastaSteg(MALL_KROPP)?.andringar).toEqual(['Testknäböj: 10 → 11 reps', 'Testplanka: 20 → 25 sekunder'])
    expect(nastaSteg(MALL_PROMENAD)?.efter.varaktighetMin).toBe(35)
    expect(nastaSteg({ ...MALL_PROMENAD, varaktighetMin: 90 })).toBeNull()
    expect(nastaSteg({ ...MALL_PROMENAD, varaktighetMin: null })).toBeNull()
  })

  it('föreslår bara efter tre lätta eller måttliga pass i rad efter senaste beslutet', () => {
    const pass = [genomfort('2027-01-05', 3), genomfort('2027-01-07', 2), genomfort('2027-01-09', 3)]
    expect(progressionsforslag(MALL_KROPP, pass, null)?.efter.ovningar[0]?.reps).toBe(11)
    expect(progressionsforslag(MALL_KROPP, [...pass, genomfort('2027-01-11', 4)], null)).toBeNull()
    expect(progressionsforslag(MALL_KROPP, [...pass.slice(0, 2), genomfort('2027-01-09', null)], null)).toBeNull()
    expect(progressionsforslag(MALL_KROPP, pass, '2027-01-05')).toBeNull()
    expect(progressionsforslag(MALL_KROPP, pass.slice(0, 2), null)).toBeNull()
  })

  it('godkänd progression ändrar bara den mallen', () => {
    const f = progressionsforslag(MALL_KROPP, [genomfort('2027-01-05', 1), genomfort('2027-01-07', 1), genomfort('2027-01-09', 1)], null)
    if (!f) throw new Error('förslag saknas')
    const efter = tillampaProgression(TRANINGSPROGRAM, f.efter, NU)
    expect(efter.pass[0]).toEqual(MALL_PROMENAD)
    expect(efter.pass[1]?.ovningar[1]?.sekunder).toBe(25)
    expect(TRANINGSPROGRAM.pass[1]?.ovningar[1]?.sekunder).toBe(20)
  })
})

describe('förslag i Aktivitet', () => {
  const steg = { nuvarande: 8000, nytt: 8500, nadda: 11, kanda: 14 }
  it('visar stegförslaget först och räknar resten som väntande', () => {
    expect(forslagITur(steg, ['a', 'b'])).toEqual({ visas: { typ: 'steg', forslag: steg }, vantar: 2 })
  })
  it('visar första programförslaget när stegförslaget saknas', () => {
    expect(forslagITur(null, ['a', 'b'])).toEqual({ visas: { typ: 'progression', forslag: 'a' }, vantar: 1 })
  })
  it('visar inget när det inte finns några förslag', () => {
    expect(forslagITur(null, [])).toEqual({ visas: null, vantar: 0 })
  })
})

describe('aktivitet per vecka', () => {
  it('räknar steg bara på kända dagar och summerar pass per typ', () => {
    const loggar = [fiktivDagslogg('2027-01-11', null, 6000), fiktivDagslogg('2027-01-12', null, null), fiktivDagslogg('2027-01-13', null, 9000)]
    const pass = [
      nyttPass('a', '2027-01-11', { typ: 'simning', varaktighetMin: 30, distansKm: 1, simning: { langder: 40, bassangM: 25 } }, NU),
      nyttPass('b', '2027-01-12', { typ: 'simning', varaktighetMin: null, distansKm: 0.5 }, NU),
      nyttPass('c', '2027-01-13', { typ: 'promenad', varaktighetMin: 40 }, NU),
      nyttPass('d', '2027-01-14', { typ: 'promenad', status: 'planerad' }, NU),
      nyttPass('e', '2027-01-18', { typ: 'promenad', varaktighetMin: 40 }, NU),
    ]
    const v = aktivitetsvecka(loggar, pass, MANDAG, '2027-01-13', () => 7000)
    expect(v.steg).toEqual({ medel: 7500, antal: 2, dagar: 3 })
    expect(v.stegmal).toEqual({ nadda: 1, kanda: 2 })
    expect(v.genomforda).toBe(3)
    expect(v.planerade).toBe(1)
    expect(v.minuter).toBe(70)
    expect(v.perTyp.simning).toEqual({ antal: 2, minuter: 30, minuterOkant: 1, km: 1.5 })
    expect(aktivitetsvecka([], [], MANDAG, '2027-01-10').steg).toEqual({ medel: null, antal: 0, dagar: 0 })
  })

  it('listar veckor bakåt från i dag', () => {
    expect(senasteVeckor('2027-01-13', 3)).toEqual(['2027-01-11', '2027-01-04', '2026-12-28'])
  })

  it('grupperar tester per slag, äldst först i varje serie', () => {
    const t = (id: string, datum: string, typ: 'planka' | 'annat', namn: string, varde: number) => ({ id, datum, typ, namn, varde, enhet: 's', skapad: NU, andrad: NU })
    const grupper = testgrupper([t('1', '2027-01-20', 'planka', 'Planka', 40), t('2', '2027-01-05', 'planka', 'Planka', 30), t('3', '2027-01-10', 'annat', 'Eget test', 5)])
    expect(grupper.map((g) => g.namn)).toEqual(['Planka', 'Eget test'])
    expect(grupper[0]?.serie.map((s) => s.varde)).toEqual([30, 40])
  })
})

describe('vanor', () => {
  const vana = (id: string, ordning: number, ext: Partial<Vana> = {}): Vana => ({
    id, namn: `Testvana ${id}`, fraga: 'Testfråga?', aktivFran: '2027-01-01', aktivTill: null, ordning, arkiverad: false, koppling: null, skapad: NU, andrad: NU, ...ext,
  })
  const reg = (datum: string, vanaId: string, uppfylld: boolean): Vanregistrering => ({ datum, vanaId, uppfylld, skapad: NU, andrad: NU })

  it('högst fem aktiva vanor, i användarens ordning', () => {
    const vanor = [vana('b', 2), vana('a', 1), vana('c', 3, { aktivTill: '2027-01-05', arkiverad: true }), vana('d', 4), vana('e', 5), vana('f', 6)]
    expect(aktivaVanor(vanor, MANDAG).map((v) => v.id)).toEqual(['a', 'b', 'd', 'e', 'f'])
    expect(kanLaggaTillVana(vanor, MANDAG)).toBe(false)
    expect(kanLaggaTillVana(vanor.slice(0, 5), MANDAG)).toBe(true)
  })

  it('visar ”X av 7” med okända dagar som okända och framtida dagar utanför', () => {
    const v = vana('a', 1)
    const regs = [reg('2027-01-11', 'a', true), reg('2027-01-12', 'a', false), reg('2027-01-13', 'a', true), reg('2027-01-13', 'b', false)]
    const vecka = vanvecka(v, regs, MANDAG, '2027-01-14')
    expect(vecka.punkter).toEqual(['ja', 'nej', 'ja', 'okant', 'utanfor', 'utanfor', 'utanfor'])
    expect(vecka).toMatchObject({ ja: 2, dagar: 4, registrerade: 3 })
    expect(vantext(vecka)).toBe('2 av 3 registrerade dagar')
    expect(vantext({ ja: 5, dagar: 7, registrerade: 7 })).toBe('5 av 7 dagar')
    expect(vantext({ ja: 0, dagar: 3, registrerade: 0 })).toBe('Inte registrerat')
  })

  it('en avslutad vana visar sin historik men inga dagar efter slutet', () => {
    const v = vana('a', 1, { aktivTill: '2027-01-12', arkiverad: true })
    expect(vanvecka(v, [reg('2027-01-11', 'a', true)], MANDAG, '2027-01-17').punkter).toEqual(['ja', 'okant', 'utanfor', 'utanfor', 'utanfor', 'utanfor', 'utanfor'])
  })
})

describe('alkoholfri dag', () => {
  const NU2 = '2027-01-12T08:00:00+01:00'
  const vana = (id: string, koppling: Vana['koppling']): Vana => ({
    id, namn: 'Testvana', fraga: 'Testfråga?', aktivFran: '2027-01-01', aktivTill: null, ordning: 0, arkiverad: false, koppling, skapad: NU2, andrad: NU2,
  })
  const ol = { datum: '2027-01-11', sort: 'alkohol' as const, antal: 1 }

  it('föreslår kopplingen när namnet nämner alkohol', () => {
    expect(foreslaKoppling('Alkoholfri dag')).toBe('alkoholfri')
    expect(foreslaKoppling('Ingen ALKOHOL')).toBe('alkoholfri')
    expect(foreslaKoppling('Promenad', 'Gick du?')).toBeNull()
  })

  it('registrerad alkohol ger Nej, bara för kopplade vanor', () => {
    expect(harAlkohol([ol], '2027-01-11')).toBe(true)
    expect(harAlkohol([{ ...ol, sort: 'snacks' }], '2027-01-11')).toBe(false)
    const a = alkoholfriaAndringar([vana('v1', 'alkoholfri'), vana('v2', null)], [], [ol], '2027-01-11', NU2)
    expect(a).toEqual([{ tabell: 'vanregistrering', nyckel: ['2027-01-11', 'v1'], fore: undefined, efter: expect.objectContaining({ uppfylld: false }) }])
  })

  it('ett Ja blir Nej, och ett Nej tas bort när all alkohol tas bort', () => {
    const ja: Vanregistrering = { datum: '2027-01-11', vanaId: 'v1', uppfylld: true, skapad: NU2, andrad: NU2 }
    expect(alkoholfriaAndringar([vana('v1', 'alkoholfri')], [ja], [ol], '2027-01-11', NU2)[0]?.efter).toMatchObject({ uppfylld: false })
    const nej = { ...ja, uppfylld: false }
    expect(alkoholfriaAndringar([vana('v1', 'alkoholfri')], [nej], [ol], '2027-01-11', NU2)).toEqual([])
    // Ett eget Nej en dag utan alkohol rörs inte när något annat ändras.
    expect(alkoholfriaAndringar([vana('v1', 'alkoholfri')], [nej], [], '2027-01-11', NU2)).toEqual([])
    expect(alkoholfriaAndringar([vana('v1', 'alkoholfri')], [nej], [], '2027-01-11', NU2, true)).toEqual([
      { tabell: 'vanregistrering', nyckel: ['2027-01-11', 'v1'], fore: nej, efter: undefined },
    ])
    // Utan alkohol frågas vanan som vanligt – ett Ja lämnas orört.
    expect(alkoholfriaAndringar([vana('v1', 'alkoholfri')], [ja], [], '2027-01-11', NU2)).toEqual([])
  })
})

/* D1: passbladet håller isär planera, flytta och registrera. Testdagen är torsdag 17 december 2026. */
describe('D1: passbladet', () => {
  const IDAG = '2026-12-17'

  it('D1: ett nytt pass på en kommande dag planeras, med datumet i rubriken och utan I dag/I går', () => {
    expect(passbladVal({ sort: 'nytt', oppnat: '2026-12-21' }, 'promenad', '2026-12-21', IDAG)).toEqual({
      rubrik: 'Planera promenad · mån 21 dec',
      dagval: false,
      knapp: 'Planera',
      status: 'planerad',
    })
    expect(passbladVal({ sort: 'nytt', oppnat: '2026-12-21' }, null, '2026-12-21', IDAG).rubrik).toBe('Planera pass · mån 21 dec')
  })

  it('D1: från i dag visas I dag/I går och rubriken följer valet', () => {
    const fran = { sort: 'nytt', oppnat: IDAG } as const
    expect(passbladVal(fran, 'promenad', IDAG, IDAG)).toEqual({ rubrik: 'Promenad · i dag', dagval: true, knapp: 'Spara', status: 'genomford' })
    expect(passbladVal(fran, 'promenad', '2026-12-16', IDAG).rubrik).toBe('Promenad · i går')
  })

  it('D1: en tidigare dag från Vecka registreras med datumet i rubriken, utan I dag/I går', () => {
    expect(passbladVal({ sort: 'nytt', oppnat: '2026-12-14' }, 'styrka', '2026-12-14', IDAG)).toEqual({
      rubrik: 'Styrka · mån 14 dec',
      dagval: false,
      knapp: 'Spara',
      status: 'genomford',
    })
  })

  it('D1: ett planerat pass kan bli Klar först på sin dag; innan dess sparas det som planerat', () => {
    const plan = { sort: 'befintligt', status: 'planerad', namn: 'Testpromenad' } as const
    expect(passbladVal(plan, 'promenad', IDAG, IDAG)).toMatchObject({ rubrik: 'Testpromenad', knapp: 'Klar', status: 'genomford' })
    expect(passbladVal(plan, 'promenad', '2026-12-23', IDAG)).toMatchObject({ knapp: 'Spara plan', status: 'planerad' })
  })

  it('D1: ett genomfört pass efter i dag (äldre data) sparas som planerat', () => {
    const klart = { sort: 'befintligt', status: 'genomford', namn: 'Testpromenad' } as const
    expect(passbladVal(klart, 'promenad', '2026-12-23', IDAG)).toMatchObject({ knapp: 'Spara som planerat', status: 'planerad' })
    expect(passbladVal(klart, 'promenad', '2026-12-10', IDAG)).toMatchObject({ knapp: 'Spara', status: 'genomford' })
  })

  it('D1: dagtext', () => {
    expect([dagtext(IDAG, IDAG), dagtext('2026-12-16', IDAG), dagtext('2027-01-04', IDAG)]).toEqual(['i dag', 'i går', 'mån 4 jan'])
  })

  it('D1: ett genomfört pass som sparades före sin dag flaggas för granskning', () => {
    const pass = (datum: string, andrad: string, status: Pass['status'] = 'genomford') => ({ datum, andrad, status })
    expect(misstanktGenomfort(pass('2026-12-21', '2026-12-17T09:00:00+01:00'))).toBe(true)
    expect(misstanktGenomfort(pass('2026-12-17', '2026-12-17T23:30:00+01:00'))).toBe(false)
    expect(misstanktGenomfort(pass('2026-12-16', '2026-12-17T07:00:00+01:00'))).toBe(false)
    expect(misstanktGenomfort(pass('2026-12-21', '2026-12-17T09:00:00+01:00', 'planerad'))).toBe(false)
    expect(misstanktGenomfort(pass('2026-12-21', 'okänd tid'))).toBe(false)
  })
})
