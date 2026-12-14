// Skärmdumpar av designrunda 4 del 1 i den riktiga appen, med uppenbart påhittad data.
// Starta först utvecklingsservern (npm run dev), kör sedan:
//   node docs/design/runda4/skisskod/byggt.mjs [utmapp] [skala] [namn,namn] [scenario,scenario]
// Scenarier: vanlig (efter registrering), fore (före registrering), saknas (saknade värden), tom (första dagen),
// stor (130 % text). Datumet låses till onsdag 9 december 2026 kl. 08.12.
// Bygger på docs/design/skisskod/skarmdumpar.mjs.
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { createRequire } from 'node:module'
import { fyll, PROGRAM } from './fixtur.mjs'

const require = createRequire(import.meta.url)
const { chromium } = require('playwright')
const BAS = process.env.STADIG_ADRESS ?? 'http://localhost:5173/halsoapp/'
const UT = process.argv[2] ?? 'docs/design/runda4/byggt'
const SKALA = Number(process.argv[3] ?? 1)
const BARA = process.argv[4] && process.argv[4] !== 'alla' ? process.argv[4].split(',') : null
const SCENARIER = process.argv[5] ? process.argv[5].split(',') : ['vanlig', 'fore', 'saknas', 'tom', 'stor']
mkdirSync(UT, { recursive: true })

const KLICKA = (namn) => async (p) => p.getByRole('button', { name: namn }).first().click()

/** [namn, adress, före bilden, hela sidan] */
const BILDER = [
  ['idag', '#/idag'],
  ['registrering', '#/idag', async (p) => (await p.getByRole('button', { name: /Registrera morgonen|Ändra morgonens registrering/ }).first().click()), false],
  ['vecka', '#/vecka'],
  ['handla', '#/handla'],
  ['insikter', '#/utveckling/insikter'],
  ['vikt', '#/utveckling/vikt'],
  ['aktivitet', '#/utveckling/aktivitet'],
  ['vanor', '#/utveckling/vanor'],
  ['matt', '#/utveckling/matt'],
  ['installningar', '#/installningar'],
  ['pass-nytt', '#/idag', KLICKA('Lägg till pass'), false],
  ['pass', '#/idag', async (p) => p.locator('.ruta-passknapp').first().click(), false],
  ['program-granskning', '#/importera', async (p) => {
    await p.locator('textarea').fill(PROGRAM)
    await p.getByRole('button', { name: 'Granska', exact: true }).click()
  }],
  ['receptlista', '#/recept'],
  ['recept', (id) => `#/recept/${id}`],
  ['koklage', (id) => `#/recept/${id}/laga/4`, null, false],
]

const browser = await chromium.launch()
for (const scenario of SCENARIER) {
  for (const [lage, schema] of [['ljust', 'light'], ['morkt', 'dark']]) {
    if (scenario === 'stor' && lage === 'morkt') continue
    const ctx = await browser.newContext({
      viewport: { width: 412, height: 915 }, deviceScaleFactor: SKALA, colorScheme: schema, timezoneId: 'Europe/Stockholm', locale: 'sv-SE',
    })
    const p = await ctx.newPage()
    await p.clock.setFixedTime(new Date('2026-12-09T08:12:00+01:00'))
    await p.goto(BAS)
    await p.waitForLoadState('networkidle')
    const receptId = await p.evaluate(fyll, scenario === 'stor' ? 'vanlig' : scenario)
    const suffix = scenario === 'vanlig' ? '' : `-${scenario}`
    for (const [namn, hash, fore, hel = true] of BILDER) {
      if (BARA && !BARA.includes(namn)) continue
      await p.goto(BAS + (typeof hash === 'function' ? hash(receptId) : hash))
      await p.reload()
      await p.waitForLoadState('networkidle')
      if (scenario === 'stor') await p.addStyleTag({ content: 'html { font-size: 130% }' })
      await p.waitForTimeout(400)
      if (fore) {
        try {
          await fore(p)
        } catch (e) {
          console.log(`${namn}${suffix}-${lage}: kunde inte förbereda (${e.message.split('\n')[0]})`)
          continue
        }
        await p.waitForTimeout(500)
      }
      await p.evaluate(() => document.fonts.ready)
      if (hel) {
        // Hela sidan med menyn längst ner: gör fönstret lika högt som sidan.
        const hojd = await p.evaluate(() => Math.max(document.documentElement.scrollHeight, 915))
        await p.setViewportSize({ width: 412, height: Math.min(hojd, 6000) })
        await p.waitForTimeout(200)
      }
      await p.screenshot({ path: join(UT, `${namn}${suffix}-${lage}.png`) })
      await p.setViewportSize({ width: 412, height: 915 })
    }
    await ctx.close()
  }
}
await browser.close()
console.log('klart')
