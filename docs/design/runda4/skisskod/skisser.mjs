// Tar bilderna i designrunda 4: alla vyer i ljust och mörkt läge, varianterna och kontrollen med 130 % text.
// Kör: SKISS_PAKET=<mapp med node_modules> node docs/design/runda4/skisskod/skisser.mjs [vy,vy]
// Kräver @material-symbols/svg-400 och @fontsource-variable/bricolage-grotesque i SKISS_PAKET, och Playwright.
// Inget av det ingår i appen. Komprimera sedan med: python3 docs/design/runda4/skisskod/komprimera.py
import { writeFileSync, mkdirSync, mkdtempSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { createRequire } from 'node:module'
import { MAPP, sida } from './grund.mjs'
import * as data from './vyer-data.mjs'
import * as mat from './vyer-mat.mjs'
import { extraVyer } from './extra.mjs'

const require = createRequire(import.meta.url)
const { chromium } = require('playwright')
const BARA = process.argv[2] ? process.argv[2].split(',') : null
const TMP = mkdtempSync(join(tmpdir(), 'runda4-'))
const UT = join(MAPP, 'skisser')
mkdirSync(UT, { recursive: true })

/** [namn, html-funktion, { klass, helSida, bara ljust, rot }] */
const LISTA = [
  ['idag', data.vyer.idag],
  ['idag-fore', data.vyer['idag-fore']],
  ['registrering', data.vyer.registrering, { helSida: false, kant: false }],
  ['vecka', data.vyer.vecka],
  ['handla', data.vyer.handla],
  ['insikter', data.vyer.insikter],
  ['vikt', data.vyer.vikt],
  ['recept-lista', mat.receptlista, { klass: 'mat' }],
  ['recept-lista-utan-foton', () => mat.receptlista({ foto: false }), { klass: 'mat' }],
  ['recept-lista-cirklar', () => mat.receptlista({ variant: 'cirklar' }), { klass: 'mat', ljustBara: true }],
  ['recept-lista-filtrerad', mat.filtrerad, { klass: 'mat' }],
  ['filterark', mat.filterark, { klass: 'mat', kant: false }],
  ['recept', mat.recept, { klass: 'mat' }],
  ['recept-utan-foto', () => mat.recept({ foto: false }), { klass: 'mat' }],
  ['koklage', mat.koklage, { klass: 'mat', helSida: false, kant: false }],
  ['idag-130', data.vyer.idag, { rot: '20.8px', ljustBara: true }],
  ['insikter-130', data.vyer.insikter, { rot: '20.8px', ljustBara: true }],
  ['recept-lista-130', mat.receptlista, { klass: 'mat', rot: '20.8px', ljustBara: true }],
]

const browser = await chromium.launch()
async function ta(namn, html, ut, lage, helSida = true, bredd = 412, hojd = 915) {
  const ctx = await browser.newContext({ viewport: { width: bredd, height: hojd }, deviceScaleFactor: 2, colorScheme: lage === 'ljust' ? 'light' : 'dark', locale: 'sv-SE' })
  const p = await ctx.newPage()
  const fil = join(TMP, `${namn}.html`)
  writeFileSync(fil, html)
  await p.goto(`file://${fil}`)
  await p.evaluate(() => document.fonts.ready)
  await p.waitForTimeout(60)
  await p.screenshot({ path: ut, fullPage: helSida })
  await ctx.close()
  console.log('bild', ut.replace(MAPP + '/', ''))
}

for (const [namn, fn, o = {}] of LISTA) {
  if (BARA && !BARA.includes(namn)) continue
  const html = sida({ innehall: fn(), klass: o.klass ?? '', kant: o.kant ?? true, rot: o.rot })
  for (const lage of o.ljustBara ? ['ljust'] : ['ljust', 'morkt']) await ta(`${namn}-${lage}`, html, join(UT, `${namn}-${lage}.png`), lage, o.helSida ?? true)
}
for (const { namn, html, lage = 'ljust', bredd = 900 } of extraVyer()) {
  if (BARA && !BARA.includes(namn)) continue
  await ta(namn, html, join(UT, `${namn}.png`), lage, true, bredd, 600)
}
await browser.close()
