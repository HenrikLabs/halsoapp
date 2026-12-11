import { describe, expect, it } from 'vitest'
import type { FysisktTest, Vana, Vanregistrering } from '../db/typer'
import type { Planlage } from '../plan/andringar'
import { FIKTIVT_PROGRAM, fiktivDagslogg } from '../test/fiktivdata'
import { nyttPass } from '../traning/pass'
import { TRANINGSKOLUMNER, traningCsv } from './csv'
import { veckorapportMarkdown } from './markdown'
import { samlaVecka, type Rapportindata } from './veckodata'

/* Uppenbart påhittad träningsvecka: vecka 2 2027 (mån 11 – sön 17 jan), rapporten skapas på söndagen. */
const NU = '2027-01-10T19:30:00+01:00'
const spara = { skapad: NU, andrad: NU }
const MANDAG = '2027-01-11'
const SONDAG = '2027-01-17'
const tomt: Planlage = { tillagningar: [], portioner: [], maltider: [], standardmaltider: [], extra: [] }

const pass = [
  nyttPass('p1', '2027-01-11', { typ: 'simning', varaktighetMin: 35, distansKm: 1, simning: { langder: 40, bassangM: 25 }, anstrangning: 3 }, NU),
  nyttPass('p2', '2027-01-12', { typ: 'promenad', varaktighetMin: 40, distansKm: 3.5 }, NU),
  nyttPass('p3', '2027-01-13', { typ: 'promenad', varaktighetMin: null, distansKm: null }, NU),
  nyttPass('p4', '2027-01-14', { typ: 'kroppsvikt', namn: 'Testcirkel', status: 'ej_genomford', varaktighetMin: 20 }, NU, 'program'),
  nyttPass('p5', '2027-01-15', { typ: 'kroppsvikt', namn: 'Testcirkel', status: 'planerad', varaktighetMin: 20 }, NU, 'program'),
  nyttPass('p6', '2027-01-04', { typ: 'promenad', varaktighetMin: 30 }, NU),
]

const tester: FysisktTest[] = [{ ...spara, id: 't1', datum: '2027-01-16', typ: 'armhavningar', namn: 'Armhävningar', varde: 12, enhet: 'st' }]

const vana = (id: string, namn: string, ordning: number, aktivFran = '2027-01-01'): Vana => ({
  ...spara,
  id,
  namn,
  fraga: `${namn}?`,
  aktivFran,
  aktivTill: null,
  ordning,
  arkiverad: false,
  koppling: null,
})
const vanor = [vana('v2', 'Testvana två', 2, '2027-01-14'), vana('v1', 'Testvana ett', 1)]
const svar = (datum: string, vanaId: string, uppfylld: boolean): Vanregistrering => ({ ...spara, datum, vanaId, uppfylld })
const vanregistreringar = [
  ...['2027-01-11', '2027-01-12', '2027-01-13', '2027-01-14', '2027-01-15', '2027-01-16'].map((d, i) => svar(d, 'v1', i !== 2)),
  svar('2027-01-14', 'v2', true),
]

const indata: Rapportindata = {
  dagsloggar: [fiktivDagslogg('2027-01-11', null, 9000), fiktivDagslogg('2027-01-12', null, 7000), fiktivDagslogg('2027-01-13', null, null), fiktivDagslogg('2027-01-14', null, 8000)],
  program: [FIKTIVT_PROGRAM],
  lage: tomt,
  handelser: [],
  recept: [],
  pass,
  tester,
  vanor,
  vanregistreringar,
}

