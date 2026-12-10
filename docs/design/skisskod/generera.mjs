// Skisser av tre visuella riktningar för Stadig. Statisk HTML, all data påhittad.
// Kör: node generera.mjs <utmapp>
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'
import { RIKTNINGAR } from './riktningar.mjs'

const require = createRequire(import.meta.url)
const { chromium } = require('playwright')
const HAR = dirname(fileURLToPath(import.meta.url))
const NM = process.env.SKISS_PAKET ?? join(HAR, 'paket/node_modules')
const UT = process.argv[2] ?? join(HAR, 'ut')
mkdirSync(UT, { recursive: true })

// ---------- Ikoner ----------
const MATERIAL = {
  idag: 'today', vecka: 'calendar_view_week', handla: 'shopping_basket', recept: 'menu_book', utveckling: 'monitoring',
  installningar: 'settings', pil: 'chevron_right', vanster: 'chevron_left', tillbaka: 'arrow_back', bock: 'check',
  plus: 'add', hjarta: 'favorite', stjarna: 'star', tid: 'schedule', frys: 'ac_unit', ugn: 'oven_gen', mer: 'more_vert',
  laga: 'skillet', rapport: 'edit_note', kopia: 'cloud_upload', minus: 'remove',
}
const PHOSPHOR = {
  idag: 'sun', vecka: 'calendar-dots', handla: 'basket', recept: 'book-open-text', utveckling: 'chart-line-up',
  installningar: 'gear', pil: 'caret-right', vanster: 'caret-left', tillbaka: 'arrow-left', bock: 'check',
  plus: 'plus', hjarta: 'heart', stjarna: 'star', tid: 'clock', frys: 'snowflake', ugn: 'oven', mer: 'dots-three-vertical',
  laga: 'cooking-pot', rapport: 'note-pencil', kopia: 'cloud-arrow-up', minus: 'minus',
}
function ikonFabrik(sort) {
  return (namn, { fylld = false, storlek = 24 } = {}) => {
    let svg
    if (sort === 'phosphor') {
      const n = PHOSPHOR[namn]
      svg = fylld
        ? readFileSync(join(NM, '@phosphor-icons/core/assets/fill', `${n}-fill.svg`), 'utf8')
        : readFileSync(join(NM, '@phosphor-icons/core/assets/regular', `${n}.svg`), 'utf8')
    } else {
      const stil = sort === 'material-rounded' ? 'rounded' : 'outlined'
      const n = MATERIAL[namn]
      svg = readFileSync(join(NM, '@material-symbols/svg-400', stil, `${n}${fylld ? '-fill' : ''}.svg`), 'utf8')
      svg = svg.replace('<svg ', '<svg fill="currentColor" ')
    }
    return svg
      .replace(/ width="\d+"/, '')
      .replace(/ height="\d+"/, '')
      .replace('<svg ', `<svg class="ikon" width="${storlek}" height="${storlek}" aria-hidden="true" `)
  }
}

// ---------- Typsnitt ----------
function typsnittCss(namn) {
  const f = (p) => `file://${join(NM, p)}`
  if (namn === 'Roboto')
    return [400, 500, 600, 700]
      .map((w) => `@font-face{font-family:'Roboto';font-weight:${w};src:url('${f(`@fontsource/roboto/files/roboto-latin-${w}-normal.woff2`)}') format('woff2')}`)
      .join('\n')
  if (namn === 'Inter')
    return `@font-face{font-family:'Inter';font-weight:100 900;src:url('${f('@fontsource-variable/inter/files/inter-latin-wght-normal.woff2')}') format('woff2')}`
  return `@font-face{font-family:'Figtree';font-weight:300 900;src:url('${f('@fontsource-variable/figtree/files/figtree-latin-wght-normal.woff2')}') format('woff2')}`
}

// ---------- Påhittad viktdata (14 dagar, två luckor) ----------
const VAGNINGAR = [85.4, null, 85.1, 85.3, 84.9, 85.2, null, 84.8, 84.7, 85.0, 84.6, 84.7, 84.4, 84.6]
function trend(vikter) {
  let t = null
  return vikter.map((v) => {
    if (v !== null) t = t === null ? v : t + 0.25 * (v - t)
    return t
  })
}
const TREND = trend(VAGNINGAR)
const dec = (x, n = 1) => x.toFixed(n).replace('.', ',').replace('-', '−')

