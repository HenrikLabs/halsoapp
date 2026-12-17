/**
 * D3: Idag-rutorna renderade som HTML med påhittad data. Hookarna som läser databasen ersätts med fasta
 * värden, så att det som faktiskt visas (text och mätare) kan testas utan webbläsare.
 */
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import type { StadigDatabas } from '../db/databas'
import type { Dagslogg, Maltid, Program } from '../db/typer'
import { TOMT_PLANLAGE, type Planlage } from '../plan/andringar'
import { fiktivDagslogg, FIKTIVT_PROGRAM } from '../test/fiktivdata'

const data: { lage: Planlage; program: Program[] } = { lage: TOMT_PLANLAGE, program: [] }

vi.mock('./vecka/stod', async (original) => ({
  ...(await original<typeof import('./vecka/stod')>()),
  usePlanlage: () => data.lage,
  useProfil: () => null,
  useAngra: () => ({ kor: async () => null, visa: () => undefined, kvitto: null }),
}))
// Rutorna läser program och dagens pass med useFraga: programmet är data.program, passen en tom lista.
vi.mock('../app/hooks', async (original) => {
  const o = await original<typeof import('../app/hooks')>()
  let anrop = 0
  return { ...o, useFraga: () => (anrop++ % 2 === 0 ? data.program : []) }
})
vi.mock('./traning/stod', async (original) => ({ ...(await original<typeof import('./traning/stod')>()), usePassutlaggning: () => undefined }))

const { Idagrutor } = await import('./IdagRutor')

const IDAG = '2026-12-17'
const NU = '2026-12-17T12:30:00+01:00'

function maltid(typ: Maltid['typ'], status: Maltid['status'], innehall: Maltid['innehall']): Maltid {
  return { id: `m-${typ}`, datum: IDAG, typ, status, innehall, planerat: null, portionsstorlek: 1, skapad: NU, andrad: NU }
}

function rendera(maltider: Maltid[], loggar: Dagslogg[] = [], program: Program[] = []): string {
  data.lage = { ...TOMT_PLANLAGE, maltider }
  data.program = program
  return renderToStaticMarkup(createElement(Idagrutor, { db: {} as StadigDatabas, idag: IDAG, loggar }))
}

/** Synlig text utan taggar. */
const text = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
/** Fyllda mätare: vågräta (bredd) och rundmätarens båge. */
const fyllda = (html: string) => (html.match(/matare-fyll/g) ?? []).length

describe('D3: Idag skiljer okänt från inget', () => {
  it('D3: en registrerad lunch utan näring ger ”Lunch registrerad. Näring okänd.”, inte ”inget ätet”', () => {
    const html = rendera([maltid('lunch', 'genomford', { sort: 'okant' })])
    expect(text(html)).toContain('Lunch registrerad. Näring okänd.')
    expect(text(html)).not.toContain('inget ätet')
    expect(html).toContain('Lunch registrerad. Näring okänd.')
  })

  it('D3: en utebliven lunch (åts inte) ger ingen sådan rad', () => {
    const html = rendera([maltid('lunch', 'ej_aten', { sort: 'okant' })])
    expect(text(html)).not.toContain('Näring okänd')
  })

  it('D3: känd energi och en okänd lunch – summan står kvar och raden säger vad som saknas', () => {
    const html = rendera([
      maltid('frukost', 'genomford', { sort: 'ute', beskrivning: 'Testfrukost', kcal: 400 }),
      maltid('lunch', 'genomford', { sort: 'okant' }),
    ])
    expect(text(html)).toContain('≈ 400')
    expect(text(html)).toContain('Lunch registrerad. Näring okänd.')
  })

  it('D3: steg i går utan stegmål ger ingen mätare', () => {
    for (const steg of [1000, 6500, 10000]) {
      const html = rendera([], [fiktivDagslogg('2026-12-16', null, steg)])
      expect(text(html)).toContain('inget stegmål')
      expect(fyllda(html)).toBe(0)
    }
  })

  it('D3: med stegmål visas mätaren, och olika steg ger olika fyllnad', () => {
    const program = [{ ...FIKTIVT_PROGRAM, startdatum: '2026-12-01' }]
    const bredd = (steg: number) => rendera([], [fiktivDagslogg('2026-12-16', null, steg)], program).match(/matare-fyll" style="width:([\d.]+)%/)?.[1]
    expect(bredd(1000)).toBeDefined()
    expect(Number(bredd(1000))).toBeLessThan(Number(bredd(6500)))
  })
})
