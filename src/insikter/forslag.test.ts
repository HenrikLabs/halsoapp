/** Förslag och gränser (INSIKTER 5 och 7). All data är påhittad. */
import { describe, expect, it } from 'vitest'
import { naringsmal, sattNaringsmal } from '../db/program'
import type { Forslag, Program } from '../db/typer'
import { laggTillDagar } from '../lib/datum'
import { omvand } from '../plan/andringar'
import { byggUnderlag, jamn, slump, type Scenario } from '../test/insiktsdata'
import {
  aktivtForslag,
  behoverUtvardering,
  farSkapaNytt,
  foreslaa,
  godkann,
  nyPost,
  okning,
  paminnPost,
  sankning,
  sondagsbeslut,
  utvardera,
} from './forslag'
import { beraknaInsikter } from './insikter'

const START = '2027-01-04'
const IDAG = laggTillDagar(START, 69)
const NU = '2027-03-14T19:00:00+01:00'

/** Långsam nedgång: verklig förbränning 2 200, intag 2 100 ≈ −0,09 kg/vecka. */
const langsam: Scenario = {
  start: START,
  dagar: 70,
  vikt: jamn(100, -0.09),
  brus: 0.3,
  intag: () => 2100,
  steg: () => 7000,
  foljsamhet: () => 'ja',
  kcalMal: { min: 2000, max: 2200 },
  proteinMal: { min: 140, max: null },
  malvikt: 85,
}

const insikter = (s: Scenario, idag = IDAG) => beraknaInsikter(byggUnderlag(s), idag)

let nr = 0
const id = () => `id-${++nr}`

describe('förslagens ordning', () => {
  it('intag: långsam takt med god data ger en sänkning med 150 kcal, proteinet orört', () => {
    const f = foreslaa(insikter(langsam), 1500)
    expect(f?.sort).toBe('intag')
    expect(f?.andring?.steg).toEqual([{ fran: IDAG, kcal: { min: 1850, max: 2050 } }])
    expect(f?.text).toMatch(/^Trenden har legat på −0,\d kg\/vecka i 3 veckor med god följsamhet\. Ett alternativ är att sänka energimålet med 150 kcal\. Proteinmålet ändras inte/)
    expect(f?.underlag.join(' ')).toMatch(/Proteinmålet ändras inte: minst 140 g protein\/dag/)
  })

  it('datakvalitet först: för få vägningar', () => {
    const f = foreslaa(insikter({ ...langsam, vikt: (d) => (d % 3 === 0 ? jamn(100, -0.09)(d) : null) }), 1500)
    expect(f?.sort).toBe('datakvalitet')
    expect(f?.text).toBe('Analysen blir säkrare med vikt fler dagar i veckan.')
  })

  it('datakvalitet: dagar som saknar näring', () => {
    const f = foreslaa(insikter({ ...langsam, intag: (d) => (d >= 62 ? null : 2100) }), 1500)
    expect(f?.rubrik).toBe('7 dagar saknar näring')
  })

  it('följsamhet: sjunker från 100 % till 50 %', () => {
    const f = foreslaa(insikter({ ...langsam, foljsamhet: (d) => (d >= 56 && d % 2 === 0 ? 'nej' : 'ja') }), 1500)
    expect(f?.sort).toBe('foljsamhet')
    expect(f?.text).toMatch(/^Följsamheten har sjunkit från 100 % till \d+ %\. Det enklaste är ofta att planera fler tillagningar för nästa vecka\.$/)
  })

  it('aktivitet: stegsnittet minskar med en tredjedel', () => {
    const f = foreslaa(insikter({ ...langsam, steg: (d) => (d >= 55 ? 6000 : 9000) }), 1500)
    expect(f?.sort).toBe('aktivitet')
    expect(f?.text).toMatch(/^Stegsnittet har minskat från 9\u00a0000 till 6\u00a0000\. Att komma tillbaka motsvarar ungefär 1\d0 kcal per dag\.$/)
  })

  it('inget förslag när takten redan är tydlig', () => {
    expect(foreslaa(insikter({ ...langsam, vikt: jamn(100, -0.5), intag: () => 2100 }), 1500)).toBeNull()
  })

  it('starta stabilisering när målvikten är nådd, med upptrappning mot förbränningen', () => {
    const f = foreslaa(insikter({ ...langsam, malvikt: 96, vikt: jamn(100, -0.5) }), 1500)
    expect(f?.sort).toBe('starta_stabilisering')
    const steg = f?.andring?.steg ?? []
    expect(steg.length).toBeGreaterThanOrEqual(2)
    expect(steg[0]?.fran).toBe(IDAG)
    expect(steg[1]?.fran).toBe(laggTillDagar(IDAG, 7))
  })
})

