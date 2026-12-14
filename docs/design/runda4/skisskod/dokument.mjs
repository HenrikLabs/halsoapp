// Samlar README och alla bilder i designrunda 4 i en PDF. Ljust och mörkt läge står sida vid sida, skärm för skärm.
// Kör: SKISS_PAKET=<mapp med node_modules> node docs/design/runda4/skisskod/dokument.mjs
// Kräver paketet marked i SKISS_PAKET och Playwright. Inget av det ingår i appen.
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { createRequire } from 'node:module'
import { MAPP, ROT, NM } from './grund.mjs'

const require = createRequire(import.meta.url)
const { chromium } = require('playwright')
const { marked } = require(join(NM, 'marked'))
const UT = process.argv[2] ?? join(MAPP, 'designrunda-4.pdf')

/** Bildens storlek i CSS-punkter (bilderna är tagna med skala 2). */
function storlek(fil) {
  const b = readFileSync(join(MAPP, fil))
  return { b: b.readUInt32BE(16) / 2, h: b.readUInt32BE(20) / 2 }
}
const DEL = 800 // ungefärlig höjd på en del (en skärm är 835 ovanför menyn)

function delar(fil) {
  const { b, h } = storlek(fil)
  const antal = Math.max(1, Math.round(h / DEL))
  const steg = Math.ceil(h / antal)
  return Array.from({ length: antal }, (_, i) => ({ fil, b, top: i * steg, hojd: Math.min(steg, h - i * steg), i, antal }))
}

function bildrader(bilder) {
  // Breda bilder (färger, gemensamt, illustrationer) visas hela, en per rad.
  if (storlek(bilder[0].fil).b > 600) return bilder.map(({ fil, alt }) => `<figure class="bred"><img src="file://${join(MAPP, fil)}"><figcaption>${alt}</figcaption></figure>`).join('')
  const kolumner = bilder.map(({ fil, alt }) => ({ alt, delar: delar(fil) }))
  const rader = Math.max(...kolumner.map((k) => k.delar.length))
  let html = `<div class="par n${kolumner.length}"><div class="rad rubriker">${kolumner.map((k) => `<div class="kol"><b>${k.alt}</b></div>`).join('')}</div>`
  for (let r = 0; r < rader; r++) {
    html += `<div class="rad">${kolumner.map(({ delar: d }) => {
      const del = d[r]
      if (!del) return '<div class="kol tom"></div>'
      return `<div class="kol"><div class="del" style="aspect-ratio:${del.b} / ${del.hojd}"><img src="file://${join(MAPP, del.fil)}" style="top:${(-del.top / del.hojd) * 100}%;height:${(storlek(del.fil).h / del.hojd) * 100}%"></div>${del.antal > 1 ? `<div class="skarm">del ${del.i + 1} av ${del.antal}</div>` : ''}</div>`
    }).join('')}</div>`
  }
  return html + '</div>'
}