describe('träning i veckorapporten', () => {
  const r = samlaVecka(indata, MANDAG, SONDAG)

  it('räknar stegmålet bara på dagar med kända steg', () => {
    expect(r.traning.stegmal).toBe(8000)
    expect(r.traning.aktivitet.stegmal).toEqual({ nadda: 2, kanda: 3 })
  })

  it('tar bara med veckans pass och summerar per typ utan att räkna okänt som 0', () => {
    expect(r.traning.pass.map((p) => p.id)).toEqual(['p1', 'p2', 'p3', 'p4', 'p5'])
    expect(r.traning.aktivitet.genomforda).toBe(3)
    expect(r.traning.aktivitet.minuter).toBe(75)
    expect(r.traning.aktivitet.perTyp.promenad).toEqual({ antal: 2, minuter: 40, minuterOkant: 1, km: 3.5 })
  })

  it('vanor räknas på de dagar de var aktiva, söndagen väntar', () => {
    expect(r.traning.vanor).toEqual([
      { namn: 'Testvana ett', ja: 5, dagar: 6, registrerade: 6, punkter: ['ja', 'ja', 'nej', 'ja', 'ja', 'ja', 'utanfor'] },
      { namn: 'Testvana två', ja: 1, dagar: 3, registrerade: 1, punkter: ['utanfor', 'utanfor', 'utanfor', 'ja', 'okant', 'okant', 'utanfor'] },
    ])
  })

  it('Markdown: stegmål, pass per typ, pass dag för dag, tester och vanor', () => {
    const md = veckorapportMarkdown(r, '', '')
    expect(md).toContain('- Stegmål: minst 8 000 per dag – nått 2 av 3 dagar med kända steg')
    expect(md).toContain('- Pass: 3 genomförda, 75 min totalt (1 blev inte av, 1 inte markerat)')
    expect(md).toContain('  - Promenad: 2 pass, 40 min, 3,5 km, tid saknas för 1')
    expect(md).toContain('  - Simning: 1 pass, 35 min, 1 000 m')
    expect(md).toContain('- mån: Simning: 35 min · 40 × 25 m · 1 000 m · ansträngning 3 av 5 (måttlig) · genomfört')
    expect(md).toContain('- tor: Kroppsvikt – Testcirkel: 20 min · blev inte av')
    expect(md).toContain('- fre: Kroppsvikt – Testcirkel: 20 min · inte markerat')
    expect(md).toContain('- lör: Armhävningar 12 st')
    expect(md).toContain('- Testvana ett: 5 av 6 dagar')
    expect(md).toContain('- Testvana två: 1 av 1 registrerade dagar')
    expect(md).not.toMatch(/\u00a0/)
  })

  it('utan träningsdata: inga pass, inget som låtsas vara 0 minuter', () => {
    const tom = samlaVecka({ ...indata, program: [], pass: undefined, tester: undefined, vanor: undefined }, MANDAG, SONDAG)
    const md = veckorapportMarkdown(tom, '', '')
    expect(md).toContain('- Pass: 0 genomförda\n')
    expect(md).not.toContain('Stegmål')
    expect(md).not.toContain('### Vanor')
  })
})

describe('träning som CSV', () => {
  const rader = (text: string) => text.replace(/^\uFEFF/, '').trimEnd().split('\r\n')

  it('en rad per pass i datumordning, distans i km och simningens längder och bassäng', () => {
    const r = rader(traningCsv(pass))
    expect(r[0]).toBe(TRANINGSKOLUMNER.join(';'))
    expect(r[1]).toBe('2027-01-04;2027-V01;promenad;Promenad;genomford;eget;30;;;;;')
    expect(r[2]).toBe('2027-01-11;2027-V02;simning;Simning;genomford;eget;35;1;40;25;3;')
    expect(r[3]).toBe('2027-01-12;2027-V02;promenad;Promenad;genomford;eget;40;3,5;;;;')
    expect(r[4]).toBe('2027-01-13;2027-V02;promenad;Promenad;genomford;eget;;;;;;')
    expect(r[5]).toBe('2027-01-14;2027-V02;kroppsvikt;Testcirkel;ej_genomford;program;20;;;;;')
    expect(r).toHaveLength(7)
  })

  it('utan pass: bara rubrikraden', () => {
    expect(rader(traningCsv([]))).toEqual([TRANINGSKOLUMNER.join(';')])
  })
})
