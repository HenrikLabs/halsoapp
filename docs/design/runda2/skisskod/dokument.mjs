// Samlar README och alla bilder i designrunda 2 i en PDF som kan ges till en AI-assistent.
// Långa skärmdumpar delas upp skärm för skärm, före och efter sida vid sida.
// Kör: SKISS_PAKET=<mapp med node_modules> node docs/design/runda2/skisskod/dokument.mjs
// Kräver paketet marked i SKISS_PAKET och Playwright. Inget av det ingår i appen.
import { readFileSync, readdirSync, writeFileSync, mkdtempSync } from 'node:fs'
import { join, dirname, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const { chromium } = require('playwright')
const HAR = dirname(fileURLToPath(import.meta.url))
const MAPP = resolve(HAR, '..')
const ROT = resolve(MAPP, '../../..')
const NM = process.env.SKISS_PAKET ?? join(HAR, 'paket/node_modules')
const { marked } = require(join(NM, 'marked'))
const UT = resolve(process.argv[2] ?? join(MAPP, 'designrunda-2.pdf'))

/** Bildens storlek i CSS-punkter (bilderna är tagna med skala 2). */
function storlek(fil) {
  const b = readFileSync(join(MAPP, fil))
  return { b: b.readUInt32BE(16) / 2, h: b.readUInt32BE(20) / 2 }
}
const DEL = 800 // ungefärlig höjd på en del, i CSS-punkter (en skärm är 835 ovanför menyn)

/** En bild uppdelad i lika stora delar, ungefär en skärm var. Varje del är en beskuren vy av samma bild. */
function delar(fil) {
  const { b, h } = storlek(fil)
  const antal = Math.max(1, Math.round(h / DEL))
  const steg = Math.ceil(h / antal)
  return Array.from({ length: antal }, (_, i) => ({ fil, b, top: i * steg, hojd: Math.min(steg, h - i * steg), i, antal }))
}

/** Bilder sida vid sida, rad för rad: rad k visar skärm k av varje bild. */
function bildrader(bilder) {
  const kolumner = bilder.map(({ fil, alt }) => ({ alt, delar: delar(fil) }))
  const rader = Math.max(...kolumner.map((k) => k.delar.length))
  const n = kolumner.length
  let html = `<div class="par n${n}">`
  html += `<div class="rad rubriker">${kolumner.map((k) => `<div class="kol"><b>${k.alt}</b></div>`).join('')}</div>`
  for (let r = 0; r < rader; r++) {
    html += `<div class="rad">${kolumner
      .map(({ delar: d }) => {
        const del = d[r]
        if (!del) return '<div class="kol tom"></div>'
        return `<div class="kol"><div class="del" style="aspect-ratio:${del.b} / ${del.hojd}"><img src="file://${join(MAPP, del.fil)}" style="top:${(-del.top / del.hojd) * 100}%;height:${(storlek(del.fil).h / del.hojd) * 100}%"></div>${del.antal > 1 ? `<div class="skarm">del ${del.i + 1} av ${del.antal}</div>` : ''}</div>`
      })
      .join('')}</div>`
  }
  return html + '</div>'
}

/* ---------- README → HTML, med bildtabellerna ersatta ---------- */
const BILD = /!\[([^\]]*)\]\(([^)]+)\)/g
const anvanda = new Set()
const rader = readFileSync(join(MAPP, 'README.md'), 'utf8').split('\n')
const delarMd = []
let i = 0
while (i < rader.length) {
  const r = rader[i]
  if (r.startsWith('|') && r.includes('![')) {
    // En bildtabell: huvudrad ovanför (med kolumnnamn) och skiljerad har redan lagts till – ta bort dem.
    let huvud = null
    if (delarMd.length >= 2 && /^\|[-| ]+\|$/.test(delarMd.at(-1).trim())) {
      delarMd.pop()
      huvud = delarMd.pop().split('|').slice(1, -1).map((s) => s.trim())
    }
    while (i < rader.length && rader[i].startsWith('|') && rader[i].includes('![')) {
      const bilder = [...rader[i].matchAll(BILD)].map((m, k) => ({ alt: huvud?.[k] || m[1], fil: m[2] }))
      bilder.forEach((b) => anvanda.add(b.fil))
      delarMd.push(`\n<!--BILDER:${JSON.stringify(bilder)}-->\n`)
      i++
    }
    continue
  }
  if (r.includes('![')) {
    const bilder = [...r.matchAll(BILD)].map((m) => ({ alt: m[1], fil: m[2] }))
    bilder.forEach((b) => anvanda.add(b.fil))
    delarMd.push(r.replace(BILD, '').replace(/:\s*$/, ':'), `\n<!--BILDER:${JSON.stringify(bilder)}-->\n`)
    i++
    continue
  }
  delarMd.push(r)
  i++
}
// Länkar till bilder i texten pekar på bilagan i stället.
let md = delarMd.join('\n').replace(/\[([^\]]+)\]\(((?:fore|efter)\/[^)]+\.png)\)/g, (_, t) => `*${t}* (se bilagan)`)
// Rubriken och innehållsförteckningen ersätts av inledningen nedan.
md = md.replace(/^# .*\n/, '').replace(/## Innehåll[\s\S]*?\n---\n/, '')
let html = marked.parse(md).replace(/<!--BILDER:(.*?)-->/g, (_, j) => bildrader(JSON.parse(j)))

// Bilaga: alla skärmdumpar av nuvarande vyer som inte redan visats.
const NAMN = {
  'idag-fore': 'Idag före morgonregistreringen', registrering: 'Morgonregistreringen', maltidsblad: 'Bladet för en måltid', 'extra-blad': 'Bladet för Extra',
  taggblad: 'Bladet för Markera dag', koklage: 'Kokläget', kyl: 'Kyl och frys', 'vecka-dag': 'Vecka, rullad till i dag',
  'sondag-2': 'Söndagsgenomgången, steg 2', 'sondag-4': 'Söndagsgenomgången, steg 4', 'sondag-5': 'Söndagsgenomgången, steg 5',
  'installningar-mat': 'Inställningar → Mat', 'installningar-inkop': 'Inställningar → Inköp',
}
const ovriga = readdirSync(join(MAPP, 'fore')).filter((f) => f.endsWith('.png')).map((f) => `fore/${f}`).filter((f) => !anvanda.has(f))
const bilaga = ovriga.map((f) => {
  const n = f.slice(5, -4)
  return { alt: `${NAMN[n] ?? n} (i dag)`, fil: f }
})
let bilagaHtml = '<h2 class="ny-sida">Bilaga: övriga skärmdumpar av appen i dag</h2><p>Bladen och vyerna som nämns i texten men inte visas ovan. Alla med samma påhittade data.</p>'
for (let k = 0; k < bilaga.length; k += 2) bilagaHtml += bildrader(bilaga.slice(k, k + 2))

const inledning = `
<h1>Stadig – designrunda 2: struktur och hierarki</h1>
<p class="ingress">Granskning av appens nuvarande vyer, ett första förslag och reviderade skisser i ljust och mörkt läge.</p>
<div class="ruta">
<p><b>Om dokumentet.</b> Stadig är en personlig mobilapp (PWA för Android, på svenska) för kost, matlagning, träning och hälsa. Färger och typsnitt är redan bestämda. Den här rundan handlar om <b>vad som visas var, i vilken ordning och i vilken form</b>, eftersom vyerna upplevs som väggar av text. Inget i appen är ändrat ännu.</p>
<p><b>Två versioner.</b> Avsnitt 2–6 är den <b>reviderade</b> versionen efter ägarens svar och rättningar (A–H) och UI-förbättringar (1–8). Avsnitt 7–10 är det <b>första förslaget</b> med granskningen av appen i dag. Där de skiljer sig gäller revideringen.</p>
<p><b>Så läser du bilderna.</b> <i>I dag</i> och <i>Före</i> är skärmdumpar av den riktiga appen. <i>Reviderat, ljust</i> och <i>Reviderat, mörkt</i> är skisser med appens egna färger och typsnitt plus de tokenändringar som föreslås i 2.4. <i>Första förslaget</i> är den tidigare skissen. Långa sidor är uppdelade i delar på ungefär en skärm var, sida vid sida: del 1 bredvid del 1, och så vidare. Den rosa streckade linjen visar var första skärmen slutar. All data är påhittad.</p>
<p><b>Principerna för rundan.</b> 1) Ett tydligt huvudbudskap överst, med stort nyckeltal bara där det finns ett verkligt nyckeltal. 2) Visa i stället för att skriva: nyckeltal, små grafer och mätare i stället för meningar. 3) Lager av detaljer: sammanfattningen syns direkt, detaljer nås med ett tryck. 4) Tydliga avsnitt med samma form i alla flikar. 5) Mindre per skärm. 6) En knapp ”+ Lägg till” på Idag och i Vecka som öppnar ett bottenark (Extra, Alkohol, Mellanmål, Aktivitet, Markera dag).</p>
<p><b>Designregler som gäller.</b> Neutral och saklig ton, inga värdeladdade färger på data (aldrig grönt eller rött för vikt eller intag), inga streaks, värdestatus syns (≈ = uppskattat), saknat värde är okänt och aldrig 0, en accentfärg (gran-grön) bara för handlingar, pillerform bara för det som går att trycka på, minst 48 dp träffyta.</p>
</div>`

const STIL = `
@font-face{font-family:Inter;src:url('file://${join(ROT, 'src/stil/typsnitt/inter-latin.woff2')}') format('woff2');font-weight:100 900}
@page{size:A4;margin:14mm 14mm 16mm}
body{font-family:Inter,sans-serif;font-size:10pt;line-height:1.45;color:#1b1d1a}
h1{font-size:22pt;margin:0 0 4pt;letter-spacing:-0.01em}
.ingress{font-size:12pt;color:#5c5f58;margin-top:0}
h2{font-size:15pt;margin:18pt 0 6pt;break-after:avoid}
h3{font-size:12.5pt;margin:16pt 0 6pt;break-after:avoid;break-before:page}
h2+h3{break-before:auto}
.ny-sida{break-before:page}
p,li{orphans:3;widows:3}
ul,ol{padding-left:16pt}
table{border-collapse:collapse;width:100%;margin:6pt 0;font-size:9pt;break-inside:avoid}
th,td{border:1px solid #dcd9d1;padding:4pt 6pt;text-align:left;vertical-align:top}
th{background:#eae8e2}
code{font-size:8.5pt;background:#eae8e2;padding:0 3px;border-radius:3px}
pre{background:#eae8e2;padding:6pt;border-radius:6px;white-space:pre-wrap;font-size:8.5pt}
hr{border:0;border-top:1px solid #dcd9d1;margin:12pt 0}
.ruta{background:#f4f3ef;border:1px solid #dcd9d1;border-radius:10px;padding:4pt 12pt;margin:10pt 0}
.par{margin:8pt 0 10pt}
.par .rad{display:flex;gap:10mm;justify-content:center;break-inside:avoid;margin-bottom:6pt}
.par .rubriker{break-after:avoid;margin-bottom:3pt}
.par .kol{width:62mm}
.par.n3 .kol{width:54mm}.par.n3 .rad{gap:5mm}
.par.n1 .kol{width:62mm}
.par .rubriker .kol{font-size:10.5pt}
.del{position:relative;overflow:hidden;width:100%;border:1px solid #c4c1b8;border-radius:6px;background:#f4f3ef}
.del img{position:absolute;left:0;width:100%}
.skarm{font-size:8pt;color:#5c5f58;margin-top:2pt}
`

const TMP = mkdtempSync(join(tmpdir(), 'dokument-'))
const fil = join(TMP, 'dokument.html')
writeFileSync(fil, `<!doctype html><html lang="sv"><head><meta charset="utf-8"><style>${STIL}</style></head><body>${inledning}${html}${bilagaHtml}</body></html>`)
const browser = await chromium.launch()
const p = await browser.newPage()
await p.goto(`file://${fil}`)
await p.waitForLoadState('load')
await p.evaluate(() => document.fonts.ready)
await p.pdf({
  path: UT, format: 'A4', printBackground: true, preferCSSPageSize: true,
  displayHeaderFooter: true, headerTemplate: '<span></span>',
  footerTemplate: '<div style="font:8px sans-serif;color:#85887f;width:100%;text-align:center">Stadig · designrunda 2 · sida <span class="pageNumber"></span> av <span class="totalPages"></span></div>',
})
await browser.close()
console.log(UT)
