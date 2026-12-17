/** D3: registrerat men näringen okänd. All data är påhittad. */
import { describe, expect, it } from 'vitest'
import type { Maltid } from '../db/typer'
import { TOMT_PLANLAGE } from './andringar'
import { atetSumma, dagsnaring, registreratUtanNaring, registreratUtanNaringText } from './naring'

const DAG = '2026-12-17'
const NU = '2026-12-17T12:30:00+01:00'

function maltid(typ: Maltid['typ'], status: Maltid['status'], innehall: Maltid['innehall']): Maltid {
  return { id: `m-${typ}-${status}`, datum: DAG, typ, status, innehall, planerat: null, portionsstorlek: 1, skapad: NU, andrad: NU }
}
const lage = (...maltider: Maltid[]) => ({ ...TOMT_PLANLAGE, maltider })
const text = (...maltider: Maltid[]) => registreratUtanNaringText(registreratUtanNaring(lage(...maltider), DAG))

describe('D3: registrerat men näringen okänd', () => {
  it('D3: enbart en okänd lunch ger ”Lunch registrerad. Näring okänd.” och summan räknar den inte som 0', () => {
    const l = lage(maltid('lunch', 'genomford', { sort: 'okant' }))
    expect(registreratUtanNaringText(registreratUtanNaring(l, DAG))).toBe('Lunch registrerad. Näring okänd.')
    const s = dagsnaring(l, DAG)
    expect(atetSumma(s).antal).toBe(0)
    expect(s.saknas).toBe(1)
  })

  it('D3: en utebliven lunch (åts inte) och en planerad okänd lunch ger ingen rad', () => {
    expect(text(maltid('lunch', 'ej_aten', { sort: 'okant' }))).toBeNull()
    expect(text(maltid('lunch', 'planerad', { sort: 'okant' }))).toBeNull()
    expect(text()).toBeNull()
  })

  it('D3: känd energi med okänt protein ger ingen rad – energin är känd', () => {
    const m = maltid('lunch', 'genomford', { sort: 'matsal', storlek: 'normal', beskrivning: null, kcal: 600, protein: null })
    expect(text(m)).toBeNull()
    const s = dagsnaring(lage(m), DAG)
    expect(atetSumma(s).kcal).toBe(600)
    expect(s.uppskattat.proteinOkant).toBe(1)
  })

  it('D3: matsal utan kcal räknas som okänd näring', () => {
    expect(text(maltid('lunch', 'genomford', { sort: 'matsal', storlek: 'normal', beskrivning: null, kcal: null, protein: null }))).toBe('Lunch registrerad. Näring okänd.')
  })

  it('D3: flera måltider i dagens ordning, och mellanmål böjs rätt', () => {
    expect(text(maltid('middag', 'genomford', { sort: 'okant' }), maltid('frukost', 'genomford', { sort: 'okant' }))).toBe('Frukost och middag registrerade. Näring okänd.')
    expect(text(maltid('mellanmal', 'genomford', { sort: 'okant' }))).toBe('Mellanmål registrerat. Näring okänd.')
    expect(
      text(maltid('lunch', 'genomford', { sort: 'okant' }), maltid('frukost', 'genomford', { sort: 'okant' }), maltid('mellanmal', 'genomford', { sort: 'okant' })),
    ).toBe('Frukost, lunch och mellanmål registrerade. Näring okänd.')
  })
})
