// Skärmdumpar av designrunda 4 del 2 (matvyerna) i den riktiga appen, med uppenbart påhittad data.
// Starta först utvecklingsservern (npm run dev), kör sedan:
//   node docs/design/runda4/skisskod/byggt-mat.mjs [utmapp] [skala]
// Datumet låses till onsdag 9 december 2026 kl. 08.12. Bredden är 412 px som i del 1.
// Recepten och de ritade ”fotona” kommer från fixtur-mat.mjs. Inga bilder hämtas från nätet.
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { createRequire } from 'node:module'
import { fyll } from './fixtur.mjs'
import { fyllRecept } from './fixtur-mat.mjs'

const require = createRequire(import.meta.url)
const { chromium } = require('playwright')
const BAS = process.env.STADIG_ADRESS ?? 'http://localhost:5173/halsoapp/'
const UT = process.argv[2] ?? 'docs/design/runda4/byggt-mat'
const SKALA = Number(process.argv[3] ?? 1)
mkdirSync(UT, { recursive: true })

const klicka = (namn, exakt = false) => async (p) => p.getByRole('button', { name: namn, exact: exakt }).first().click()

/**
 * [filnamn, data, adress, före bilden, hela sidan, lägen]
 * data: { antal, foton, stor }. lägen: vilka färglägen (förval båda).
 */
const BILDER = [
  ['receptlista-0', { antal: 0, foton: false }, '#/recept'],
  ['receptlista-14', { antal: 14, foton: true }, '#/recept'],
  ['receptlista-14-utan-foton', { antal: 14, foton: false }, '#/recept'],
  ['receptlista-60', { antal: 60, foton: true }, '#/recept'],
  ['receptlista-60-utan-foton', { antal: 60, foton: false }, '#/recept'],
  ['receptlista-filtrerad', { antal: 14, foton: true }, '#/recept', async (p) => {
    await p.getByRole('button', { name: /^Gryta,/ }).click()
    await klicka('Meal prep', true)(p)
  }],
  ['filterark', { antal: 14, foton: true }, '#/recept', klicka(/^Filter/), false],
  ['filterark-mer', { antal: 14, foton: true }, '#/recept', async (p) => {
    await klicka(/^Filter/)(p)
    await p.locator('.filtermer summary').click()
    await p.locator('.filtermer summary').scrollIntoViewIfNeeded()
  }, false],
  ['taggark', { antal: 14, foton: true }, '#/recept', async (p) => {
    await klicka(/^Filter/)(p)
    await p.locator('.filterrad', { hasText: 'Taggar' }).click()
  }, false],
  ['recept', { antal: 14, foton: true }, (id) => `#/recept/${id}`],
  ['recept-utan-foto', { antal: 14, foton: false }, (id) => `#/recept/${id}`],
  ['recept-bra-att-veta', { antal: 14, foton: true }, (id) => `#/recept/${id}`, async (p) => {
    await p.locator('.bra-att-veta summary').click()
  }],
  ['recept-skarm', { antal: 14, foton: true }, (id) => `#/recept/${id}`, null, false],
  ['recept-utan-foto-skarm', { antal: 14, foton: false }, (id) => `#/recept/${id}`, null, false],
  ['koklage', { antal: 14, foton: true }, (id) => `#/recept/${id}/laga/4`, klicka('Börja'), false],
  ['koklage-ingredienser', { antal: 14, foton: false }, (id) => `#/recept/${id}/laga/4`, null, false],
  ['vecka-laga', { antal: 14, foton: true }, '#/vecka'],
  ['vecka-laga-utan-foto', { antal: 14, foton: false }, '#/vecka'],
  ['vikt-malvikt', { antal: 14, foton: false }, '#/utveckling/vikt', null, true],
  // 130 % text
  ['receptlista-14-stor', { antal: 14, foton: true, stor: true }, '#/recept', null, true, ['ljust']],
  ['receptlista-60-utan-foton-stor', { antal: 60, foton: false, stor: true }, '#/recept', null, true, ['ljust']],
  ['filterark-stor', { antal: 14, foton: true, stor: true }, '#/recept', klicka(/^Filter/), false, ['ljust']],
  ['recept-stor', { antal: 14, foton: true, stor: true }, (id) => `#/recept/${id}`, null, true, ['ljust']],
  ['koklage-stor', { antal: 14, foton: true, stor: true }, (id) => `#/recept/${id}/laga/4`, klicka('Börja'), false, ['ljust']],
]

const BARA = process.argv[4] ? process.argv[4].split(',') : null
const browser = await chromium.launch()
for (const [lage, schema] of [['ljust', 'light'], ['morkt', 'dark']]) {
  for (const [namn, data, hash, fore, hel = true, lagen = ['ljust', 'morkt']] of BILDER) {
    if (!lagen.includes(lage)) continue
    if (BARA && !BARA.includes(namn)) continue
    const ctx = await browser.newContext({
      viewport: { width: 412, height: 915 }, deviceScaleFactor: SKALA, colorScheme: schema, timezoneId: 'Europe/Stockholm', locale: 'sv-SE',
    })
    const p = await ctx.newPage()
    await p.clock.setFixedTime(new Date('2026-12-09T08:12:00+01:00'))
    await p.goto(BAS)
    await p.waitForLoadState('networkidle')
    await p.evaluate(fyll, 'vanlig')
    const receptId = await p.evaluate(fyllRecept, data)
    await p.goto(BAS + (typeof hash === 'function' ? hash(receptId) : hash))
    await p.reload()
    await p.waitForLoadState('networkidle')
    if (data.stor) await p.addStyleTag({ content: 'html { font-size: 130% }' })
    await p.waitForTimeout(400)
    if (fore) {
      try {
        await fore(p)
      } catch (e) {
        console.log(`${namn}-${lage}: kunde inte förbereda (${e.message.split('\n')[0]})`)
        await ctx.close()
        continue
      }
      await p.waitForTimeout(500)
    }
    await p.evaluate(() => document.fonts.ready)
    if (hel) {
      const hojd = await p.evaluate(() => Math.max(document.documentElement.scrollHeight, 915))
      await p.setViewportSize({ width: 412, height: Math.min(hojd, 7000) })
      await p.waitForTimeout(300)
    }
    await p.screenshot({ path: join(UT, `${namn}-${lage}.png`) })
    await ctx.close()
  }
}
await browser.close()
console.log('klart')