describe('stabilisering', () => {
  const stab = (vikt: number, extra: Partial<Scenario> = {}) =>
    insikter({ ...langsam, vikt: () => vikt, intag: () => 2200, program: { typ: 'stabilisering' }, malvikt: 85, kcalMal: { min: 2100, max: 2300 }, ...extra })

  it('under bandet: höj med 150 kcal, högst förbränningen + 200', () => {
    const i = stab(83)
    const f = foreslaa(i, 1500)
    expect(f?.sort).toBe('oka_intag')
    const ny = f?.andring?.steg[0]?.kcal
    expect(ny?.min).toBe(2250)
    expect(((ny?.min ?? 0) + (ny?.max ?? 0)) / 2).toBeLessThanOrEqual((i.forbranning?.kcal ?? 0) + 200)
  })

  it('inom bandet och stilla: inget förslag', () => {
    expect(foreslaa(stab(85.3), 1500)).toBeNull()
  })

  it('de första 14 dagarna: inget förslag trots att vikten stiger av vätska', () => {
    const i = stab(87.5, { program: { typ: 'stabilisering', startdatum: laggTillDagar(IDAG, -10) } })
    expect(i.stabilisering?.iUppstart).toBe(true)
    expect(foreslaa(i, 1500)).toBeNull()
  })
})

describe('gränser: golv, maxtakt och protein', () => {
  it('sänkning stannar vid golvet och blir inget under 50 kcal', () => {
    expect(sankning({ min: 1600, max: 1800 }, 1500)).toEqual({ min: 1500, max: 1700 })
    expect(sankning({ min: 1530, max: 1700 }, 1500)).toBeNull()
    expect(sankning({ min: null, max: 1700 }, 1500)).toEqual({ min: null, max: 1550 })
    expect(okning({ min: 2000, max: 2200 }, 150, 2140)).toBeNull()
    expect(okning({ min: 2000, max: 2200 }, 150, 2180)).toEqual({ min: 2080, max: 2280 })
    expect(okning({ min: 2000, max: 2200 }, 150, 2200)).toEqual({ min: 2100, max: 2300 })
  })

  it('inget förslag går under golvet, ökar takten över maxtakten eller ändrar proteinet – många kombinationer', () => {
    const r = slump(7)
    let antal = 0
    for (let k = 0; k < 40; k++) {
      const kgPerVecka = -1.5 + r() * 1.6
      const min = 1300 + Math.round(r() * 12) * 50
      const golv = 1200 + Math.round(r() * 10) * 50
      const s: Scenario = { ...langsam, fro: k + 1, vikt: jamn(100, kgPerVecka), kcalMal: { min, max: min + 200 } }
      const i = insikter(s)
      const f = foreslaa(i, golv)
      if (!f?.andring) continue
      antal++
      for (const steg of f.andring.steg) {
        const lagsta = steg.kcal.min ?? steg.kcal.max ?? 0
        if (f.sort === 'intag') expect(lagsta).toBeGreaterThanOrEqual(golv)
      }
      if (f.sort === 'intag' && i.takt.ok) expect(i.takt.procentPerVecka).toBeGreaterThan(-1)
      const program = i.program as Program
      const g = godkann(nyPost(f, id(), IDAG, NU), [program], IDAG, NU, id, golv)
      const efter = g.andringar.filter((a) => a.tabell === 'program').map((a) => a.efter as Program)
      for (const p of efter) {
        const fore = naringsmal(program, IDAG).protein
        expect(naringsmal(p, IDAG).protein).toEqual(fore)
      }
    }
    expect(antal).toBeGreaterThan(3)
  })
})

describe('regler för nya förslag', () => {
  const i = insikter(langsam)
  const program = i.program as Program
  const post = (datum: string, status: Forslag['status'], extra: Partial<Forslag> = {}): Forslag => ({
    ...nyPost({ sort: 'datakvalitet', rubrik: '', text: '', underlag: [], andring: null, taktFore: null }, id(), datum, NU),
    status,
    ...extra,
  })

  it('högst ett aktivt förslag åt gången', () => {
    expect(farSkapaNytt([post('2027-02-01', 'aktivt')], program, IDAG, START)).toEqual({ ok: false, skal: 'Ett förslag väntar redan på svar.' })
    expect(farSkapaNytt([post('2027-02-01', 'paminn', { paminnFran: '2027-03-20' })], program, IDAG, START).ok).toBe(false)
  })

  it('högst ett nytt förslag var 14:e dag', () => {
    expect(farSkapaNytt([post(laggTillDagar(IDAG, -13), 'avbojt')], program, IDAG, START).ok).toBe(false)
    expect(farSkapaNytt([post(laggTillDagar(IDAG, -14), 'avbojt')], program, IDAG, START).ok).toBe(true)
  })

  it('minst 21 dagars data sedan senaste ändringen', () => {
    const andrad: Program = { ...program, mal: [...program.mal, { id: 'x', typ: 'kcal', varde: null, min: 1900, max: 2100, fran: laggTillDagar(IDAG, -20), enhet: null, text: '' }] }
    expect(farSkapaNytt([], andrad, IDAG, START).ok).toBe(false)
    expect(farSkapaNytt([], program, laggTillDagar(START, 19), START).ok).toBe(false)
    expect(farSkapaNytt([], program, IDAG, START).ok).toBe(true)
  })

  it('påminn nästa vecka: förslaget visas igen efter 7 dagar', () => {
    const p = paminnPost(post(IDAG, 'aktivt'), IDAG, NU)
    expect(aktivtForslag([p], laggTillDagar(IDAG, 6))).toBeNull()
    expect(aktivtForslag([p], laggTillDagar(IDAG, 7))?.id).toBe(p.id)
  })
})

