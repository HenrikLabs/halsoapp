/**
 * E4 · V2: Vecka har en väg till inköpslistan för den vecka som är vald. Vyn renderas som HTML med
 * påhittad data; hookarna som läser databasen ersätts med fasta värden.
 */
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import type { StadigDatabas } from '../../db/databas'
import { TOMT_PLANLAGE } from '../../plan/andringar'
import type { Veckomall } from '../../plan/maltider'

const IDAG = '2027-01-14' // torsdag
const MALL: Veckomall = { frukostId: null, matsalDagar: [], matsalStorlek: 'normal', resterDagar: [] }

vi.mock('../../app/hooks', async (original) => ({
  ...(await original<typeof import('../../app/hooks')>()),
  useIdag: () => IDAG,
  useFraga: () => [],
}))
vi.mock('./stod', async (original) => ({
  ...(await original<typeof import('./stod')>()),
  usePlanlage: () => TOMT_PLANLAGE,
  useProfil: () => null,
  useVeckomall: () => MALL,
  useAngra: () => ({ kor: async () => null, visa: () => undefined, kvitto: null }),
}))
vi.mock('../traning/stod', async (original) => ({
  ...(await original<typeof import('../traning/stod')>()),
  usePassutlaggning: () => undefined,
}))
vi.mock('../Taggblad', async (original) => ({
  ...(await original<typeof import('../Taggblad')>()),
  useTaggar: () => [],
  useTaggregler: () => undefined,
}))
vi.mock('../sondag/stod', async (original) => ({
  ...(await original<typeof import('../sondag/stod')>()),
  SondagRad: () => null,
}))

const { Veckoplan } = await import('./Veckoplan')

describe('V2: Vecka leder till inköpslistan för vald vecka', () => {
  it('denna vecka: från i dag till och med söndag', () => {
    const html = renderToStaticMarkup(createElement(Veckoplan, { db: {} as StadigDatabas }))
    expect(html).toMatch(/<a class="pill" href="#\/handla\/2027-01-14\/2027-01-17">.*Inköpslista/)
  })
})
