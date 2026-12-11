// Tar bilder av skisserna i designrunda 3: varje riktning i fem vyer i ljust läge, plus Idag i mörkt läge.
// Kör: SKISS_PAKET=<mapp med node_modules> node docs/design/runda3/skisskod/skisser.mjs [a,b,c] [vy,vy]
// Kräver @material-symbols/svg-400, @fontsource-variable/bricolage-grotesque och @fontsource-variable/fraunces i SKISS_PAKET, och Playwright.
// Inget av det ingår i appen.
import { writeFileSync, mkdirSync, mkdtempSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { createRequire } from 'node:module'
import { MAPP, sida } from './gemensam.mjs'
import { paletteCss } from './paletter.mjs'
import * as a from './riktning-a.mjs'
import * as b from './riktning-b.mjs'
import * as c from './riktning-c.mjs'
import { extraVyer } from './extra.mjs'

const require = createRequire(import.meta.url)
const { chromium } = require('playwright')
const RIKTNINGAR = { a, b, c }
const BARA_R = process.argv[2] ? process.argv[2].split(',') : Object.keys(RIKTNINGAR)
const BARA_V = process.argv[3] ? process.argv[3].split(',') : null
const TMP = mkdtempSync(join(tmpdir(), 'runda3-'))

const browser = await chromium.launch()
async function ta(namn, html, ut, lage, helSida = true) {
  const ctx = await browser.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 2, colorScheme: lage === 'ljust' ? 'light' : 'dark', locale: 'sv-SE' })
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

for (const id of BARA_R) {
  if (!RIKTNINGAR[id]) continue
  const r = RIKTNINGAR[id]
  const ut = join(MAPP, id)
  mkdirSync(ut, { recursive: true })
  const palett = paletteCss(r.palett)
  for (const [vy, fn] of Object.entries(r.vyer)) {
    if (BARA_V && !BARA_V.includes(vy)) continue
    const html = sida({ palett, stil: r.css, innehall: fn() })
    await ta(`${id}-${vy}`, html, join(ut, `${vy}-ljust.png`), 'ljust')
    if (vy === 'idag') await ta(`${id}-${vy}-m`, html, join(ut, `${vy}-morkt.png`), 'morkt')
  }
}
if (!process.argv[2] || BARA_R.includes('extra')) {
  for (const { namn, html, lage = 'ljust', bredd } of extraVyer()) {
    if (BARA_V && !BARA_V.includes(namn)) continue
    const ctx = await browser.newContext({ viewport: { width: bredd ?? 900, height: 600 }, deviceScaleFactor: 2, colorScheme: lage === 'ljust' ? 'light' : 'dark', locale: 'sv-SE' })
    const p = await ctx.newPage()
    const fil = join(TMP, `${namn.replace('/', '-')}.html`)
    writeFileSync(fil, html)
    await p.goto(`file://${fil}`)
    await p.evaluate(() => document.fonts.ready)
    await p.waitForTimeout(60)
    await p.screenshot({ path: join(MAPP, `${namn}.png`), fullPage: true })
    await ctx.close()
    console.log('bild', `${namn}.png`)
  }
}
await browser.close()
