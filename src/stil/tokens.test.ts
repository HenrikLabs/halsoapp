import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { kontrast } from '../lib/kontrast'

/** Läser variablerna i tokens.css för ljust och mörkt läge och löser upp var(--…). */
function lasTokens(): { ljust: Record<string, string>; morkt: Record<string, string> } {
  const css = readFileSync(new URL('./tokens.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
  const block = (text: string) => Object.fromEntries([...text.matchAll(/--([a-z0-9-]+):\s*([^;]+);/g)].map((m) => [m[1]!, m[2]!.trim()]))
  const morkStart = css.indexOf('@media (prefers-color-scheme: dark)')
  const rorelse = css.indexOf('@media (prefers-reduced-motion')
  const ljust = block(css.slice(0, morkStart))
  const morkt = { ...ljust, ...block(css.slice(morkStart, rorelse)) }
  const los = (t: Record<string, string>) => {
    const ut: Record<string, string> = {}
    for (const namn of Object.keys(t)) {
      let v = t[namn]!
      for (let i = 0; i < 5 && v.startsWith('var('); i++) v = t[v.slice(6, -1)] ?? v
      ut[namn] = v
    }
    return ut
  }
  return { ljust: los(ljust), morkt: los(morkt) }
}

describe('kontrast', () => {
  it('svart mot vitt är 21 och lika färger 1', () => {
    expect(kontrast('#000000', '#ffffff')).toBeCloseTo(21, 5)
    expect(kontrast('#777777', '#777777')).toBe(1)
  })

  it('är symmetrisk', () => {
    expect(kontrast('#1d6656', '#f4f3ef')).toBeCloseTo(kontrast('#f4f3ef', '#1d6656'), 10)
  })

  it('kastar fel för okänt format', () => {
    expect(() => kontrast('grön', '#ffffff')).toThrow()
  })
})

describe('designsystemets färger klarar kraven i DESIGNPRINCIPER.md avsnitt 8', () => {
  const tokens = lasTokens()
  // [beskrivning, förgrund, bakgrund, krav] – text 4,5:1, grafik och kontroller 3:1
  const PAR: [string, string, string, number][] = [
    ['brödtext på bakgrund', 'text', 'bakgrund', 4.5],
    ['brödtext på yta', 'text', 'yta', 4.5],
    ['brödtext på upphöjd yta', 'text', 'yta-hog', 4.5],
    ['brödtext på högsta ytan', 'text', 'yta-hogst', 4.5],
    ['dämpad text på bakgrund', 'text-svag', 'bakgrund', 4.5],
    ['dämpad text på yta', 'text-svag', 'yta', 4.5],
    ['dämpad text på upphöjd yta', 'text-svag', 'yta-hog', 4.5],
    ['text på huvudknapp', 'accent-text', 'accent', 4.5],
    ['accent som text på bakgrund', 'accent', 'bakgrund', 4.5],
    ['accent som text på yta', 'accent', 'yta', 4.5],
    ['text på accentyta', 'pa-accent-yta', 'accent-yta', 4.5],
    ['varning på bakgrund', 'varning', 'bakgrund', 4.5],
    ['varning på varningsyta', 'varning', 'varning-yta', 4.5],
    ['fel på bakgrund', 'fel', 'bakgrund', 4.5],
    ['fel på felyta', 'fel', 'fel-yta', 4.5],
    ['text på felknapp', 'pa-fel', 'fel', 4.5],
    ['fältkontur mot yta', 'kontur', 'yta', 3],
    ['fältkontur mot bakgrund', 'kontur', 'bakgrund', 3],
    ['trendlinje på bakgrund', 'data', 'bakgrund', 3],
    ['siffran vid senaste trendvärdet', 'data', 'bakgrund', 4.5],
    ['accent som text på upphöjd yta', 'accent', 'yta-hog', 4.5],
    ['markör och ikon mot yta', 'text-svag', 'yta', 3],
    ['trendlinje på upphöjd yta', 'data', 'yta-hog', 3],
    ['mätpunkter på bakgrund', 'data-svag', 'bakgrund', 3],
    ['mätpunkter på yta', 'data-svag', 'yta', 3],
    ['mätpunkter på upphöjd yta', 'data-svag', 'yta-hog', 3],
    ['data som text på yta', 'data', 'yta', 4.5],
    ['text på snackbar', 'invers-text', 'invers-yta', 4.5],
    ['knapp på snackbar', 'invers-accent', 'invers-yta', 4.5],
    ['text på accentyta mot kort', 'pa-accent-yta', 'accent-yta', 4.5],
    ['kontur mot upphöjd yta', 'kontur', 'yta-hog', 3],
    // Designrunda 4 (docs/design/runda4/README.md avsnitt 7)
    ['dämpad text på högre yta (fält, segment)', 'text-svag', 'yta-hog', 4.5],
    ['data: vägningar och planerat (rand)', 'data-svag', 'yta', 3],
    ['kontur på sidan (chips, sökfält)', 'kontur', 'bakgrund', 3],
    ['text på varmt kort', 'text', 'varm-yta', 4.5],
    ['dämpad text på varmt kort', 'text-svag', 'varm-yta', 4.5],
    ['dämpad text på högre varm yta', 'text-svag', 'varm-yta-hog', 4.5],
    ['gran på varmt kort', 'accent', 'varm-yta', 4.5],
    ['kontur på varmt kort', 'kontur', 'varm-yta', 3],
    ['planerat på varmt kort', 'data-svag', 'varm-yta', 3],
    ['ikon på knapp över bild', 'pa-bild-text', 'pa-bild-yta', 4.5],
    ['vald favorit på knapp över bild', 'accent', 'pa-bild-yta', 3],
    ['vald genväg och filter', 'pa-accent-yta', 'accent-yta', 4.5],
    ['illustration: linje på sandbakgrund', 'ill-linje', 'ill-bg-sand', 3],
    ['illustration: linje på salviabakgrund', 'ill-linje', 'ill-bg-salvia', 3],
    ['illustration: linje på aprikosbakgrund', 'ill-linje', 'ill-bg-aprikos', 3],
    ['data som text på högre yta', 'data', 'yta-hog', 4.5],
  ]
  for (const lage of ['ljust', 'morkt'] as const) {
    for (const [namn, fg, bg, krav] of PAR) {
      it(`${lage}: ${namn} minst ${krav}:1`, () => {
        const a = tokens[lage][fg]
        const b = tokens[lage][bg]
        expect(a, fg).toMatch(/^#[0-9a-f]{6}$/i)
        expect(b, bg).toMatch(/^#[0-9a-f]{6}$/i)
        expect(kontrast(a!, b!)).toBeGreaterThanOrEqual(krav)
      })
    }
  }
})
