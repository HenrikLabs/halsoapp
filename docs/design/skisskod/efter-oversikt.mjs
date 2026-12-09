// Översiktsbilder av appen efter designfasen: Idag, registreringen, Vecka, Handla, Recept, kokläget och Utveckling.
// Kör efter skarmdumpar.mjs: node docs/design/skisskod/efter-oversikt.mjs docs/design/efter
import { createRequire } from 'node:module'
import { resolve, join } from 'node:path'
import { writeFileSync, mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
const require = createRequire(import.meta.url)
const { chromium } = require('playwright')
const MAPP = resolve(process.argv[2] ?? 'docs/design/efter')
const VYER = [
  ['idag', 'Idag'],
  ['registrering', 'Morgonregistreringen'],
  ['vecka', 'Vecka'],
  ['handla', 'Handla'],
  ['recept', 'Recept'],
  ['koklage', 'Kokläget'],
  ['utveckling', 'Utveckling'],
]
const TMP = mkdtempSync(join(tmpdir(), 'oversikt-'))
const browser = await chromium.launch()
const sida = await browser.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 })
for (const lage of ['ljust', 'morkt']) {
  const figurer = VYER.map(([fil, namn]) => `<figure><img src="file://${join(MAPP, `${fil}-${lage}.png`)}"><figcaption>${namn}</figcaption></figure>`).join('')
  const ljust = lage === 'ljust'
  const fil = join(TMP, `${lage}.html`)
  writeFileSync(fil, `<!doctype html><meta charset="utf-8"><style>
    body{margin:0;background:${ljust ? '#e4e2dc' : '#0b0c0b'};font:500 20px system-ui,sans-serif;color:${ljust ? '#45473f' : '#b9bcb5'}}
    main{display:grid;grid-template-columns:repeat(4,412px);gap:28px;padding:28px;width:max-content}
    figure{margin:0;text-align:center} figcaption{margin-top:10px}
    img{width:412px;height:915px;display:block;border-radius:28px;box-shadow:0 0 0 1px rgba(0,0,0,.18)}
  </style><main>${figurer}</main>`)
  await sida.goto(`file://${fil}`)
  await sida.waitForLoadState('load')
  await sida.screenshot({ path: join(MAPP, `oversikt-${lage}.png`), fullPage: true })
}
await browser.close()
console.log('klart')
