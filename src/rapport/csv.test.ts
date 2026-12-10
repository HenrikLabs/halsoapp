import { describe, expect, it } from 'vitest'
import type { Kroppsmatt, Maltid } from '../db/typer'
import type { Planlage } from '../plan/andringar'
import { fiktivDagslogg } from '../test/fiktivdata'
import { csvCell, historikCsv, kroppsmattCsv } from './csv'

const NU = '2027-01-10T19:30:00+01:00'
const spara = { skapad: NU, andrad: NU }
const tomt: Planlage = { tillagningar: [], portioner: [], maltider: [], standardmaltider: [], extra: [] }

const rader = (text: string) => text.replace(/^\uFEFF/, '').trimEnd().split('\r\n')

describe('CSV-celler', () => {
  it('citerar semikolon, citattecken och radbrytningar', () => {
    expect(csvCell('vanlig text')).toBe('vanlig text')
    expect(csvCell('a;b')).toBe('"a;b"')
    expect(csvCell('säger "hej"')).toBe('"säger ""hej"""')
    expect(csvCell('rad1\nrad2')).toBe('"rad1\nrad2"')
    expect(csvCell(null)).toBe('')
    expect(csvCell(6500)).toBe('6500')
  })

  it('gör text som ser ut som en formel ofarlig', () => {
    expect(csvCell('=SUMMA(A1)')).toBe("'=SUMMA(A1)")
    expect(csvCell('-tung dag')).toBe("'-tung dag")
  })
})

describe('historik som CSV', () => {
  it('ger en rad per dag med luckor som tomma celler, decimalkomma och BOM', () => {
    const dagsloggar = [
      { ...fiktivDagslogg('2027-01-11', 80.4, 6500), energi: 3 as const, kommentar: 'Test; med semikolon' },
      fiktivDagslogg('2027-01-13', null, 7000),
    ]
    const text = historikCsv(dagsloggar, tomt, '2027-01-20')
    expect(text.startsWith('\uFEFF')).toBe(true)
    const r = rader(text)
    expect(r).toHaveLength(4)
    expect(r[0]).toBe(
      'datum;vecka;vikt_kg;trendvikt_kg;steg;steg_status;somn_timmar;somn_kvalitet_1_5;energi_1_5;hunger_1_5;mattnad_1_5;foljde_kostplan;kcal_kant;kcal_uppskattat;protein_kant_g;protein_uppskattat_g;maltider_utan_naring;maltider_ej_bekraftade;kommentar',
    )
    expect(r[1]).toBe('2027-01-11;2027-V02;80,4;80,4;6500;uppmatt;;;3;;;;;;;;;;"Test; med semikolon"')
    expect(r[2]).toBe('2027-01-12;2027-V02;;80,4;;;;;;;;;;;;;;;')
    expect(r[3]).toBe('2027-01-13;2027-V02;;80,4;7000;uppmatt;;;;;;;;;;;;;')
  })

  it('tar med näringen per dag uppdelad i känt och uppskattat, och räknar måltider utan näring', () => {
    const maltid = (id: string, datum: string, innehall: Maltid['innehall'], status: Maltid['status'] = 'genomford'): Maltid => ({
      ...spara, id, datum, typ: 'lunch', innehall, status, planerat: null, portionsstorlek: 1,
    })
    const lage: Planlage = {
      ...tomt,
      standardmaltider: [{ ...spara, id: 's', namn: 'Test', typ: 'frukost', beskrivning: null, arkiverad: false, naring: { kcal: 400, protein: 20, kolhydrater: null, fett: null, fiber: null } }],
      maltider: [
        maltid('a', '2027-01-11', { sort: 'standard', standardmaltidId: 's', naring: null }),
        { ...maltid('b', '2027-01-11', { sort: 'matsal', storlek: 'normal', beskrivning: null, kcal: 700, protein: 40 }), typ: 'middag' },
        { ...maltid('c', '2027-01-11', { sort: 'okant' }), typ: 'mellanmal' },
        // Framtida och planerade måltider skapar inga rader.
        maltid('d', '2027-01-25', { sort: 'okant' }, 'planerad'),
      ],
    }
    const r = rader(historikCsv([], lage, '2027-01-20'))
    expect(r).toHaveLength(2)
    expect(r[1]).toBe('2027-01-11;2027-V02;;;;;;;;;;;400;700;20;40;1;0;')
  })

  it('utan data: bara rubrikraden', () => {
    expect(rader(historikCsv([], tomt, '2027-01-20'))).toHaveLength(1)
  })

  it('kroppsmått i en egen fil', () => {
    const matt: Kroppsmatt[] = [
      { ...spara, id: '2', datum: '2027-01-12', typ: 'midja', namn: null, cm: 90.5 },
      { ...spara, id: '1', datum: '2027-01-05', typ: 'annat', namn: 'Testmått', cm: 30 },
    ]
    expect(rader(kroppsmattCsv(matt))).toEqual(['datum;matt;cm', '2027-01-05;Testmått;30,0', '2027-01-12;Midja;90,5'])
  })
})