describe('godkänna och utvärdera', () => {
  it('intag: nytt energimål från i dag, en händelse, och allt kan ångras', () => {
    const i = insikter(langsam)
    const program = i.program as Program
    const utkast = foreslaa(i, 1500)
    if (!utkast) throw new Error('inget förslag')
    const f = nyPost(utkast, id(), IDAG, NU)
    const g = godkann(f, [program], IDAG, NU, id, 1500)
    const nytt = g.andringar.find((a) => a.tabell === 'program')?.efter as Program
    expect(naringsmal(nytt, IDAG).kcal).toEqual({ min: 1850, max: 2050 })
    expect(naringsmal(nytt, laggTillDagar(IDAG, -1)).kcal).toEqual({ min: 2000, max: 2200 })
    expect(g.andringar.find((a) => a.tabell === 'handelse')?.efter).toMatchObject({ typ: 'mal', datum: IDAG })
    expect((g.andringar.find((a) => a.tabell === 'forslag')?.efter as Forslag).status).toBe('godkant')
    expect(omvand(g.andringar).find((a) => a.tabell === 'program')?.efter).toBe(program)
  })

  it('starta stabilisering: gamla programmet slutar i går, det nya har energin i steg', () => {
    const i = insikter({ ...langsam, malvikt: 96, vikt: jamn(100, -0.5) })
    const program = i.program as Program
    const utkast = foreslaa(i, 1500)
    if (!utkast) throw new Error('inget förslag')
    const g = godkann(nyPost(utkast, id(), IDAG, NU), [program], IDAG, NU, id, 1500)
    const [gammalt, nytt] = g.andringar.filter((a) => a.tabell === 'program').map((a) => a.efter as Program)
    expect(gammalt?.slutdatum).toBe(laggTillDagar(IDAG, -1))
    expect(nytt?.typ).toBe('stabilisering')
    expect(nytt?.startdatum).toBe(IDAG)
    expect(nytt?.mal.find((m) => m.typ === 'vikt')?.varde).toBe(96)
    expect(naringsmal(nytt ?? null, IDAG).protein).toEqual({ min: 140, max: null })
    const steg = utkast.andring?.steg ?? []
    for (const s of steg) expect(naringsmal(nytt ?? null, s.fran).kcal).toEqual(s.kcal)
  })

  describe('räknas om mot nuvarande mål och golv när det godkänns (B3)', () => {
    const i = insikter(langsam)
    const program = i.program as Program
    const utkast = foreslaa(i, 1500)
    if (!utkast) throw new Error('inget förslag')
    const f = nyPost(utkast, 'forslag-b3', IDAG, NU)
    const senare = laggTillDagar(IDAG, 7)
    const programEfter = (g: ReturnType<typeof godkann>) => g.andringar.find((a) => a.tabell === 'program')?.efter as Program | undefined

    it('oförändrat mål och golv: som förslaget, utan omräkning', () => {
      const g = godkann(f, [program], senare, NU, id, 1500)
      expect(naringsmal(programEfter(g) ?? null, senare).kcal).toEqual({ min: 1850, max: 2050 })
      expect(g.text.replace(/\s/g, ' ')).toBe('Energimålet är nu 1 850–2 050 kcal/dag.')
    })

    it('höjt golv: sänkningen stannar vid golvet', () => {
      const g = godkann(f, [program], senare, NU, id, 1900)
      expect(naringsmal(programEfter(g) ?? null, senare).kcal).toEqual({ min: 1900, max: 2100 })
      expect(g.text).toMatch(/^Förslaget räknades om mot ditt nuvarande mål\. /)
      const sparat = g.andringar.find((a) => a.tabell === 'forslag')?.efter as Forslag
      expect(sparat.status).toBe('godkant')
      expect(sparat.andring?.steg[0]?.kcal).toEqual({ min: 1900, max: 2100 })
    })

    it('golvet så högt att ändringen blir under 50 kcal: inget ändras och förslaget blir inaktuellt', () => {
      const g = godkann(f, [program], senare, NU, id, 1960)
      expect(programEfter(g)).toBeUndefined()
      expect((g.andringar[0]?.efter as Forslag).status).toBe('inaktuellt')
      expect(g.text).toBe('Förslaget stämmer inte längre med ditt nuvarande mål. Inget ändrades.')
    })

    it('målet ändrat för hand efter förslaget: samma sänkning från det nya målet', () => {
      const andrat = sattNaringsmal(program, 'kcal', { min: 1800, max: 2000 }, laggTillDagar(IDAG, 2), id, NU)
      const g = godkann(f, [andrat], senare, NU, id, 1500)
      expect(naringsmal(programEfter(g) ?? null, senare).kcal).toEqual({ min: 1650, max: 1850 })
      expect(g.text.replace(/\s/g, ' ')).toBe('Förslaget räknades om mot ditt nuvarande mål. Energimålet är nu 1 650–1 850 kcal/dag.')
      const sparat = g.andringar.find((a) => a.tabell === 'forslag')?.efter as Forslag
      expect(sparat.andring?.kcalFore).toEqual({ min: 1800, max: 2000 })
    })

    it('stabilisering som godkänns en vecka senare börjar i dag och utgår från dagens mål', () => {
      const si = insikter({ ...langsam, malvikt: 96, vikt: jamn(100, -0.5) })
      const sprogram = si.program as Program
      const sutkast = foreslaa(si, 1500)
      if (sutkast?.sort !== 'starta_stabilisering') throw new Error('inget stabiliseringsförslag')
      const sf = nyPost(sutkast, 'forslag-stab', IDAG, NU)
      const andrat = sattNaringsmal(sprogram, 'kcal', { min: 1900, max: 2100 }, laggTillDagar(IDAG, 1), id, NU)
      const g = godkann(sf, [andrat], senare, NU, id, 1500)
      const sparat = g.andringar.find((a) => a.tabell === 'forslag')?.efter as Forslag
      const steg = sparat.andring?.steg ?? []
      expect(steg[0]?.fran).toBe(senare)
      steg.forEach((s, n) => expect(s.fran).toBe(laggTillDagar(senare, 7 * n)))
      expect(steg.at(-1)?.kcal).toEqual(sutkast.andring?.steg.at(-1)?.kcal)
      expect(sparat.andring?.kcalFore).toEqual({ min: 1900, max: 2100 })
      expect(g.text).toBe('Förslaget räknades om mot ditt nuvarande mål. Stabiliseringen har startat.')
    })
  })

  it('utvärderas 21 dagar efter godkännandet, eller säger att underlaget är för svagt', () => {
    const i = insikter(langsam, laggTillDagar(START, 44))
    const utkast = foreslaa(i, 1500)
    if (!utkast) throw new Error('inget förslag')
    const besvarad = laggTillDagar(START, 44)
    const f: Forslag = { ...nyPost(utkast, id(), besvarad, NU), status: 'godkant', besvarad }
    expect(behoverUtvardering(f, laggTillDagar(besvarad, 20))).toBe(false)
    expect(behoverUtvardering(f, laggTillDagar(besvarad, 21))).toBe(true)
    const senare = insikter(langsam)
    expect(utvardera(f, senare.serie)?.text).toMatch(/^Efter att energimålet sänktes med 150 kcal den 17 februari 2027 ändrades takten från [−+±]\d,\d till [−+±]\d,\d kg\/vecka\.$/)
    const tunn = insikter({ ...langsam, vikt: (d) => (d > 44 && d % 4 !== 0 ? null : jamn(100, -0.09)(d)) })
    expect(utvardera(f, tunn.serie)?.underlagSvagt).toBe(true)
  })

  it('söndagsbeslutet markerar ett förslag som inte längre stämmer och skapar inget nytt samma dag', () => {
    const i = insikter(langsam)
    const gammalt: Forslag = { ...nyPost({ sort: 'aktivitet', rubrik: '', text: '', underlag: [], andring: null, taktFore: null }, id(), laggTillDagar(IDAG, -7), NU) }
    const b = sondagsbeslut(i, [gammalt], 1500)
    expect(b.inaktuella.map((f) => f.id)).toEqual([gammalt.id])
    expect(b.nytt).toBeNull()
    expect(sondagsbeslut(i, [], 1500).nytt?.sort).toBe('intag')
  })
})
