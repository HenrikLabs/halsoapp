// Översiktsbilder: en per riktning och läge (Idag, Recept, Vecka bredvid varandra).
import { writeFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'
import { RIKTNINGAR } from './riktningar.mjs'
const require = createRequire(import.meta.url)
const { chromium } = require('playwright')
const HAR = dirname(fileURLToPath(import.meta.url))
const IN = process.argv[2]
const UT = process.argv[3] ?? IN
const SKALA = Number(process.argv[4] ?? 1)

const browser = await chromium.launch()
const sida = await browser.newPage({ viewport: { width: 1780, height: 1000 }, deviceScaleFactor: SKALA })
for (const r of Object.values(RIKTNINGAR)) {
  for (const lage of ['ljust', 'morkt']) {
    const bg = r[lage].bg
    const fg = r[lage].textSvag
    const bilder = ['idag', 'recept', 'vecka', 'vecka-idag']
      .map((v) => `<figure><img src="file://${join(IN, `${r.kort}-${v}-${lage}.png`)}"><figcaption>${{ idag: 'Idag', recept: 'Recept', vecka: 'Vecka', 'vecka-idag': 'Vecka, rullad till i dag' }[v]}</figcaption></figure>`)
      .join('')
    const html = `<!doctype html><html><head><meta charset="utf-8"><style>
      body{margin:0;background:${lage === 'ljust' ? '#d9d9d6' : '#2a2a2a'};font:500 22px system-ui,sans-serif;color:${lage === 'ljust' ? '#333' : '#ccc'}}
      main{display:flex;gap:28px;padding:28px 28px 20px;width:max-content}
      figure{margin:0;text-align:center}
      img{width:412px;height:915px;display:block;border-radius:28px;box-shadow:0 0 0 1px rgba(0,0,0,.15)}
      figcaption{margin-top:12px}
    </style></head><body><main>${bilder}</main></body></html>`
    const fil = join(HAR, 'html', `oversikt-${r.kort}-${lage}.html`)
    writeFileSync(fil, html)
    await sida.goto(`file://${fil}`)
    await sida.screenshot({ path: join(UT, `${r.kort}-oversikt-${lage}.png`), fullPage: true })
  }
}
await browser.close()
