// Gemensamt för skisserna i designrunda 3: sökvägar, ikoner, typsnitt, påhittad data, grafer och sidmall.
// Bygger på byggstenarna från designrunda 2 (../../runda2/skisskod). Statisk HTML, all data påhittad.
import { join, dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { skapaIkoner } from '../../runda2/skisskod/komponenter.mjs'
import { STIL as R2STIL } from '../../runda2/skisskod/reviderad-komponenter.mjs'

export const HAR = dirname(fileURLToPath(import.meta.url))
export const MAPP = resolve(HAR, '..')
export const ROT = resolve(HAR, '../../../..')
export const NM = process.env.SKISS_PAKET ?? join(HAR, 'paket/node_modules')
export const TOKENS = `file://${join(ROT, 'src/stil/tokens.css')}`
export const ik = skapaIkoner(NM)

/** Typsnitt. Inter följer redan med appen. De två nya har öppen licens (SIL OFL 1.1) och skulle följa med appen som WOFF2. */
export const TYPSNITT = `
@font-face{font-family:'Bricolage Grotesque';src:url('file://${join(NM, '@fontsource-variable/bricolage-grotesque/files/bricolage-grotesque-latin-opsz-normal.woff2')}') format('woff2');font-weight:200 800}
@font-face{font-family:'Fraunces';src:url('file://${join(NM, '@fontsource-variable/fraunces/files/fraunces-latin-soft-normal.woff2')}') format('woff2');font-weight:100 900}
`

/* ---------- Påhittad data (samma som i designrunda 2) ---------- */
let fro = 7
const slump = () => ((fro = (fro * 16807) % 2147483647) / 2147483647)
export const trend28 = Array.from({ length: 28 }, (_, i) => 92.3 - (i / 27) * 2.3 + Math.sin(i / 4) * 0.05)
export const vag28 = trend28.map((t, i) => ([3, 9, 13, 20, 24].includes(i) ? null : Math.round((t + (slump() - 0.5) * 1.1 - 0.25) * 10) / 10))
export const band42 = Array.from({ length: 42 }, (_, i) => [92.6 - i * 0.075, 91.7 - i * 0.095])
export const trend14 = trend28.slice(14)
export const vag14 = vag28.slice(14)
export const xet = [[0, '13 nov'], [27, '10 dec'], [41, '24 dec']]

export const RECEPT = [
  { namn: 'Chili con carne', kcal: 580, tid: '50 min', bild: 'chili', kat: 'gryta', fav: true, betyg: 4 },
  { namn: 'Fläskfilé med rotfrukter', kcal: 510, tid: '45 min', bild: 'flaskfile', kat: 'ugn' },
  { namn: 'Kebabgratäng', kcal: 650, tid: '45 min', bild: 'kebab', kat: 'ugn', betyg: 3 },
  { namn: 'Krämig kycklinggryta med ris', kcal: 590, tid: '35 min', bild: 'kycklinggryta', kat: 'gryta', betyg: 4 },
  { namn: 'Kycklinggratäng med potatis', kcal: 520, tid: '1 tim', bild: 'gratang', kat: 'ugn', fav: true, betyg: 5 },
  { namn: 'Kycklingtacos i ugn', kcal: 610, tid: '35 min', bild: 'tacos', kat: 'tortilla', betyg: 4 },
  { namn: 'Köttfärslasagne', kcal: 640, tid: '1 tim 30 min', bild: 'lasagne', kat: 'ugn', fav: true, betyg: 5 },
  { namn: 'Overnight oats med kvarg', kcal: 390, tid: '5 min', bild: 'oats', kat: 'frukost' },
  { namn: 'Pasta med kalkonfärssås', kcal: 560, tid: '30 min', bild: 'pasta', kat: 'pasta' },
  { namn: 'Tortillapizza', kcal: 620, tid: '20 min', bild: 'pizza', kat: 'tortilla' },
]
/** Kategorisymbolerna i appen i dag (Material Symbols). */
export const KATIKON = { gryta: 'soup_kitchen', ugn: 'oven_gen', tortilla: 'lunch_dining', frukost: 'egg_alt', pasta: 'ramen_dining' }

export const ingredienser = [['600 g', 'kycklingfilé'], ['800 g', 'potatis'], ['1 st', 'gul lök'], ['250 g', 'broccoli'], ['2,5 dl', 'matlagningsgrädde 7 %'], ['100 g', 'riven ost 17 %']]
export const stegLista = [
  'Sätt ugnen på 200 °C. Skala och skiva potatisen tunt.',
  'Skär kycklingen i bitar och hacka löken. Bryn i en stekpanna, salta och peppra.',
  'Varva potatis, kyckling och broccoli i en ugnsform.',
  'Häll över grädden och strö över osten.',
  'Grädda mitt i ugnen i cirka 40 minuter, tills potatisen är mjuk.',
]

/* ---------- Format ---------- */
export const tal = (v) => String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')
export const fmt = (v, d = 1) => v.toFixed(d).replace('.', ',').replace('-', '−')

/* ---------- Grafer. Färgerna kommer från --graf, --graf-svag, --graf-band och --graf-kant, så att varje riktning kan ge grafen sitt områdes ton. ---------- */
const AXEL = 'font:13px var(--typsnitt);font-variant-numeric:tabular-nums'

export function minigraf(varden, { bredd = 332, hojd = 56, punkter = null, etikett = false } = {}) {
  const alla = [...varden, ...(punkter ?? []).filter((v) => v != null)]
  const lo = Math.min(...alla) - 0.15, hi = Math.max(...alla) + 0.15
  const x = (i, n) => 6 + (i / (n - 1)) * (bredd - 12)
  const y = (v) => 6 + (1 - (v - lo) / (hi - lo)) * (hojd - 12)
  const linje = varden.map((v, i) => `${i ? 'L' : 'M'}${x(i, varden.length).toFixed(1)},${y(v).toFixed(1)}`).join('')
  const prickar = (punkter ?? []).map((v, i) => (v == null ? '' : `<circle cx="${x(i, punkter.length).toFixed(1)}" cy="${y(v).toFixed(1)}" r="2.6" fill="var(--graf-svag)"/>`)).join('')
  const sx = x(varden.length - 1, varden.length), sy = y(varden.at(-1))
  return `<svg class="graf" width="${bredd}" height="${hojd}" viewBox="0 0 ${bredd} ${hojd}" style="overflow:visible">${prickar}<path d="${linje}" fill="none" stroke="var(--graf)" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${sx}" cy="${sy}" r="5.5" fill="var(--graf)" stroke="var(--graf-kant)" stroke-width="2.5"/>${etikett ? `<text x="${sx - 10}" y="${sy - 10}" text-anchor="end" fill="var(--graf)" font-weight="700" font-size="14">${fmt(varden.at(-1))}</text>` : ''}</svg>`
}

/** Viktgraf med trend, vägningar, förväntat band och streckad prognos. Samma som i designrunda 2, med färger från --graf-*. */
export function viktgraf({ trend = trend28, vagningar = vag28, band = band42, framat = 14, bredd = 332, hojd = 176, lo = 87.6, hi = 92.9, steg = 1, xEtiketter = xet } = {}) {
  const v0 = 28, h0 = 14, b = bredd - v0 - 6, hh = hojd - h0 - 26
  const n = trend.length, tot = n + framat
  const x = (i) => v0 + (i / (tot - 1)) * b
  const y = (v) => h0 + (1 - (v - lo) / (hi - lo)) * hh
  let s = `<svg class="graf" width="${bredd}" height="${hojd}" viewBox="0 0 ${bredd} ${hojd}" style="${AXEL};overflow:visible">`
  for (let v = Math.ceil(lo); v <= hi; v += steg) s += `<line x1="${v0}" x2="${bredd}" y1="${y(v)}" y2="${y(v)}" stroke="var(--graf-stod)" stroke-dasharray="3 4"/><text x="0" y="${y(v) + 4.5}" fill="var(--graf-text)">${v}</text>`
  if (band) {
    const yta = (lista, start) => {
      const upp = lista.map(([a], i) => `${i ? 'L' : 'M'}${x(start + i).toFixed(1)},${y(a).toFixed(1)}`).join('')
      const ner = lista.map(([, c], i) => `L${x(start + i).toFixed(1)},${y(c).toFixed(1)}`).reverse().join('')
      return `${upp}${ner}Z`
    }
    s += `<path d="${yta(band.slice(0, n), 0)}" fill="var(--graf-band)"/>`
    if (framat) {
      const fram = band.slice(n - 1)
      s += `<path d="${yta(fram, n - 1)}" fill="var(--graf-band)" opacity=".55"/>`
      for (const k of [0, 1]) s += `<path d="${fram.map((p, i) => `${i ? 'L' : 'M'}${x(n - 1 + i).toFixed(1)},${y(p[k]).toFixed(1)}`).join('')}" fill="none" stroke="var(--graf-svag)" stroke-dasharray="4 4" stroke-width="1.5"/>`
    }
  }
  vagningar.forEach((v, i) => { if (v != null) s += `<circle cx="${x(i)}" cy="${y(v)}" r="2.8" fill="var(--graf-svag)"/>` })
  s += `<path d="${trend.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('')}" fill="none" stroke="var(--graf)" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>`
  const sx = x(n - 1), sy = y(trend.at(-1))
  s += `<circle cx="${sx}" cy="${sy}" r="6" fill="var(--graf)" stroke="var(--graf-kant)" stroke-width="2.5"/>`
  s += `<text x="${sx - 10}" y="${sy - 12}" text-anchor="end" fill="var(--graf)" font-weight="700" font-size="15" stroke="var(--graf-kant)" stroke-width="4" paint-order="stroke" stroke-linejoin="round">${fmt(trend.at(-1))}</text>`
  xEtiketter.forEach(([i, t]) => (s += `<text x="${x(i)}" y="${hojd - 4}" text-anchor="${i === 0 ? 'start' : i === tot - 1 ? 'end' : 'middle'}" fill="var(--graf-text)">${t}</text>`))
  return s + '</svg>'
}

/** Mätare (samma regler som i runda 2): fylld = känt, randig = planerat, ram = målintervall, streck = målvärde. Färg från --matare och --matare-svag. */
export function matare({ max, fyll = 0, plan = 0, mal = null, tunn = false, hojd = null, klass = '' }) {
  const p = (v) => `${Math.max(0, Math.min(100, (v / max) * 100))}%`
  const malHtml = Array.isArray(mal) ? `<span class="mal" style="left:${p(mal[0])};width:calc(${p(mal[1])} - ${p(mal[0])})"></span>` : mal != null ? `<span class="streck" style="left:${p(mal)}"></span>` : ''
  return `<div class="matare${tunn ? ' tunn' : ''} ${klass}"${hojd ? ` style="height:${hojd}px"` : ''}>${plan ? `<i class="plan" style="width:${p(plan)}"></i>` : ''}${fyll ? `<i class="fyll" style="width:${p(fyll)}"></i>` : ''}${malHtml}</div>`
}

/** Grundstil som alla tre riktningarna delar. Riktningarna lägger sin egen stil ovanpå. */
export const GRUNDSTIL = `
*{box-sizing:border-box}
html,body{margin:0;background:var(--bakgrund);color:var(--text);font-family:var(--typsnitt);font-size:16px;line-height:1.4;-webkit-font-smoothing:antialiased}
body{width:412px;position:relative;--graf:var(--data);--graf-svag:var(--data-svag);--graf-band:var(--data-band);--graf-kant:var(--yta);--graf-stod:var(--linje);--graf-text:var(--text-svag);--matare:var(--data);--matare-svag:var(--data-svag)}
.tal{font-variant-numeric:tabular-nums}
.ikon{display:block;flex:none}
.svag{color:var(--text-svag)}
.liten{font-size:var(--t-liten)}
.etikett{font-size:var(--t-etikett)}
.halvfet{font-weight:600}
.sida{padding:0 var(--sidmarginal) var(--s-6)}
.flex{display:flex;align-items:center;gap:var(--s-2)}
.mellan{display:flex;justify-content:space-between;align-items:center;gap:var(--s-2)}
.mt1{margin-top:4px}.mt2{margin-top:8px}.mt3{margin-top:12px}.mt4{margin-top:16px}.mt5{margin-top:24px}
.graf{display:block;margin-top:var(--s-3)}
.ikonknapp{width:48px;height:48px;display:grid;place-items:center;border-radius:999px;color:var(--text);flex:none}
.matare{position:relative;height:10px;border-radius:999px;background:var(--spar);margin-top:var(--s-2)}
.matare.tunn{height:6px;margin-top:0}
.matare i{position:absolute;top:0;bottom:0;left:0;border-radius:999px}
.matare .fyll{background:var(--matare)}
.matare .plan{background:repeating-linear-gradient(135deg,var(--matare-svag) 0 3px,transparent 3px 6px)}
.matare .mal{position:absolute;top:-4px;bottom:-4px;border-left:2px solid var(--text);border-right:2px solid var(--text);background:var(--tryck);border-radius:2px}
.matare .streck{position:absolute;top:-4px;bottom:-4px;width:2px;background:var(--text);border-radius:1px}
.matare-text{display:flex;justify-content:space-between;align-items:baseline;gap:var(--s-2);font-size:var(--t-etikett);font-variant-numeric:tabular-nums}
.matare-text b{font-weight:600}
.mark{width:12px;height:12px;border-radius:50%;flex:none;display:inline-block}
.mark.aten{background:var(--mark,var(--text))}
.mark.plan{box-shadow:inset 0 0 0 1.6px var(--mark-svag,var(--text-svag))}
.mark.okand{border:1.6px dashed var(--mark-svag,var(--text-svag))}
.mark.tom{height:2px;border-radius:1px;background:var(--kontur);width:10px}
.staplar{display:flex;flex-direction:column;gap:4px;width:96px;flex:none}
.staplar i{height:6px;border-radius:3px;display:block}
.staplar i.fore{background:var(--yta-hogst)}
.staplar i.nu{background:var(--graf)}
.knapp{display:inline-flex;align-items:center;justify-content:center;gap:8px;height:48px;padding:0 24px;border-radius:999px;font-weight:600;font-size:16px;white-space:nowrap}
.knapp .ikon{width:20px;height:20px}
.knapp.primar{background:var(--accent);color:var(--accent-text)}
.knapp.sekundar{background:var(--accent-yta);color:var(--pa-accent-yta)}
.knapp.text{color:var(--accent);padding:0 12px}
.knapp.liten{height:40px;margin:4px 0;font-size:var(--t-etikett);padding:0 16px 0 12px}
.knapp.bred{width:100%}
.meny{display:grid;grid-template-columns:repeat(5,1fr);height:80px;padding:12px 0 16px;background:var(--yta);box-shadow:0 -1px 0 var(--avdelare)}
.meny div{display:flex;flex-direction:column;align-items:center;gap:4px;font-size:var(--t-liten);font-weight:500;color:var(--text-svag)}
.meny .p{width:56px;height:32px;border-radius:999px;display:grid;place-items:center}
.meny .vald{color:var(--text);font-weight:700}
.meny .vald .p{background:var(--accent-yta);color:var(--pa-accent-yta)}
.skarmkant{position:absolute;left:0;right:0;top:835px;border-top:2px dashed #c2185b;pointer-events:none;z-index:50}
.skarmkant span{position:absolute;right:8px;top:-22px;font:600 11px/1 system-ui,sans-serif;color:#fff;background:#c2185b;padding:4px 6px;border-radius:4px}
`

export function meny(vald, { fylldAktiv = true } = {}) {
  const flikar = [['idag', 'today', 'Idag'], ['vecka', 'calendar_view_week', 'Vecka'], ['handla', 'shopping_basket', 'Handla'], ['recept', 'menu_book', 'Recept'], ['utveckling', 'monitoring', 'Utveckling']]
  return `<nav class="meny">${flikar.map(([id, ikon, text]) => `<div class="${id === vald ? 'vald' : ''}"><span class="p">${ik(ikon, { fylld: fylldAktiv && id === vald })}</span>${text}</div>`).join('')}</nav>`
}

export const sida = ({ palett, stil, innehall, kant = true }) => `<!doctype html><html lang="sv"><head><meta charset="utf-8"><link rel="stylesheet" href="${TOKENS}"><style>${TYPSNITT}${palett}${R2STIL}${GRUNDSTIL}${stil}</style></head><body>${innehall}${kant ? '<div class="skarmkant"><span>Första skärmen slutar här</span></div>' : ''}</body></html>`

/* ---------- Små delar som alla riktningar använder (samma byggstenar som i runda 2) ---------- */
export { avsnitt, rad, kpi } from '../../runda2/skisskod/reviderad-komponenter.mjs'
export const i18 = (namn, o = {}) => ik(namn, { storlek: 18, ...o })
export const i20 = (namn, o = {}) => ik(namn, { storlek: 20, ...o })
export const pil = () => ik('chevron_right')
export const nerpil = () => ik('keyboard_arrow_down')
export const topp = (titel, under, hoger = '') => `<header class="topp"><div><h1>${titel}</h1>${under ? `<div class="under">${under}</div>` : ''}</div>${hoger}</header>`
export const ikonknapp = (namn, o = {}) => `<span class="ikonknapp" style="${o.stil ?? ''}">${ik(namn, o)}</span>`
export const ruta = (namn, klass = '', o = {}) => `<span class="ikonruta ${klass}">${ik(namn, o)}</span>`
export const status = (ikon, text, klass = '', o = {}) => `<span class="status ${klass}">${ikon ? ik(ikon, { storlek: 18, ...o }) : ''}${text}</span>`
export const pill = (text, ikon = '', antal = '') => `<span class="pill">${ikon ? i18(ikon) : ''}${text}${antal ? ` <span class="antal">${antal}</span>` : ''}</span>`
export const lank = (text, ikon = 'chevron_right', fore = false) => `<span class="lank">${fore ? i20(ikon) : ''}${text}${fore ? '' : i20(ikon)}</span>`
export const mark = (s) => `<span class="mark ${s}"></span>`
export const sek = (text, ikon = 'add') => `<span class="knapp sekundar liten">${ikon ? i20(ikon) : ''}${text}</span>`
export const maltid = (typ, s, namn, kcal = '', planerat = false, vanster = '') => `<div class="rad"><span class="typ">${typ}</span>${vanster || mark(s)}<div class="huvud">${namn}</div>${kcal ? `<div class="hoger etikett ${planerat ? 'plan-kcal' : ''}">${kcal}</div>` : ''}</div>`
export const forklaringMat = `<div class="forklaring"><span>${mark('aten')}ätet</span><span>${mark('plan')}planerat</span><span>≈ uppskattat</span></div>`
export const utvFlikar = (vald) => `<div class="segment">${['Insikter', 'Vikt', 'Aktivitet', 'Vanor', 'Mått'].map((f) => `<span class="${f === vald ? 'vald' : ''}">${f}</span>`).join('')}</div>`
export const stjarnor = (farg = 'var(--text-svag)') => `<div class="flex" style="gap:0;margin:2px 0 -4px -8px">${Array.from({ length: 5 }, () => `<span class="ikonknapp" style="color:${farg}">${ik('star', { storlek: 28 })}</span>`).join('')}</div>`
export const matareRad = (atet, enhet, malText, m, forsta = false) => `<div class="${forsta ? '' : 'mt4'}">
  <div class="matare-text"><span><b>${atet}</b> <span class="svag">${enhet}</span></span><span class="svag">mål ${malText}</span></div>
  ${matare(m)}</div>`
export const forandring = (ikonruta, n, fore, nu, enhet, a, b, m, klass = '') => `<div class="rad ${klass}">${ikonruta}<div class="huvud"><div>${n}</div><div class="sub tal">${fore} → <b style="color:var(--text);font-weight:600">${nu}</b> ${enhet}</div></div><span class="staplar"><i class="fore" style="width:${(a / m) * 100}%"></i><i class="nu" style="width:${(b / m) * 100}%"></i></span></div>`
export const grafForklaring = `<div class="forklaring" style="padding-left:0"><span><i style="width:16px;height:3px;background:var(--graf);border-radius:2px;display:inline-block"></i>trend</span><span><i style="width:7px;height:7px;border-radius:50%;background:var(--graf-svag);display:inline-block"></i>vägning</span><span><i style="width:16px;height:10px;background:var(--graf-band);display:inline-block"></i>förväntat med planen</span><span><i style="width:16px;border-top:1.5px dashed var(--graf-svag);display:inline-block"></i>prognos</span></div>`
export const veckodagar = [
  ['Mån', '7', ['aten', 'aten', 'aten'], tal(1730), 'varit'],
  ['Tis', '8', ['aten', 'aten', 'aten'], tal(1730), 'varit'],
  ['Ons', '9', ['aten', 'aten', 'aten'], `≈${tal(1900)}`, 'varit'],
  ['Tor', '10', ['aten', 'plan', 'plan'], `≈${tal(1700)}`, 'idag'],
  ['Fre', '11', ['plan', 'plan', 'plan'], `≈${tal(1620)}`, 'kommer'],
  ['Lör', '12', ['plan', 'plan', 'plan'], `≈${tal(1730)}`, 'kommer'],
  ['Sön', '13', ['plan', 'plan', 'plan'], `≈${tal(1690)}`, 'kommer'],
]
export const veckaForklaring = `<div class="forklaring" style="padding:var(--s-3) var(--s-1) 0;border-top:1px solid var(--avdelare);margin-top:var(--s-2)"><span>${mark('aten')}ätet</span><span>${mark('plan')}planerat</span><span>${mark('okand')}okänt</span><span>${mark('tom')}inget planerat</span><span>≈ planerade kcal</span></div>`
export const stegHtml = () => `<div class="lista steg-lista">${stegLista.map((t, i) => `<div class="rad" style="align-items:flex-start;padding-top:var(--s-3);padding-bottom:var(--s-3)"><span class="stegnr">${i + 1}</span><div class="huvud" style="padding-top:3px">${t}</div></div>`).join('')}</div>`
export const portionsval = `<span class="flex portionsval" style="gap:0;margin-right:-4px"><span class="ikonknapp"><span class="pv">${ik('remove', { storlek: 20 })}</span></span><b class="tal etikett" style="width:56px;text-align:center">4 port.</b><span class="ikonknapp"><span class="pv">${ik('add', { storlek: 20 })}</span></span></span>`
