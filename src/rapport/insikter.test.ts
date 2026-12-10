/** Avsnittet Insikter i veckorapporten. Påhittad data. */
import { describe, expect, it } from 'vitest'
import type { Forslag } from '../db/typer'
import { beraknaInsikter } from '../insikter/insikter'
import { laggTillDagar } from '../lib/datum'
import { byggUnderlag, jamn, TESTPROFIL } from '../test/insiktsdata'
import { rapportinsikter } from './insikter'

const START = '2027-01-04'

describe('veckorapportens insikter', () => {
  it('läge, förbränning, observationer, veckans förslag och påminnelsen om att det är uppskattningar', () => {
    const u = byggUnderlag({
      start: START,
      dagar: 70,
      vikt: jamn(100, -0.5),
      brus: 0.3,
      intag: () => 2000,
      steg: (d) => (d >= 56 ? 9000 : 6000),
      foljsamhet: () => 'ja',
      kcalMal: { min: 1900, max: 2100 },
      proteinMal: { min: 140, max: null },
      malvikt: 85,
      profil: TESTPROFIL,
    })
    const sondag = laggTillDagar(START, 69)
    const mandag = laggTillDagar(sondag, -6)
    const f: Forslag = {
      id: 'f1', datum: laggTillDagar(mandag, 1), sort: 'aktivitet', status: 'godkant', paminnFran: null, besvarad: laggTillDagar(mandag, 2),
      rubrik: 'Stegen har minskat', text: 'Påhittad text.', underlag: [], andring: null, taktFore: null, utvardering: null, skapad: '', andrad: '',
    }
    const rader = rapportinsikter(beraknaInsikter(u, sondag), [f], mandag, sondag)
    const text = rader.join('\n')
    expect(text).toMatch(/^- \*\*Läge:\*\* Du går ner i en takt av −0,\d kg\/vecka/)
    expect(text).toContain('Uppskattad förbränning: ≈ ')
    expect(text).toContain('Stegsnittet har ökat')
    expect(text).toContain('**Förslag ')
    expect(text).toContain('Svar: uppfattat.')
    expect(text).toContain('inte medicinska råd')
  })

  it('byggs upp: listar vad som samlas in', () => {
    const u = byggUnderlag({ start: START, dagar: 5, vikt: jamn(100, -0.5), profil: null })
    const rader = rapportinsikter(beraknaInsikter(u, laggTillDagar(START, 4)), [], START, laggTillDagar(START, 6))
    expect(rader[0]).toBe('Insikterna byggs upp. Det här samlas in:')
    expect(rader.join('\n')).toMatch(/- Takt: 5 av 10 vägningar/)
  })
})
