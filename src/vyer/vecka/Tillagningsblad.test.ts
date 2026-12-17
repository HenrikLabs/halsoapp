/**
 * P1: Planera från receptsidan tar med antalet portioner som valts där. Bladet renderas som HTML med
 * påhittad data; hookarna som läser databasen ersätts med fasta värden.
 */
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import type { StadigDatabas } from '../../db/databas'
import { TOMT_PLANLAGE } from '../../plan/andringar'
import type { Veckomall } from '../../plan/maltider'
import { FIKTIV_TESTGRYTA } from '../../test/fiktivdata'

const MALL: Veckomall = { frukostId: null, matsalDagar: [], matsalStorlek: 'normal', resterDagar: [] }

vi.mock('../../app/hooks', async (original) => ({
  ...(await original<typeof import('../../app/hooks')>()),
  useFraga: () => [FIKTIV_TESTGRYTA],
}))
vi.mock('./stod', async (original) => ({
  ...(await original<typeof import('./stod')>()),
  useVeckomall: () => MALL,
  usePortionsminne: () => ({}),
}))

const { Tillagningsblad } = await import('./Tillagningsblad')

const IDAG = '2026-12-17'

function rendera(portioner?: number): string {
  return renderToStaticMarkup(
    createElement(Tillagningsblad, {
      db: {} as StadigDatabas,
      lage: TOMT_PLANLAGE,
      profil: null,
      idag: IDAG,
      startdatum: IDAG,
      receptId: FIKTIV_TESTGRYTA.id,
      kor: async () => null,
      onStang: () => undefined,
      ...(portioner === undefined ? {} : { portioner }),
    }),
  )
}

/** Talet i stegaren för portioner (den första stora siffran i bladet). */
const valdaPortioner = (html: string) => html.match(/<span class="stortal siffror">(\d+)<\/span>/)?.[1]

describe('P1: Planera från receptet tar med valt antal portioner', () => {
  it('receptet är för 4, 6 valda: bladet visar 6 och fördelar 6 portioner direkt', () => {
    const html = rendera(6)
    expect(valdaPortioner(html)).toBe('6')
    expect(html).toContain('Receptet är för 4. Ingredienserna räknas om.')
    // Tre dagars hållbarhet och tom vecka: middag tre dagar, resten (3) i frysen.
    expect(html).toContain('3 till måltider · 3 i frysen · 0 rester i kylen')
  })

  it('utan valt antal startar bladet med receptets 4 portioner', () => {
    const html = rendera()
    expect(valdaPortioner(html)).toBe('4')
    expect(html).not.toContain('Receptet är för 4')
    expect(html).toContain('3 till måltider · 1 i frysen · 0 rester i kylen')
  })
})