/* ---------- README → HTML, med bildtabeller och bilder ersatta ---------- */
const BILD = /!\[([^\]]*)\]\(([^)]+)\)/g
const rader = readFileSync(join(MAPP, 'README.md'), 'utf8').split('\n')
const ut = []
for (let i = 0; i < rader.length; i++) {
  const r = rader[i]
  if (r.startsWith('|') && r.includes('![')) {
    let huvud = null
    if (ut.length >= 2 && /^\|[-| ]+\|$/.test(ut.at(-1).trim())) {
      ut.pop()
      huvud = ut.pop().split('|').slice(1, -1).map((s) => s.trim())
    }
    const bilder = [...r.matchAll(BILD)].map((m, k) => ({ alt: huvud?.[k] || m[1], fil: m[2] }))
    ut.push(`\n<!--BILDER:${JSON.stringify(bilder)}-->\n`)
    continue
  }
  if (r.trim().startsWith('![')) {
    ut.push(`\n<!--BILDER:${JSON.stringify([...r.matchAll(BILD)].map((m) => ({ alt: m[1], fil: m[2] })))}-->\n`)
    continue
  }
  ut.push(r)
}
let md = ut.join('\n').replace(/^# .*\n/, '').replace(/## Innehåll[\s\S]*?\n---\n/, '')
md = md.replace(/\[`designrunda-4\.pdf`\]\(designrunda-4\.pdf\)/, 'den här PDF:en')
const html = marked.parse(md).replace(/<!--BILDER:(.*?)-->/g, (_, j) => bildrader(JSON.parse(j)))

const inledning = `<h1>Stadig – designrunda 4: ett samlat koncept</h1>
<p class="ingress">En app med två lägen men en identitet: data och vardag i B:s anda, mat i C:s anda, på en gemensam grund.</p>
<div class="ruta">
<p><b>Om dokumentet.</b> Stadig är en personlig mobilapp (PWA för Android, på svenska) för kost, matlagning, träning och hälsa. Designrunda 3 visade tre riktningar för utseendet. Ägaren valde B (Bento och karaktär) för Idag, Vecka och Insikter och C (Matglädje) för recepten. Den här rundan slår ihop dem till ett koncept. Strukturen från designrunda 2 ligger fast: samma vyer, ordning, byggstenar och funktioner. Inget i appen är ändrat.</p>
<p><b>Så läser du bilderna.</b> Ljust läge till vänster, mörkt till höger. Långa sidor är uppdelade i delar på ungefär en skärm. Den rosa streckade linjen visar var första skärmen slutar. All data är påhittad. Matbilderna är ritade platshållare för egna foton.</p>
<p><b>Regler som gäller.</b> Ingen röd eller grön värdering av data, värdestatus syns (≈ = uppskattat, ring = planerat), högst en fylld knapp per vy, minst 48 dp träffyta, kontrast 4,5:1 för text och 3:1 för grafik, allt fungerar offline.</p>
</div>`

const STIL = `
@font-face{font-family:Inter;src:url('file://${join(ROT, 'src/stil/typsnitt/inter-latin.woff2')}') format('woff2');font-weight:100 900}
@page{size:A4;margin:14mm 12mm 16mm}
body{font-family:Inter,sans-serif;font-size:10pt;line-height:1.45;color:#1b1d1a}
h1{font-size:22pt;margin:0 0 4pt;letter-spacing:-0.01em}
.ingress{font-size:12pt;color:#5c5f58;margin-top:0}
h2{font-size:15pt;margin:18pt 0 6pt;break-after:avoid;break-before:page}
h3{font-size:12.5pt;margin:14pt 0 6pt;break-after:avoid}
h2+h3{break-before:auto}
p,li{orphans:3;widows:3}
ul,ol{padding-left:16pt}
table{border-collapse:collapse;width:100%;margin:6pt 0;font-size:8.5pt;break-inside:avoid}
th,td{border:1px solid #dcd9d1;padding:3pt 5pt;text-align:left;vertical-align:top}
th{background:#eae8e2}
code{font-size:8pt;background:#eae8e2;padding:0 3px;border-radius:3px}
pre{background:#eae8e2;padding:6pt;border-radius:6px;white-space:pre-wrap;font-size:8.5pt}
hr{display:none}
.ruta{background:#f4f3ef;border:1px solid #dcd9d1;border-radius:10px;padding:4pt 12pt;margin:10pt 0}
.par{margin:6pt 0 10pt}
.par .rad{display:flex;gap:5mm;justify-content:center;break-inside:avoid;margin-bottom:5pt}
.par .rubriker{break-after:avoid;margin-bottom:3pt}
.par .kol{width:62mm}
.par.n3 .kol{width:56mm}
.par .rubriker .kol{font-size:10pt}
.del{position:relative;overflow:hidden;width:100%;border:1px solid #c4c1b8;border-radius:6px;background:#f4f3ef}
.del img{position:absolute;left:0;width:100%}
.skarm{font-size:8pt;color:#5c5f58;margin-top:2pt}
figure.bred{margin:8pt 0;break-inside:avoid}
figure.bred img{width:100%;max-height:250mm;object-fit:contain;border:1px solid #dcd9d1;border-radius:6px}
figure.bred figcaption{font-size:8pt;color:#5c5f58}
`

const TMP = mkdtempSync(join(tmpdir(), 'dokument3-'))
const fil = join(TMP, 'dokument.html')
writeFileSync(fil, `<!doctype html><html lang="sv"><head><meta charset="utf-8"><style>${STIL}</style></head><body>${inledning}${html}</body></html>`)
const browser = await chromium.launch()
const p = await browser.newPage()
await p.goto(`file://${fil}`)
await p.waitForLoadState('load')
await p.evaluate(() => document.fonts.ready)
await p.pdf({
  path: UT, format: 'A4', printBackground: true, preferCSSPageSize: true,
  displayHeaderFooter: true, headerTemplate: '<span></span>',
  footerTemplate: '<div style="font:8px sans-serif;color:#85887f;width:100%;text-align:center">Stadig · designrunda 4 · sida <span class="pageNumber"></span> av <span class="totalPages"></span></div>',
})
await browser.close()
console.log(UT)
