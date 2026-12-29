/**
 * E4 · V2 och V3 i Handla: den visade perioden syns tillsammans med den aktiva listan, ett ökat
 * behov står under varan och den aktiva listan säger när nästa rätt lagas efter perioden.
 * Vyn renderas som HTML med påhittad data; hookarna som läser databasen ersätts med fasta värden.
 */
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import type { StadigDatabas } from '../db/databas'
import type { Inkopsstatus, Tillagning } from '../db/typer'
import type { Inkopsindata } from '../plan/inkopslista'
import { FIKTIV_TESTGRYTA } from '../test/fiktivdata'

const NU = '2027-01-10T18:00:00+01:00'
const IDAG = '2027-01-14'
const lage: { indata: Inkopsindata | null; hash: string } = { indata: null, hash: '#/handla' }

vi.mock('../app/hooks', async (original) => ({
  ...(await original<typeof import('../app/hooks')>()),
  useIdag: () => IDAG,
  useFraga: () => lage.indata,
}))
vi.mock('../app/navigering', async (original) => ({
  ...(await original<typeof import('../app/navigering')>()),
  useHash: () => lage.hash,
}))
vi.mock('./sondag/stod', async (original) => ({
  ...(await original<typeof import('./sondag/stod')>()),
  SondagRad: () => null,
}))

const { Handla } = await import('./Handla')

function tillagning(id: string, datum: string, portioner = 4): Tillagning {
  return {
    id,
    receptId: FIKTIV_TESTGRYTA.id,
    receptNamn: FIKTIV_TESTGRYTA.namn,
    naringPerPortion: FIKTIV_TESTGRYTA.naringPerPortion,
    datum,
    portioner,
    status: 'planerad',
    lagadDatum: null,
    betyg: null,
    betygAnteckning: null,
    skapad: NU,
    andrad: NU,
  }
}

function indata(period: { fran: string; till: string }, tillagningar: Tillagning[], status: Inkopsstatus[] = []): Inkopsindata & { aktiv: { fran: string; till: string } } {
  return {
    ...period,
    aktiv: { fran: IDAG, till: '2027-01-17' },
    tillagningar,
    recept: [FIKTIV_TESTGRYTA],
    aterkommande: [],
    egna: [],
    basvaror: [],
    kategorier: [],
    varukategorier: new Map(),
    status,
  }
}

function rendera(hash: string, data: Inkopsindata): string {
  lage.hash = hash
  lage.indata = data
  return renderToStaticMarkup(createElement(Handla, { db: {} as StadigDatabas }))
}

describe('V2: Handla visar vilken period listan gäller', () => {
  it('en visad period skiljer sig från den aktiva: båda syns, med val att byta eller behålla', () => {
    const html = rendera('#/handla/2027-01-18/2027-01-24', indata({ fran: '2027-01-18', till: '2027-01-24' }, [tillagning('t2', '2027-01-18')]))
    expect(html).toContain('mån 18 jan – sön 24 jan')
    expect(html).toContain('Aktiv lista: tor 14 jan – sön 17 jan')
    expect(html).toContain('Gör till aktiv lista')
    expect(html).toContain('Behåll aktiv lista')
  })

  it('den aktiva listan visas utan val att byta', () => {
    const html = rendera('#/handla', indata({ fran: IDAG, till: '2027-01-17' }, [tillagning('t1', '2027-01-15')]))
    expect(html).toContain('tor 14 jan – sön 17 jan')
    expect(html).not.toContain('Aktiv lista:')
    expect(html).not.toContain('Gör till aktiv lista')
  })

  it('nästa planerade rätt efter perioden syns, med en väg till den veckan', () => {
    const html = rendera('#/handla', indata({ fran: IDAG, till: '2027-01-17' }, [tillagning('t2', '2027-01-18')]))
    expect(html).toContain('Nästa planerade rätt lagas mån 18 jan, efter perioden.')
    expect(html).toContain('href="#/handla/2027-01-18/2027-01-24"')
  })
})

describe('V3: ett ökat behov står under varan', () => {
  it('600 g bockades av, nu behövs 900 g', () => {
    const status: Inkopsstatus = {
      nyckel: 'testkött',
      avbockad: true,
      finnsHemma: false,
      bekraftat: { t1: { mangder: { vikt: 600 }, efterBehov: false, hemma: false } },
      skapad: NU,
      andrad: NU,
    }
    const html = rendera('#/handla', indata({ fran: IDAG, till: '2027-01-17' }, [tillagning('t1', '2027-01-15', 6)], [status]))
    expect(html).toContain('Behovet har ökat med 300 g')
  })
})