function sparkline({ bredd, hojd, linje = 2.5, punkter = true }) {
  const alla = VAGNINGAR.filter((v) => v !== null).concat(TREND)
  const min = Math.min(...alla) - 0.15
  const max = Math.max(...alla) + 0.15
  const x = (i) => 4 + (i * (bredd - 8)) / (VAGNINGAR.length - 1)
  const y = (v) => 4 + ((max - v) * (hojd - 8)) / (max - min)
  const d = TREND.map((t, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(t).toFixed(1)}`).join(' ')
  const p = punkter
    ? VAGNINGAR.map((v, i) => (v === null ? '' : `<circle cx="${x(i).toFixed(1)}" cy="${y(v).toFixed(1)}" r="2.4" fill="var(--dataSvag)"/>`)).join('')
    : ''
  const sista = TREND.length - 1
  return `<svg class="spark" width="${bredd}" height="${hojd}" viewBox="0 0 ${bredd} ${hojd}" role="img" aria-label="Trend senaste 14 dagarna">
    ${p}<path d="${d}" fill="none" stroke="var(--data)" stroke-width="${linje}" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="${x(sista).toFixed(1)}" cy="${y(TREND[sista]).toFixed(1)}" r="4" fill="var(--data)" stroke="var(--ytaSpark)" stroke-width="2"/></svg>`
}

// ---------- Gemensam CSS ----------
function css(r, lage) {
  const t = r[lage]
  const R = r.radie
  const vars = Object.entries(t).map(([k, v]) => `--${k}:${v};`).join('')
  return `
${typsnittCss(r.typsnitt)}
:root{${vars}
  --r-liten:${R.liten}px;--r-falt:${R.falt}px;--r-grupp:${R.grupp}px;--r-inre:${R.inre}px;--r-knapp:${R.knapp}px;
  --rad:${r.tathet.rad}px;--sektion:${r.tathet.sektion}px;--marginal:${r.tathet.marginal}px;
  --typsnitt:'${r.typsnitt}',system-ui,sans-serif;--ytaSpark:var(--bg);
  color-scheme:${lage === 'ljust' ? 'light' : 'dark'};
}
*{box-sizing:border-box}
html,body{margin:0;height:100%}
body{background:var(--bg);color:var(--text);font-family:var(--typsnitt);font-size:16px;line-height:1.45;
  -webkit-font-smoothing:antialiased;overflow:hidden}
.siffror,.tal{font-variant-numeric:tabular-nums}
h1,h2,h3,p{margin:0}
.svag{color:var(--textSvag)}
.ikon{flex:none;display:block}
.telefon{position:relative;width:412px;height:915px;display:flex;flex-direction:column;background:var(--bg);overflow:hidden}
.status{height:32px;flex:none;display:flex;align-items:center;justify-content:space-between;padding:0 20px 0 24px;
  font:500 14px/1 'Roboto',system-ui,sans-serif;color:var(--text)}
.status .ind{display:flex;gap:6px;align-items:center}
.innehall{flex:1;overflow:hidden;padding:4px var(--marginal) 24px;position:relative}
.gest{height:18px;flex:none;display:grid;place-items:center;background:var(--nav)}
.gest i{width:108px;height:4px;border-radius:2px;background:var(--text);opacity:.55}

/* Toppfält */
.topp{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;padding:12px 0 0}
.topp h1{font-size:28px;line-height:1.2;font-weight:600;letter-spacing:-.01em}
.topp .under{color:var(--textSvag);font-size:14px;margin-top:4px}
.ikonknapp{width:48px;height:48px;margin:-6px -12px 0 0;display:grid;place-items:center;border-radius:50%;color:var(--textSvag)}
.tillbakarad{display:flex;align-items:center;gap:8px;height:48px;margin:4px 0 0 -12px;padding:0 12px;font-weight:500;color:var(--text);width:max-content;border-radius:var(--r-knapp)}

/* Sektioner */
.sektion{margin-top:var(--sektion)}
.rubrik{display:flex;align-items:center;justify-content:space-between;min-height:40px;margin-bottom:4px}
.rubrik h2{font-size:14px;font-weight:600;color:var(--textSvag);letter-spacing:.01em}
.rubrik .ikon{color:var(--textSvag)}

/* Rader */
.lista{list-style:none;margin:0;padding:0}
.rad{display:flex;align-items:center;gap:14px;min-height:var(--rad);padding:8px 0}
.rad .huvud{flex:1;min-width:0}
.rad .huvud small{display:block;font-size:13px;color:var(--textSvag);margin-top:1px}
.typ{width:64px;flex:none;color:var(--textSvag);font-size:14px}
.rad > .ikon:last-child{color:var(--textSvag)}

/* Statusmarkörer (ätet / planerat / okänt / tomt) */
.mk{width:14px;height:14px;flex:none;display:block;color:var(--textSvag)}
.mk-atet{color:var(--text)}
.planerat{color:var(--textSvag)}

/* Knappar */
.knapp{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:48px;padding:0 20px;border-radius:var(--r-knapp);font-weight:600;font-size:15px;border:0}
.knapp-primar{background:var(--accent);color:var(--paAccent)}
.knapp-tonal{background:var(--accentYta);color:var(--paAccentYta)}
.knapp-text{background:transparent;color:var(--accent);padding:0 12px}
.knapp-stor{min-height:56px;font-size:17px;width:100%}
.chip{display:inline-flex;align-items:center;gap:6px;height:32px;padding:0 12px;border-radius:var(--r-knapp);border:1px solid var(--linje);font-size:14px;color:var(--textSvag)}

/* Nyckeltal */
.stortal{font-size:56px;line-height:1;font-weight:600;letter-spacing:-.02em}
.stortal .enhet{font-size:20px;font-weight:500;color:var(--textSvag);letter-spacing:0;margin-left:4px}
.etikett{font-size:13px;font-weight:500;color:var(--textSvag);letter-spacing:.01em}

/* Navigering */
.nav{flex:none;height:80px;background:var(--nav);display:grid;grid-template-columns:repeat(5,1fr);padding:12px 0 16px}
.nav a{display:flex;flex-direction:column;align-items:center;gap:4px;color:var(--textSvag);font-size:12px;font-weight:500;text-decoration:none;white-space:nowrap}
.nav .pill{width:64px;height:32px;border-radius:16px;display:grid;place-items:center}
.nav .aktiv{color:var(--text);font-weight:700}
.nav .aktiv .pill{background:var(--accentYta);color:var(--paAccentYta)}

/* Krympt toppfält vid rullning */
.litentopp{position:absolute;top:0;left:0;right:0;z-index:2;height:64px;display:flex;align-items:center;justify-content:space-between;padding:0 var(--marginal);background:var(--ytaHog);font-size:18px;box-shadow:0 1px 0 var(--linje)}
.litentopp b{font-weight:600}
.rullat{margin-top:-120px}

/* Fast fot (recept) */
.fot{position:absolute;left:0;right:0;bottom:0;padding:12px var(--marginal) 12px;background:linear-gradient(to bottom,transparent, var(--bg) 22%)}
.fot-inre{display:flex;gap:10px}
`
}

// ---------- Riktningsspecifik CSS ----------
const EXTRA = {
  a: `
.grupp{background:var(--yta);border-radius:var(--r-grupp);overflow:hidden}
.grupp .rad{padding:8px 16px}
.grupp .rad + .rad{border-top:2px solid var(--bg)}
.hero{background:var(--ytaHog);border-radius:28px;padding:20px 20px 14px;--ytaSpark:var(--ytaHog)}
.registrerad{display:flex;align-items:center;gap:10px;min-height:48px;margin-top:10px;padding-top:10px;border-top:1px solid var(--linje);font-size:14px;color:var(--textSvag)}
.registrerad .bockrund{width:24px;height:24px;border-radius:50%;background:var(--accent);color:var(--paAccent);display:grid;place-items:center}
.dag{margin-top:16px}
.dag h3{font-size:15px;font-weight:600;margin:0 4px 8px;display:flex;justify-content:space-between;align-items:center}
.dag-idag .grupp{box-shadow:inset 0 0 0 2px var(--accent)}
.dag-idag h3 .idagmarke{background:var(--accent);color:var(--paAccent);font-size:12px;font-weight:600;padding:3px 10px;border-radius:999px}
.dagnaring{font-size:13px;color:var(--textSvag);margin:8px 4px 0}
.symbol{width:100%;height:132px;border-radius:28px;background:var(--ytaHog);display:grid;place-items:center;color:var(--textSvag);margin-top:4px}
.nyckeltal{display:grid;grid-template-columns:repeat(4,1fr);gap:4px;background:var(--yta);border-radius:var(--r-grupp);padding:14px 6px;margin-top:16px;text-align:center}
.nyckeltal b{display:block;font-size:20px;font-weight:600}
.nyckeltal span{font-size:12px;color:var(--textSvag)}
.stegare{display:flex;align-items:center;gap:4px;background:var(--yta);border-radius:999px;padding:2px}
.stegare button{width:44px;height:44px;border:0;border-radius:50%;background:var(--ytaHog);color:var(--text);display:grid;place-items:center}
.stegare output{min-width:28px;text-align:center;font-weight:600;font-size:18px}
`,
  b: `
.innehall{padding-top:0}
.litentopp{background:var(--bg);border-bottom:1px solid var(--linje)}
.rullat{margin-top:-60px}
.grupp{border-top:1px solid var(--linje)}
.grupp .rad{border-bottom:1px solid var(--linje)}
.rubrik h2{font-size:12px;text-transform:uppercase;letter-spacing:.08em;font-weight:600}
.topp h1{font-size:24px;font-weight:650;letter-spacing:-.02em}
.stortal{font-size:52px;font-weight:650;letter-spacing:-.035em}
.hero{padding:16px 0 12px;border-bottom:1px solid var(--linje)}
.hero-rad{display:flex;align-items:flex-end;justify-content:space-between;gap:12px}
.registrerad{display:flex;align-items:center;gap:8px;min-height:48px;font-size:14px;color:var(--textSvag);border-bottom:1px solid var(--linje)}
.registrerad .ikon{color:var(--accent)}
.knapp{font-size:14px}
.knapp-stor{font-size:16px;min-height:52px}
.nav{border-top:1px solid var(--linje);height:76px}
.nav .pill{width:56px;height:30px;border-radius:8px}
.nav .aktiv{color:var(--accent)}
.nav .aktiv .pill{background:var(--accentYta);color:var(--accent)}
.dag{margin-top:0}
.dag h3{font-size:13px;font-weight:600;text-transform:uppercase;letter-spacing:.06em;color:var(--textSvag);padding:14px 0 2px;display:flex;justify-content:space-between;align-items:center}
.dag-idag{background:var(--ytaHog);margin:0 calc(-1 * var(--marginal));padding:0 var(--marginal) 6px;border-left:3px solid var(--accent)}
.dag-idag h3{color:var(--paAccentYta)}
.dag-idag .grupp{border-top:0}
.dag .grupp .rad{min-height:44px;padding:4px 0}
.dag .grupp .rad:last-child{border-bottom:0}
.dag .grupp{border-top:0}
.dag + .dag{border-top:1px solid var(--linje)}
.dagnaring{font-size:12px;color:var(--textSvag);padding:0 0 10px 78px}
.symbolrad{display:flex;gap:16px;align-items:center;margin-top:8px}
.symbol{width:64px;height:64px;border-radius:var(--r-grupp);background:var(--ytaHog);display:grid;place-items:center;color:var(--textSvag);flex:none}
.nyckeltal{display:grid;grid-template-columns:repeat(4,1fr);border-top:1px solid var(--linje);border-bottom:1px solid var(--linje);margin-top:16px}
.nyckeltal div{padding:12px 0 10px;border-left:1px solid var(--linje);padding-left:12px}
.nyckeltal div:first-child{border-left:0;padding-left:0}
.nyckeltal b{display:block;font-size:19px;font-weight:650;letter-spacing:-.02em}
.nyckeltal span{font-size:12px;color:var(--textSvag)}
.stegare{display:flex;align-items:center;border:1px solid var(--linje);border-radius:var(--r-knapp)}
.stegare button{width:44px;height:44px;border:0;background:transparent;color:var(--text);display:grid;place-items:center}
.stegare output{min-width:32px;text-align:center;font-weight:650;font-size:17px;border-left:1px solid var(--linje);border-right:1px solid var(--linje);line-height:44px}
.chip{border-radius:8px}
`,
  c: `
.rullat{margin-top:-176px}
.topp h1{font-size:30px;font-weight:650;letter-spacing:-.015em}
.rubrik h2{font-size:18px;font-weight:650;color:var(--text);letter-spacing:-.005em}
.rubrik .ikon{color:var(--textSvag)}
.rad{font-size:17px}
.grupp .rad + .rad{margin-top:0}
.hero{background:var(--ytaHog);border-radius:var(--r-grupp);padding:22px 22px 16px;--ytaSpark:var(--ytaHog)}
.stortal{font-size:60px;font-weight:650}
.registrerad{display:flex;align-items:center;gap:10px;min-height:48px;margin-top:8px;font-size:15px;color:var(--textSvag)}
.registrerad .bockrund{width:26px;height:26px;border-radius:50%;background:var(--yta);color:var(--accent);display:grid;place-items:center}
.nav{height:84px}
.nav .pill{width:64px;height:32px}
.dag{margin-top:18px}
.dag h3{font-size:17px;font-weight:650;margin:0 0 2px;display:flex;justify-content:space-between;align-items:center;min-height:36px}
.dag-idag{background:var(--accentYta);border-radius:var(--r-grupp);padding:12px 16px 12px;margin:14px -8px 0}
.dag-idag h3,.dag-idag .rad,.dag-idag .typ,.dag-idag .dagnaring{color:var(--paAccentYta)}
.dag-idag .mk{color:var(--paAccentYta)}
.dag .rad{min-height:48px;padding:2px 0;font-size:16px}
.dagnaring{font-size:14px;color:var(--textSvag);margin-top:2px}
.symbol{width:100%;height:150px;border-radius:var(--r-grupp);background:var(--ytaHog);display:grid;place-items:center;color:var(--accent);margin-top:4px}
.nyckeltal{display:flex;justify-content:space-between;margin-top:20px}
.nyckeltal b{display:block;font-size:24px;font-weight:650}
.nyckeltal span{font-size:13px;color:var(--textSvag)}
.stegare{display:flex;align-items:center;gap:6px}
.stegare button{width:48px;height:48px;border:0;border-radius:50%;background:var(--ytaHog);color:var(--text);display:grid;place-items:center}
.stegare output{min-width:28px;text-align:center;font-weight:650;font-size:20px}
.knapp{font-size:16px}
`,
}

// ---------- Delar ----------
const MARKOR = {
  atet: '<circle cx="7" cy="7" r="5.5" fill="currentColor"/>',
  plan: '<circle cx="7" cy="7" r="5" fill="none" stroke="currentColor" stroke-width="2"/>',
  okant: '<circle cx="7" cy="7" r="5" fill="none" stroke="currentColor" stroke-width="1.75" stroke-dasharray="2.6 2.2"/>',
  tom: '<path d="M2.5 7h9" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
}
const mk = (s) => `<svg class="mk mk-${s}" viewBox="0 0 14 14" aria-hidden="true">${MARKOR[s]}</svg>`
function skal(r, lage, aktiv, kropp, fot = '') {
  const ik = ikonFabrik(r.ikoner)
  const flikar = [
    ['idag', 'Idag'], ['vecka', 'Vecka'], ['handla', 'Handla'], ['recept', 'Recept'], ['utveckling', 'Utveckling'],
  ]
  const nav = flikar
    .map(([k, n]) => `<a class="${k === aktiv ? 'aktiv' : ''}"><span class="pill">${ik(k, { fylld: k === aktiv })}</span>${n}</a>`)
    .join('')
  const batteri = `<svg width="22" height="12" viewBox="0 0 22 12"><rect x=".5" y=".5" width="19" height="11" rx="3" fill="none" stroke="currentColor"/><rect x="2" y="2" width="13" height="8" rx="1.5" fill="currentColor"/><rect x="20" y="4" width="1.5" height="4" rx=".75" fill="currentColor"/></svg>`
  const wifi = `<svg width="16" height="12" viewBox="0 0 16 12"><path d="M8 12 0 3.2A11.6 11.6 0 0 1 16 3.2Z" fill="currentColor"/></svg>`
  const signal = `<svg width="14" height="12" viewBox="0 0 14 12"><path d="M14 0v12H0Z" fill="currentColor"/></svg>`
  return `<!doctype html><html lang="sv"><head><meta charset="utf-8"><style>${css(r, lage)}${EXTRA[r.id]}</style></head>
<body class="r-${r.id}"><div class="telefon">
<div class="status"><span class="siffror">08:12</span><span class="ind">${wifi}${signal}${batteri}</span></div>
<div class="innehall">${kropp}${fot}</div>
<nav class="nav">${nav}</nav><div class="gest"><i></i></div>
</div></body></html>`
}

function idag(r, lage) {
  const ik = ikonFabrik(r.ikoner)
  const id = r.id
  const t = TREND.at(-1)
  const forandring = TREND.at(-1) - TREND.at(-8)
  const spark = id === 'b' ? sparkline({ bredd: 150, hojd: 56, linje: 2 }) : sparkline({ bredd: id === 'c' ? 330 : 332, hojd: id === 'c' ? 64 : 56 })

  const hero =
    id === 'b'
      ? `<section class="hero">
          <div class="etikett">Trendvikt</div>
          <div class="hero-rad">
            <div><div class="stortal tal">${dec(t)}<span class="enhet">kg</span></div>
            <div class="svag siffror" style="font-size:14px;margin-top:6px">${dec(forandring)} kg senaste veckan</div></div>
            ${spark}
          </div>
        </section>
        <div class="registrerad siffror">${ik('bock', { storlek: 20 })}<span style="flex:1">I morse <b style="color:var(--text);font-weight:600">${dec(VAGNINGAR.at(-1))} kg</b> · Steg i går <b style="color:var(--text);font-weight:600">7 420</b></span>${ik('pil', { storlek: 20 })}</div>`
      : `<section class="hero">
          <div class="etikett">Trendvikt</div>
          <div class="stortal tal" style="margin-top:6px">${dec(t)}<span class="enhet">kg</span></div>
          <div class="svag siffror" style="font-size:15px;margin:6px 0 12px">${dec(forandring)} kg senaste veckan · 14 dagar</div>
          ${spark}
          <div class="registrerad siffror"><span class="bockrund">${ik('bock', { storlek: 16 })}</span><span style="flex:1">I morse ${dec(VAGNINGAR.at(-1))} kg · Steg i går 7 420</span>${ik('pil', { storlek: 20 })}</div>
        </section>`

  const attGora = `<section class="sektion">
    <div class="rubrik"><h2>Att göra</h2></div>
    <ul class="lista grupp">
      <li class="rad">${mk('plan')}<span class="huvud">Ta fram chili con carne ur frysen till i morgon</span></li>
      <li class="rad">${mk('plan')}<span class="huvud">Laga kycklinggratäng i dag, 4 portioner</span>${ik('pil', { storlek: 20 })}</li>
    </ul></section>`

  const mat = `<section class="sektion">
    <div class="rubrik"><h2>Mat i dag</h2>${ik('pil', { storlek: 20 })}</div>
    <ul class="lista grupp">
      <li class="rad"><span class="typ">Frukost</span>${mk('atet')}<span class="huvud">Standardfrukost</span></li>
      <li class="rad"><span class="typ">Lunch</span>${mk('plan')}<span class="huvud planerat">Matsal, normal</span></li>
      <li class="rad"><span class="typ">Middag</span>${mk('plan')}<span class="huvud planerat">Kycklinggratäng</span></li>
    </ul>
    <p class="siffror svag" style="font-size:13px;margin:10px ${id === 'a' ? '4px' : '0'} 0">≈ 410 kcal · ≈ 24 g protein ätet · planerat ≈ 1 350 kcal</p>
  </section>`

  const kopia = `<section class="sektion" style="margin-top:${id === 'c' ? 20 : 16}px">
    <div class="rad" style="min-height:48px;font-size:14px;${id === 'b' ? 'border-top:1px solid var(--linje);' : ''}"><span style="color:var(--textSvag)">${ik('kopia', { storlek: 20 })}</span><span class="huvud svag">Senaste säkerhetskopia: 9 dagar sedan · <span style="color:var(--accent);font-weight:600">Spara nu</span></span></div>
  </section>`

  const topp = `<header class="topp"><div><h1>Onsdag 9 december</h1><p class="under siffror">Vecka 50 · Exempelprogram, v 6</p></div>
    <span class="ikonknapp" aria-label="Inställningar">${ik('installningar')}</span></header>`

  return skal(r, lage, 'idag', `${topp}<div style="margin-top:${id === 'b' ? 8 : 20}px">${hero}</div>${attGora}${mat}${kopia}`)
}

function recept(r, lage) {
  const ik = ikonFabrik(r.ikoner)
  const id = r.id
  const ingredienser = [
    ['600 g', 'kycklingfilé'], ['800 g', 'potatis'], ['400 g', 'broccoli'], ['1 st', 'gul lök'],
    ['2,5 dl', 'matlagningsgrädde'], ['1 dl', 'riven ost'], ['1 tsk', 'salt'], ['2 krm', 'svartpeppar'],
  ]
  const exempel = `<span style="display:inline-block;margin-right:8px;font-size:12px;font-weight:600;padding:2px 8px;border-radius:${id === 'b' ? 4 : 999}px;background:var(--ytaHog);color:var(--textSvag)">Exempel</span>`
  const titel = `<h1 style="font-size:${id === 'c' ? 28 : id === 'b' ? 22 : 26}px;line-height:1.2;font-weight:${id === 'a' ? 600 : 650};letter-spacing:-.015em">Kycklinggratäng med broccoli</h1>
    <p class="svag" style="font-size:14px;margin-top:6px">${exempel}Vardag · Ugnsrätt · Meal prep</p>`
  const betyg = `<div style="display:flex;align-items:center;gap:0;margin:${id === 'b' ? 4 : 8}px 0 0 -12px">
      <span style="width:48px;height:48px;display:grid;place-items:center;color:var(--accent)" aria-label="Favorit">${ik('hjarta', { fylld: true })}</span>
      <span style="width:1px;height:24px;background:var(--linje);margin:0 4px"></span>
      ${[1, 2, 3, 4, 5].map((n) => `<span style="width:40px;height:48px;display:grid;place-items:center;color:${n <= 4 ? 'var(--text)' : 'var(--textSvag)'}">${ik('stjarna', { fylld: n <= 4, storlek: 22 })}</span>`).join('')}
    </div>`
  const nyckel = `<div class="etikett" style="margin-top:${id === 'b' ? 14 : 18}px">Per portion · uppskattat</div><div class="nyckeltal siffror" style="margin-top:8px">
      <div><b>≈ 520</b><span>kcal</span></div><div><b>≈ 38 g</b><span>protein</span></div>
      <div><b>55 min</b><span>totalt</span></div><div><b>4</b><span>portioner</span></div></div>
    <p class="svag siffror" style="font-size:13px;margin-top:8px">Kolhydrater ≈ 34 g · fett ≈ 24 g · fiber ≈ 5 g</p>`
  const lista = `<section class="sektion">
      <div class="rubrik" style="min-height:52px"><h2>Ingredienser</h2>
      <div class="stegare siffror"><button aria-label="Färre portioner">${ik('minus', { storlek: 20 })}</button><output>4</output><button aria-label="Fler portioner">${ik('plus', { storlek: 20 })}</button></div></div>
      <ul class="lista ${id === 'b' ? 'grupp' : ''}" style="${id === 'a' ? 'background:var(--yta);border-radius:var(--r-grupp);padding:4px 16px' : ''}">
      ${ingredienser.map(([m, n]) => `<li class="rad siffror" style="min-height:${id === 'b' ? 42 : id === 'c' ? 46 : 44}px;padding:4px 0;${id === 'a' ? 'border-bottom:1px solid var(--bg)' : ''}"><span style="width:76px;flex:none;font-weight:600">${m}</span><span class="huvud">${n}</span></li>`).join('')}
      </ul></section>`

  const toppA = `<div class="tillbakarad">${ik('tillbaka')}Recept</div>`
  let kropp
  if (id === 'b') {
    kropp = `${toppA}<div class="symbolrad"><div class="symbol" role="img" aria-label="Ugnsrätt">${ik('ugn', { storlek: 32 })}</div><div>${titel}</div></div>${betyg}${nyckel}${lista}`
  } else {
    kropp = `${toppA}<div class="symbol" role="img" aria-label="Ugnsrätt">${ik('ugn', { storlek: id === 'c' ? 56 : 48 })}</div>
      <div style="margin-top:16px">${titel}</div>${betyg}${nyckel}${lista}`
  }
  const fot = `<div class="fot"><div class="fot-inre"><span class="knapp knapp-primar knapp-stor">${ik('laga', { fylld: id !== 'b', storlek: 22 })}Börja laga</span></div></div>`
  return skal(r, lage, 'recept', kropp, fot)
}

function veckaDagar(r) {
  const ik = ikonFabrik(r.ikoner)
  const id = r.id
  const rad = (typ, m, text, extra = '') =>
    `<li class="rad"><span class="typ">${typ}</span>${mk(m)}<span class="huvud ${m === 'plan' || m === 'tom' ? 'planerat' : ''}">${text}${extra}</span></li>`
  const dag = (rubrik, rader, naring, idag = false) => `<section class="dag ${idag ? 'dag-idag' : ''}">
      <h3><span>${rubrik}</span>${idag && id === 'a' ? '<span class="idagmarke">I dag</span>' : ''}</h3>
      <ul class="lista grupp">${rader.join('')}</ul>
      ${naring ? `<p class="dagnaring siffror">${naring}</p>` : ''}</section>`
  const tillagg = (s) => `<span class="svag"> · ${s}</span>`
  return {
    man: dag('Måndag 7 dec', [rad('Frukost', 'atet', 'Standardfrukost'), rad('Lunch', 'atet', 'Matsal, normal'), rad('Middag', 'atet', 'Chili con carne')], '≈ 1 820 kcal · ≈ 112 g protein'),
    tis: dag('Tisdag 8 dec', [rad('Frukost', 'atet', 'Standardfrukost'), rad('Lunch', 'atet', 'Matsal, lätt', tillagg('kycklinggryta')), rad('Middag', 'okant', 'Okänt')], '≈ 1 060 kcal · 1 måltid saknar näring'),
    ons: dag(`Onsdag 9 dec${id === 'a' ? '' : ' · i dag'}`, [
      `<li class="rad"><span class="typ">Laga</span><span style="width:14px;display:grid;place-items:center;${id === 'c' ? '' : 'color:var(--accent)'}">${ik('laga', { storlek: 18 })}</span><span class="huvud">Kycklinggratäng<small class="siffror">4 portioner · 3 middagar + 1 i frysen</small></span>${ik('pil', { storlek: 20 })}</li>`,
      rad('Frukost', 'atet', 'Standardfrukost'), rad('Lunch', 'plan', 'Matsal, normal'), rad('Middag', 'plan', 'Kycklinggratäng'),
    ], '≈ 410 kcal · planerat ≈ 1 350 kcal', true),
    tor: dag('Torsdag 10 dec', [rad('Frukost', 'plan', 'Standardfrukost'), rad('Lunch', 'plan', 'Matsal, normal'), rad('Middag', 'plan', 'Kycklinggratäng')], 'planerat ≈ 1 760 kcal'),
    fre: dag('Fredag 11 dec', [rad('Frukost', 'plan', 'Standardfrukost'), rad('Lunch', 'plan', 'Matsal, normal'), rad('Middag', 'tom', 'Inget planerat')], 'planerat ≈ 1 080 kcal'),
  }
}

function vecka(r, lage) {
  const ik = ikonFabrik(r.ikoner)
  const id = r.id
  const d = veckaDagar(r)
  const topp = `<header class="topp"><div><h1>Vecka 50</h1><p class="under siffror">7 dec – 13 dec</p></div>
     <span class="knapp knapp-tonal" style="min-height:40px;padding:0 16px 0 12px;margin-top:2px">${ik('plus', { storlek: 20 })}Planera</span></header>`
  const byte = `<div style="display:flex;justify-content:space-between;margin:${id === 'b' ? 4 : 10}px -12px 0">
      <span class="knapp knapp-text">${ik('vanster', { storlek: 20 })}Förra</span><span class="knapp knapp-text">Nästa${ik('pil', { storlek: 20 })}</span></div>`
  const oversikt = `<ul class="lista grupp" style="margin-top:${id === 'b' ? 4 : 8}px">
      <li class="rad" style="min-height:52px">${ik('rapport', { storlek: 22 })}<span class="huvud">Veckorapport<small>Till coachen</small></span>${ik('pil', { storlek: 20 })}</li>
      <li class="rad" style="min-height:52px">${ik('frys', { storlek: 22 })}<span class="huvud">Kyl och frys<small class="siffror">2 lediga i kylen, 1 i frysen</small></span>${ik('pil', { storlek: 20 })}</li>
    </ul>
    <p class="svag siffror" style="font-size:13px;margin:10px ${id === 'a' ? '4px' : '0'} 0">≈ 3 290 kcal ätet · 1 måltid saknar näring · planerat ≈ 6 920 kcal</p>`
  return skal(r, lage, 'vecka', `${topp}${byte}${oversikt}<div style="margin-top:${id === 'b' ? 12 : 8}px">${d.man}${d.tis}</div>`)
}

// Vecka rullad ner till i dag: toppfältet har krympt till en rad (Material-mönstret för rullning).
function veckaIdag(r, lage) {
  const ik = ikonFabrik(r.ikoner)
  const id = r.id
  const d = veckaDagar(r)
  const fast = `<div class="litentopp"><div><b>Vecka 50</b><span class="svag siffror"> · 7–13 dec</span></div>
     <span class="knapp knapp-tonal" style="min-height:40px;padding:0 16px 0 12px">${ik('plus', { storlek: 20 })}Planera</span></div>`
  return skal(r, lage, 'vecka', `${fast}<div class="rullat">${d.tis}${d.ons}${d.tor}${d.fre}</div>`)
}

// ---------- Kör ----------
const VYER = { idag, recept, vecka, 'vecka-idag': veckaIdag }
const browser = await chromium.launch()
const sida = await browser.newPage({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 2 })
for (const [id, r0] of Object.entries(RIKTNINGAR)) {
  const r = { ...r0, id }
  for (const lage of ['ljust', 'morkt']) {
    for (const [vy, f] of Object.entries(VYER)) {
      const fil = join(HAR, 'html', `${id}-${vy}-${lage}.html`)
      mkdirSync(dirname(fil), { recursive: true })
      writeFileSync(fil, f(r, lage))
      await sida.goto(`file://${fil}`)
      await sida.evaluate(() => document.fonts.ready)
      await sida.screenshot({ path: join(UT, `${r.kort}-${vy}-${lage}.png`) })
    }
  }
}
await browser.close()
console.log('klart')
