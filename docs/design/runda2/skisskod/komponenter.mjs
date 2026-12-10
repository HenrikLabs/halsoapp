// Gemensamma byggstenar för skisserna i designrunda 2. Statisk HTML, all data påhittad.
// Färger, typsnitt, avstånd och rundning kommer från appens src/stil/tokens.css – inga nya värden.
import { readFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'

export function skapaIkoner(nm) {
  const mapp = join(nm, '@material-symbols/svg-400/rounded')
  return (namn, { fylld = false, storlek = 24, klass = '' } = {}) => {
    const fil = join(mapp, `${namn}${fylld ? '-fill' : ''}.svg`)
    const svg = readFileSync(existsSync(fil) ? fil : join(mapp, `${namn}.svg`), 'utf8')
    return svg.replace('<svg ', `<svg class="ikon ${klass}" fill="currentColor" aria-hidden="true" `).replace(/width="48" height="48"/, `width="${storlek}" height="${storlek}"`)
  }
}

/** Stilmall: komponenterna i förslaget. Bara variabler från tokens.css. */
export const STIL = `
*{box-sizing:border-box}
html,body{margin:0;background:var(--bakgrund);color:var(--text);font-family:var(--typsnitt);font-size:16px;line-height:1.4;-webkit-font-smoothing:antialiased}
body{width:412px;position:relative}
.tal{font-variant-numeric:tabular-nums}
.ikon{display:block;flex:none}
.svag{color:var(--text-svag)}
.liten{font-size:var(--t-liten)}
.etikett{font-size:var(--t-etikett)}
.sida{padding:0 var(--sidmarginal) var(--s-6)}
/* Sidhuvud */
.topp{display:flex;align-items:flex-start;justify-content:space-between;gap:var(--s-3);padding:var(--s-5) 0 var(--s-4)}
.topp h1{font-size:var(--t-rubrik);font-weight:var(--v-fet);letter-spacing:-0.01em;line-height:1.15;margin:0}
.topp .under{color:var(--text-svag);font-size:var(--t-etikett);margin-top:var(--s-1)}
.ikonknapp{width:var(--tryckyta);height:var(--tryckyta);display:grid;place-items:center;border-radius:var(--r-rund);color:var(--text);margin:-8px -12px 0 0}
.ikonknappar{display:flex;gap:0}
.tillbaka{display:flex;align-items:center;gap:var(--s-2);height:var(--tryckyta);font-weight:var(--v-medel);margin-left:-4px}
/* Segment (flikar i Utveckling) */
.segment{display:flex;background:var(--yta-hog);border-radius:var(--r-rund);padding:4px;margin-bottom:var(--s-4)}
.segment span{flex:1;text-align:center;font-size:var(--t-etikett);font-weight:var(--v-halvfet);color:var(--text-svag);padding:10px 0;border-radius:var(--r-rund)}
.segment span.vald{background:var(--yta);color:var(--text);box-shadow:0 0 0 1px var(--linje)}
.segment.litet span{padding:6px 0;font-size:var(--t-liten)}
/* Hjälte: huvudbudskapet */
.hjalte{background:var(--yta-hog);border-radius:var(--r-ark);padding:var(--s-5) var(--s-5) var(--s-4)}
.hjalte-etikett{font-size:var(--t-etikett);font-weight:var(--v-medel);color:var(--text-svag);display:flex;justify-content:space-between;align-items:center}
.hjalte-tal{display:flex;align-items:baseline;gap:6px;margin-top:2px}
.hjalte-tal b{font-size:var(--t-display);font-weight:var(--v-halvfet);letter-spacing:-0.03em;line-height:1.05;font-variant-numeric:tabular-nums}
.hjalte-tal span{font-size:var(--t-underrubrik);color:var(--text-svag);font-weight:var(--v-medel)}
.hjalte-fot{display:flex;align-items:center;gap:var(--s-3);border-top:1px solid var(--linje);margin-top:var(--s-3);padding-top:var(--s-3);font-size:var(--t-etikett)}
.hjalte-fot .bockcirkel{width:24px;height:24px;border-radius:50%;background:var(--accent);color:var(--accent-text);display:grid;place-items:center}
/* Chips */
.chips{display:flex;flex-wrap:wrap;gap:var(--s-2);margin-top:var(--s-3)}
.chips.rulla{flex-wrap:nowrap;overflow:hidden}
.chip{display:inline-flex;align-items:center;gap:6px;height:32px;padding:0 12px;border-radius:var(--r-rund);background:var(--yta);font-size:var(--t-etikett);font-weight:var(--v-medel);white-space:nowrap;color:var(--text)}
.chip .ikon{width:18px;height:18px}
.chip.data{background:var(--data-band);color:var(--data)}
.chip.kontur{background:transparent;box-shadow:inset 0 0 0 1px var(--linje)}
.chip.accent{background:var(--accent-yta);color:var(--pa-accent-yta)}
.chip.vald{background:var(--accent);color:var(--accent-text)}
.chip.liten{height:24px;padding:0 8px;font-size:var(--t-liten)}
/* Avsnitt */
.avsnitt{margin-top:var(--s-5)}
.avsnitt-huvud{display:flex;justify-content:space-between;align-items:center;min-height:32px;padding:0 4px var(--s-2)}
.avsnitt-titel{font-size:var(--t-etikett);font-weight:var(--v-halvfet);color:var(--text-svag)}
.avsnitt-titel b{color:var(--text);font-weight:var(--v-halvfet)}
.lank{color:var(--accent);font-weight:var(--v-halvfet);font-size:var(--t-etikett);display:inline-flex;align-items:center;gap:2px}
.lank .ikon{width:18px;height:18px}
.fotnot{font-size:var(--t-liten);color:var(--text-svag);padding:var(--s-2) 4px 0}
/* Grupp och rader */
.grupp{background:var(--yta);border-radius:var(--r-grupp);overflow:hidden}
.rad{display:flex;align-items:center;gap:var(--s-3);min-height:56px;padding:var(--s-2) var(--s-4)}
.rad+.rad{border-top:1px solid var(--gra-150)}
.rad .huvud{flex:1;min-width:0}
.rad .huvud div:first-child{line-height:1.3}
.rad .sub{font-size:var(--t-etikett);color:var(--text-svag);margin-top:2px}
.rad .hoger{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
.rad .hoger .sub{margin-top:0}
.rad .pil{color:var(--text-svag)}
.rad .typ{width:64px;font-size:var(--t-etikett);color:var(--text-svag);flex:none}
.radikon{width:40px;height:40px;border-radius:var(--r-falt);background:var(--yta-hog);display:grid;place-items:center;color:var(--text-svag);flex:none}
.radikon.rund{border-radius:50%}
.kompakt .rad{min-height:48px}
/* Markörer för måltider */
.mark{width:12px;height:12px;border-radius:50%;flex:none;display:inline-block}
.mark.aten{background:var(--text)}
.mark.plan{box-shadow:inset 0 0 0 1.6px var(--text-svag)}
.mark.okand{border:1.6px dashed var(--text-svag)}
.mark.tom{height:2px;border-radius:1px;background:var(--text-svag);width:10px}
/* Nyckeltalsrad */
.kpi{display:grid;background:var(--yta);border-radius:var(--r-grupp);overflow:hidden}
.kpi>div{padding:var(--s-4) var(--s-3) var(--s-3) var(--s-4)}
.kpi>div+div{box-shadow:inset 1px 0 0 var(--gra-150)}
.kpi .k-tal{font-size:var(--t-underrubrik);font-weight:var(--v-halvfet);font-variant-numeric:tabular-nums;letter-spacing:-0.01em;white-space:nowrap}
.kpi .k-tal small{font-size:var(--t-etikett);font-weight:var(--v-medel);color:var(--text-svag);margin-left:2px}
.kpi .k-etikett{font-size:var(--t-liten);color:var(--text-svag);margin-top:2px;line-height:1.3}
.kpi.k2{grid-template-columns:1fr 1fr}.kpi.k3{grid-template-columns:repeat(3,1fr)}.kpi.k4{grid-template-columns:repeat(4,1fr)}
.kpi.k4>div{padding:var(--s-3) var(--s-2);text-align:center}
.kpi.rutnat{grid-template-columns:1fr 1fr}
.kpi.rutnat>div{box-shadow:none;border-top:1px solid var(--gra-150)}
.kpi.rutnat>div:nth-child(-n+2){border-top:0}
.kpi.rutnat>div:nth-child(even){box-shadow:inset 1px 0 0 var(--gra-150)}
/* Mätare */
.matare{position:relative;height:10px;border-radius:var(--r-rund);background:var(--gra-200);margin-top:var(--s-2)}
.matare i{position:absolute;top:0;bottom:0;left:0;border-radius:var(--r-rund)}
.matare .fyll{background:var(--data)}
.matare .plan{background:repeating-linear-gradient(135deg,var(--data-svag) 0 3px,transparent 3px 6px);opacity:.8}
.matare .mal{position:absolute;top:-4px;bottom:-4px;border-left:2px solid var(--text);border-right:2px solid var(--text);background:rgb(27 29 26 / 0.06);border-radius:2px}
.matare .streck{position:absolute;top:-4px;bottom:-4px;width:2px;background:var(--text)}
.matare-text{display:flex;justify-content:space-between;font-size:var(--t-liten);color:var(--text-svag);margin-top:6px;font-variant-numeric:tabular-nums}
/* Veckopunkter (vanor) */
.punkter{display:flex;gap:5px;align-items:center}
.punkter i{width:10px;height:10px;border-radius:50%;display:block}
.punkter i.ja{background:var(--data)}
.punkter i.nej{box-shadow:inset 0 0 0 1.5px var(--data-svag)}
.punkter i.okant{border:1.5px dashed var(--data-svag)}
.punkter i.fram{height:2px;width:8px;border-radius:1px;background:var(--gra-300);margin:0 1px}
.ruta{display:grid;grid-template-columns:repeat(28,1fr);gap:2px}
.ruta i{height:14px;border-radius:3px;display:block}
.ruta i.ja{background:var(--data)} .ruta i.nej{background:var(--gra-200)} .ruta i.okant{background:repeating-linear-gradient(135deg,var(--gra-200) 0 2px,transparent 2px 4px)}
/* Knappar */
.knapp{display:flex;align-items:center;justify-content:center;gap:var(--s-2);height:var(--tryckyta);padding:0 var(--s-5);border-radius:var(--r-rund);font-weight:var(--v-halvfet);font-size:var(--t-brod);white-space:nowrap}
.knapp.primar{background:var(--accent);color:var(--accent-text)}
.knapp.tonad{background:var(--accent-yta);color:var(--pa-accent-yta)}
.knapp.kontur{box-shadow:inset 0 0 0 1px var(--kontur);color:var(--accent)}
.knapp.text{color:var(--accent);padding:0 var(--s-3)}
.knapp.liten{height:40px;font-size:var(--t-etikett);padding:0 var(--s-4)}
.knapp.bred{width:100%}
.knapprad{display:flex;gap:var(--s-2);align-items:center}
.fast-botten{padding:var(--s-3) var(--sidmarginal) var(--s-4);background:linear-gradient(to bottom, transparent, var(--bakgrund) 30%);display:flex;gap:var(--s-2)}
/* Kort för förslag */
.forslag{background:var(--accent-yta);color:var(--pa-accent-yta);border-radius:var(--r-grupp);padding:var(--s-4)}
.forslag .f-rubrik{display:flex;gap:var(--s-2);align-items:center;font-weight:var(--v-halvfet)}
.forslag .f-text{font-size:var(--t-etikett);margin-top:var(--s-1)}
.forslag .knapprad{margin-top:var(--s-3)}
/* Jämförelserader (observationer) */
.jmf{display:grid;grid-template-columns:1fr auto;gap:2px var(--s-3);align-items:center}
.jmf .staplar{display:flex;flex-direction:column;gap:3px;width:96px}
.jmf .staplar i{height:6px;border-radius:3px;display:block}
.jmf .staplar i.fore{background:var(--gra-300)} .jmf .staplar i.nu{background:var(--data)}
/* Bottenmeny */
.meny{display:grid;grid-template-columns:repeat(5,1fr);height:var(--meny-hojd);padding:var(--s-3) 0 var(--s-4);background:var(--yta-hog)}
.meny div{display:flex;flex-direction:column;align-items:center;gap:var(--s-1);font-size:var(--t-liten);font-weight:var(--v-medel);color:var(--text-svag)}
.meny .pill{width:56px;height:32px;border-radius:var(--r-rund);display:grid;place-items:center}
.meny .vald{color:var(--text);font-weight:var(--v-fet)}
.meny .vald .pill{background:var(--accent-yta);color:var(--pa-accent-yta)}
/* Bottenark */
.sloja{position:fixed;inset:0;background:var(--sloja)}
.ark{position:fixed;left:0;right:0;bottom:0;background:var(--bakgrund);border-radius:var(--r-ark) var(--r-ark) 0 0;padding:var(--s-2) var(--sidmarginal) var(--s-5)}
.ark .handtag{width:32px;height:4px;border-radius:2px;background:var(--kontur);margin:var(--s-2) auto var(--s-3)}
.ark-titel{display:flex;justify-content:space-between;align-items:center;font-size:var(--t-underrubrik);font-weight:var(--v-halvfet)}
.val4{display:grid;grid-template-columns:1fr 1fr;gap:var(--s-2);margin-top:var(--s-4)}
.val4>div{background:var(--yta);border-radius:var(--r-grupp);padding:var(--s-4);min-height:112px;display:flex;flex-direction:column;gap:var(--s-2)}
.val4 .v-ikon{width:44px;height:44px;border-radius:50%;background:var(--accent-yta);color:var(--pa-accent-yta);display:grid;place-items:center}
.val4 b{font-weight:var(--v-halvfet)}
.val4 .sub{font-size:var(--t-liten);color:var(--text-svag);line-height:1.3}
/* Skärmkant: var första skärmen slutar (inte en del av designen) */
.skarmkant{position:absolute;left:0;right:0;top:835px;border-top:2px dashed #c2185b;pointer-events:none;z-index:50}
.skarmkant span{position:absolute;right:8px;top:-22px;font:600 11px/1 system-ui,sans-serif;color:#fff;background:#c2185b;padding:4px 6px;border-radius:4px}
/* Stegindikator */
.steg{display:flex;gap:6px;margin-top:var(--s-3)}
.steg i{flex:1;height:4px;border-radius:2px;background:var(--gra-300)}
.steg i.klar{background:var(--gran-200)} .steg i.nu{background:var(--accent)}
/* Små hjälpare */
.flex{display:flex;align-items:center;gap:var(--s-2)}
.mellan{display:flex;justify-content:space-between;align-items:center;gap:var(--s-2)}
.mt1{margin-top:var(--s-1)}.mt2{margin-top:var(--s-2)}.mt3{margin-top:var(--s-3)}.mt4{margin-top:var(--s-4)}.mt5{margin-top:var(--s-5)}
.graf{display:block;margin-top:var(--s-3)}
.halvfet{font-weight:var(--v-halvfet)}
`

/* ---------- HTML-hjälpare ---------- */
export const rad = ({ vanster = '', titel, sub = '', hoger = '', pil = false, ik }) =>
  `<div class="rad">${vanster}<div class="huvud"><div>${titel}</div>${sub ? `<div class="sub">${sub}</div>` : ''}</div>${hoger ? `<div class="hoger">${hoger}</div>` : ''}${pil ? `<span class="pil">${ik('chevron_right')}</span>` : ''}</div>`

export const avsnitt = (titel, innehall, hoger = '') =>
  `<section class="avsnitt"><div class="avsnitt-huvud"><div class="avsnitt-titel">${titel}</div>${hoger}</div>${innehall}</section>`

export const kpi = (celler, klass = 'k3') =>
  `<div class="kpi ${klass}">${celler.map(([tal, etikett, enhet = '']) => `<div><div class="k-tal">${tal}${enhet ? `<small>${enhet}</small>` : ''}</div><div class="k-etikett">${etikett}</div></div>`).join('')}</div>`

export const chip = (text, klass = '', ikon = '') => `<span class="chip ${klass}">${ikon}${text}</span>`

/** Mätare: värden i samma skala (0–max). mal = [min, max] eller ett tal. */
export function matare({ max, fyll = 0, plan = 0, mal = null, vanster = '', hoger = '' }) {
  const p = (v) => `${Math.max(0, Math.min(100, (v / max) * 100))}%`
  const malHtml = Array.isArray(mal) ? `<span class="mal" style="left:${p(mal[0])};width:calc(${p(mal[1])} - ${p(mal[0])})"></span>` : mal != null ? `<span class="streck" style="left:${p(mal)}"></span>` : ''
  return `<div class="matare">${plan ? `<i class="plan" style="width:${p(plan)}"></i>` : ''}<i class="fyll" style="width:${p(fyll)}"></i>${malHtml}</div>${vanster || hoger ? `<div class="matare-text"><span>${vanster}</span><span>${hoger}</span></div>` : ''}`
}

export const punkter = (lista) => `<span class="punkter">${lista.map((s) => `<i class="${s}"></i>`).join('')}</span>`

export function meny(ik, vald) {
  const flikar = [['idag', 'today', 'Idag'], ['vecka', 'calendar_view_week', 'Vecka'], ['handla', 'shopping_basket', 'Handla'], ['recept', 'menu_book', 'Recept'], ['utveckling', 'monitoring', 'Utveckling']]
  return `<nav class="meny">${flikar.map(([id, ikon, text]) => `<div class="${id === vald ? 'vald' : ''}"><span class="pill">${ik(ikon, { fylld: id === vald })}</span>${text}</div>`).join('')}</nav>`
}

/* ---------- Grafer (egen SVG, som i appen) ---------- */
const fmt = (v, d = 1) => v.toFixed(d).replace('.', ',').replace('-', '−')

/** Minigraf utan axlar. */
export function minigraf(varden, { bredd = 364, hojd = 56, punkter: pkt = null } = {}) {
  const alla = [...varden, ...(pkt ?? []).filter((v) => v != null)]
  const lo = Math.min(...alla) - 0.2, hi = Math.max(...alla) + 0.2
  const x = (i, n) => 4 + (i / (n - 1)) * (bredd - 8)
  const y = (v) => 4 + (1 - (v - lo) / (hi - lo)) * (hojd - 8)
  const linje = varden.map((v, i) => `${i ? 'L' : 'M'}${x(i, varden.length).toFixed(1)},${y(v).toFixed(1)}`).join('')
  const prickar = (pkt ?? []).map((v, i) => (v == null ? '' : `<circle cx="${x(i, pkt.length).toFixed(1)}" cy="${y(v).toFixed(1)}" r="2.2" fill="var(--data-svag)"/>`)).join('')
  const sx = x(varden.length - 1, varden.length), sy = y(varden.at(-1))
  return `<svg class="graf" width="${bredd}" height="${hojd}" viewBox="0 0 ${bredd} ${hojd}">${prickar}<path d="${linje}" fill="none" stroke="var(--data)" stroke-width="2.2" stroke-linejoin="round"/><circle cx="${sx}" cy="${sy}" r="4" fill="var(--data)"/></svg>`
}

/** Viktgraf med trend, vägningar, valfritt förväntat band och etikett för senaste värdet. */
export function viktgraf({ trend, vagningar, band = null, bredd = 380, hojd = 180, lo, hi, steg = 1, xEtiketter = [], markeringar = [] }) {
  const v0 = 30, h0 = 12, b = bredd - v0 - 8, hh = hojd - h0 - 24
  const n = trend.length
  const x = (i) => v0 + (i / (n - 1)) * b
  const y = (v) => h0 + (1 - (v - lo) / (hi - lo)) * hh
  let s = `<svg class="graf" width="${bredd}" height="${hojd}" viewBox="0 0 ${bredd} ${hojd}" style="font:12px var(--typsnitt);font-variant-numeric:tabular-nums">`
  for (let v = Math.ceil(lo); v <= hi; v += steg) s += `<line x1="${v0}" x2="${bredd - 4}" y1="${y(v)}" y2="${y(v)}" stroke="var(--linje)"/><text x="0" y="${y(v) + 4}" fill="var(--text-svag)">${v}</text>`
  for (const m of markeringar) s += `<line x1="${x(m.i)}" x2="${x(m.i)}" y1="${h0}" y2="${h0 + hh}" stroke="var(--text-svag)" stroke-dasharray="2 3"/><text x="${x(m.i) + 4}" y="${h0 + 10}" fill="var(--text-svag)" font-size="11">${m.text}</text>`
  if (band) {
    const upp = band.map(([a], i) => `${i ? 'L' : 'M'}${x(band.length === n ? i : n - band.length + i).toFixed(1)},${y(a).toFixed(1)}`).join('')
    const ner = band.map(([, c], i) => [x(band.length === n ? i : n - band.length + i), y(c)]).reverse().map(([a, c]) => `L${a.toFixed(1)},${c.toFixed(1)}`).join('')
    s += `<path d="${upp}${ner}Z" fill="var(--data-band)"/>`
  }
  vagningar.forEach((v, i) => { if (v != null) s += `<circle cx="${x(i)}" cy="${y(v)}" r="2.6" fill="var(--data-svag)"/>` })
  s += `<path d="${trend.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('')}" fill="none" stroke="var(--data)" stroke-width="2.4" stroke-linejoin="round"/>`
  s += `<circle cx="${x(n - 1)}" cy="${y(trend.at(-1))}" r="4.5" fill="var(--data)"/><text x="${x(n - 1) - 6}" y="${y(trend.at(-1)) - 10}" text-anchor="end" fill="var(--data)" font-weight="600" font-size="13">${fmt(trend.at(-1))}</text>`
  xEtiketter.forEach(([i, t]) => (s += `<text x="${x(i)}" y="${hojd - 4}" text-anchor="${i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'}" fill="var(--text-svag)">${t}</text>`))
  return s + '</svg>'
}

/** Staplar per vecka med en streckad mållinje. */
export function stapelgraf(varden, etiketter, { bredd = 380, hojd = 130, max, mal = null, markera = -1 } = {}) {
  const b = bredd, hh = hojd - 22, n = varden.length, sw = (b / n) * 0.56
  const x = (i) => (i + 0.5) * (b / n)
  const y = (v) => 6 + (1 - v / max) * (hh - 6)
  let s = `<svg class="graf" width="${bredd}" height="${hojd}" viewBox="0 0 ${bredd} ${hojd}" style="font:12px var(--typsnitt)">`
  varden.forEach((v, i) => {
    if (v == null) return
    s += `<rect x="${x(i) - sw / 2}" y="${y(v)}" width="${sw}" height="${hh - y(v)}" rx="5" fill="${i === markera ? 'var(--data)' : 'var(--data-svag)'}" opacity="${i === markera ? 1 : 0.75}"/>`
  })
  if (mal != null) s += `<line x1="0" x2="${b}" y1="${y(mal)}" y2="${y(mal)}" stroke="var(--text)" stroke-dasharray="4 4" stroke-width="1.2"/>`
  etiketter.forEach((t, i) => (s += `<text x="${x(i)}" y="${hojd - 4}" text-anchor="middle" fill="var(--text-svag)">${t}</text>`))
  return s + '</svg>'
}

export const sida = ({ tokens, stil, innehall, kant = true }) => `<!doctype html><html lang="sv"><head><meta charset="utf-8"><link rel="stylesheet" href="${tokens}"><style>${stil}</style></head><body>${innehall}${kant ? '<div class="skarmkant"><span>Första skärmen slutar här</span></div>' : ''}</body></html>`

export { fmt }
