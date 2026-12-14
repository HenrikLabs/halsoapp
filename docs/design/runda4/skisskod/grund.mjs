// Gemensam grund för skisserna i designrunda 4: sökvägar, typsnitt, data, stil och små byggdelar.
// Bygger på byggstenarna från runda 2 och skisskoden från runda 3 (data, grafer, mätare, ikoner).
// Statisk HTML. All data är påhittad.
import { join, dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { STIL as R2STIL } from '../../runda2/skisskod/reviderad-komponenter.mjs'
import { GRUNDSTIL as R3STIL, ik, NM } from '../../runda3/skisskod/gemensam.mjs'
import { palettCss } from './palett.mjs'

export * from '../../runda3/skisskod/gemensam.mjs'
export const HAR = dirname(fileURLToPath(import.meta.url))
export const MAPP = resolve(HAR, '..')
export const ROT = resolve(HAR, '../../../..')
const TOKENS = `file://${join(ROT, 'src/stil/tokens.css')}`

/** Bricolage Grotesque (SIL OFL 1.1) skulle följa med appen som WOFF2, precis som Inter i dag. */
const TYPSNITT = `@font-face{font-family:'Bricolage Grotesque';src:url('file://${join(NM, '@fontsource-variable/bricolage-grotesque/files/bricolage-grotesque-latin-opsz-normal.woff2')}') format('woff2');font-weight:200 800}`

/** Recepten i skisserna. kat = receptsymbolen som appen redan härleder. bild = platshållare för ett eget foto. */
export const RECEPT = [
  { namn: 'Chili con carne', kcal: 580, prot: 38, tid: '50 min', bild: 'chili', kat: 'gryta', fav: true, betyg: 4 },
  { namn: 'Fläskfilé med rotfrukter', kcal: 510, prot: 42, tid: '45 min', bild: 'flaskfile', kat: 'ovrigt' },
  { namn: 'Halloumisallad med bulgur', kcal: 540, prot: 24, tid: '25 min', bild: null, kat: 'sallad' },
  { namn: 'Kebabgratäng', kcal: 650, prot: 36, tid: '45 min', bild: 'kebab', kat: 'ugn', betyg: 3 },
  { namn: 'Krämig kycklinggryta med ris', kcal: 590, prot: 44, tid: '35 min', bild: 'kycklinggryta', kat: 'gryta', betyg: 4 },
  { namn: 'Kycklinggratäng med potatis', kcal: 520, prot: 48, tid: '1 tim', bild: 'gratang', kat: 'ugn', fav: true, betyg: 5 },
  { namn: 'Kycklingtacos i ugn', kcal: 610, prot: 40, tid: '35 min', bild: 'tacos', kat: 'tacos', betyg: 4 },
  { namn: 'Köttfärslasagne', kcal: 640, prot: 37, tid: '1 tim 30 min', bild: 'lasagne', kat: 'pasta', fav: true, betyg: 5 },
  { namn: 'Linssoppa med tomat', kcal: 420, prot: 22, tid: '30 min', bild: null, kat: 'soppa', betyg: 4 },
  { namn: 'Overnight oats med kvarg', kcal: 390, prot: 30, tid: '5 min', bild: 'oats', kat: 'frukost' },
  { namn: 'Pasta med kalkonfärssås', kcal: 560, prot: 41, tid: '30 min', bild: 'pasta', kat: 'pasta' },
  { namn: 'Pizza med skinka och svamp', kcal: 680, prot: 34, tid: '40 min', bild: null, kat: 'pizza' },
  { namn: 'Tortillapizza', kcal: 620, prot: 31, tid: '20 min', bild: 'pizza', kat: 'tacos' },
  { namn: 'Ugnsomelett med spenat', kcal: 360, prot: 28, tid: '30 min', bild: null, kat: 'frukost' },
]

/* ---------- Stil för hela konceptet ---------- */
const STIL = `
:root{
  --rubrik:'Bricolage Grotesque',var(--typsnitt);
  --r-ruta:28px;--r-kort:28px;--r-bild:20px;
  --t-jatte:5rem;      /* 80 px – trendvikt, takt */
  --t-tal:2.25rem;     /* 36 px – tal i rutor */
  --t-sidrubrik:2rem;  /* 32 px – sidrubrik, receptnamn, steget i kokläget */
  --t-avsnitt4:1.25rem;/* 20 px – avsnittsrubrik, bladrubrik */
  --graf:var(--data);--graf-svag:var(--data-svag);--graf-band:var(--data-band);--graf-kant:var(--yta);--graf-stod:var(--linje);--graf-text:var(--text-svag);--matare:var(--data);--matare-svag:var(--data-svag);
}
html{font-size:var(--rot,16px)}
html,body{font-size:var(--rot,16px)}
body{font-size:1rem}
.knapp{font-size:1rem}.knapp.liten{font-size:var(--t-etikett)}
.meny div{font-size:var(--t-liten)}

/* Typografi: Bricolage för sidrubriker, avsnittsrubriker och stora tal. Inter för allt annat. */
.topp{padding-top:28px}
.topp h1{font-family:var(--rubrik);font-size:var(--t-sidrubrik);font-weight:800;letter-spacing:-0.025em;line-height:1.05}
.avsnitt{margin-top:28px}
.avsnitt-titel{font-family:var(--rubrik);font-size:var(--t-avsnitt4);font-weight:700;letter-spacing:-0.01em}
.avsnitt-titel small{font-family:var(--typsnitt)}
.jattetal{font-family:var(--rubrik);font-weight:700;font-size:var(--t-jatte);line-height:.95;letter-spacing:-0.04em;font-variant-numeric:tabular-nums;margin-top:10px;display:flex;align-items:baseline;gap:6px;flex-wrap:wrap}
.jattetal small{font-family:var(--typsnitt);font-size:var(--t-underrubrik);font-weight:600;color:var(--text-svag);letter-spacing:0}
.rtal{font-family:var(--rubrik);font-weight:700;font-size:var(--t-tal);line-height:1;letter-spacing:-0.03em;font-variant-numeric:tabular-nums;margin-top:12px;white-space:nowrap}
.rtal small{font-family:var(--typsnitt);font-size:var(--t-etikett);font-weight:600;color:var(--text-svag);letter-spacing:0;margin-left:4px}
.k-tal{font-family:var(--rubrik);font-weight:700;letter-spacing:-0.02em}
.rnamn{font-family:var(--rubrik);font-weight:700;font-size:var(--t-avsnitt4);line-height:1.15;letter-spacing:-0.01em}

/* Rutor och kort: neutral yta, 28 px rundning, mjuk skugga i ljust läge. Inga mörka eller tonade kort. */
.ruta{background:var(--yta);border-radius:var(--r-ruta);box-shadow:var(--skugga);padding:18px 18px 16px;position:relative;min-width:0}
.lista,.kort{border-radius:var(--r-kort);box-shadow:var(--skugga);background:var(--yta)}
.rutnat{display:grid;grid-template-columns:repeat(auto-fit,minmax(10.5rem,1fr));gap:12px}
.rutnat .bred{grid-column:1 / -1}
.r-etikett{display:flex;align-items:center;justify-content:space-between;gap:6px;font-size:var(--t-etikett);font-weight:600;color:var(--text-svag);min-height:24px}
.r-etikett .flex{gap:6px}
.r-etikett .ikon{color:var(--text)}
.ht-fot{border-top:1px solid var(--avdelare);margin:14px -18px -16px;padding:0 18px}
.ikonruta{width:44px;height:44px;border-radius:14px}
.ikonruta .ikon{width:24px;height:24px}
.meny .p{width:64px}
.pill{height:40px;margin:4px 0;background:var(--yta);box-shadow:inset 0 0 0 1px var(--kontur)}
.segment{background:var(--yta-hogst)}
.segment span.vald{box-shadow:var(--skugga)}
.mark.aten{background:var(--text)}
.knapp.sekundar .ikon{color:var(--pa-accent-yta)}

/* Matläget: varmare kort, bilder i fokus, större rundning. Samma bakgrund, typsnitt och accent. */
.mat .lista,.mat .kort,.mat .ruta{background:var(--varm-yta)}
.mat .lista.delad .rad+.rad::before{border-color:var(--varm-avdelare)}
.bild{display:block;width:100%;height:100%;filter:var(--bild-filter)}
.illbild{width:100%;height:100%;display:grid;place-items:center;filter:var(--bild-filter)}
.illbild svg{width:auto;height:56%}
.bildram{position:relative;overflow:hidden;aspect-ratio:4 / 3;border-radius:var(--r-bild);background:var(--varm-yta-hog)}
.pabild{position:absolute;width:40px;height:40px;border-radius:50%;background:var(--pa-bild-yta);color:var(--pa-bild-text);display:grid;place-items:center;box-shadow:0 1px 3px rgb(0 0 0 / .18)}
.pabild.hjarta{color:var(--accent)}

/* Bottenark */
.ark{border-radius:28px 28px 0 0}
.ark-titel b{font-family:var(--rubrik);font-size:var(--t-avsnitt4);font-weight:700}

/* Fält och val */
.falt{display:flex;align-items:center;justify-content:flex-end;gap:8px;height:64px;border-radius:20px;background:var(--yta);box-shadow:inset 0 0 0 1.5px var(--kontur);padding:0 18px}
.falt.aktiv{box-shadow:inset 0 0 0 2.5px var(--accent)}
.falt b{font-family:var(--rubrik);font-size:var(--t-tal);font-weight:700;letter-spacing:-0.02em;font-variant-numeric:tabular-nums}
.falt span{color:var(--text-svag);font-size:var(--t-etikett)}
.val{display:grid;gap:8px}
.val span{height:52px;border-radius:18px;background:var(--yta-hog);display:grid;place-items:center;font-weight:600}
.val span.vald{background:var(--accent-yta);color:var(--pa-accent-yta);box-shadow:inset 0 0 0 2px var(--accent)}
.chip{display:inline-flex;align-items:center;gap:6px;height:40px;margin:4px 0;padding:0 16px;border-radius:999px;background:var(--yta);box-shadow:inset 0 0 0 1px var(--kontur);font-size:var(--t-etikett);font-weight:600;white-space:nowrap}
.chip.vald{background:var(--accent-yta);color:var(--pa-accent-yta);box-shadow:none;padding-left:10px}
.chip .ikon{width:18px;height:18px}
.chips{display:flex;flex-wrap:wrap;gap:0 8px}
.aktivchip{display:inline-flex;align-items:center;gap:2px;height:40px;margin:4px 0;padding:0 4px 0 14px;border-radius:999px;background:var(--accent-yta);color:var(--pa-accent-yta);font-size:var(--t-etikett);font-weight:600;white-space:nowrap}
.aktivchip .x{width:32px;height:32px;display:grid;place-items:center;border-radius:50%}
`

export const sida = ({ innehall, kant = true, rot = null, klass = '' }) => `<!doctype html><html lang="sv"><head><meta charset="utf-8"><link rel="stylesheet" href="${TOKENS}"><style>${TYPSNITT}${palettCss()}${R2STIL}${R3STIL}${STIL}${rot ? `:root{--rot:${rot}}` : ''}</style></head><body class="${klass}">${innehall}${kant ? '<div class="skarmkant"><span>Första skärmen slutar här</span></div>' : ''}</body></html>`

/* ---------- Små byggdelar ---------- */
export const r = (innehall, klass = '', stil = '') => `<section class="ruta ${klass}" style="${stil}">${innehall}</section>`
export const etikett = (ikon, text, hoger = '') => `<div class="r-etikett"><span class="flex">${ik(ikon, { storlek: 18, fylld: true })}${text}</span>${hoger}</div>`
export const iruta = (namn, fylld = true, klass = '') => `<span class="ikonruta ${klass}">${ik(namn, { fylld })}</span>`
export const topp4 = (titel, under, hoger = '') => `<header class="topp"><div><h1>${titel}</h1>${under ? `<div class="under">${under}</div>` : ''}</div>${hoger}</header>`

/** Rundmätare (från B): samma regler som den vågräta. Fylld båge = ätet, randig = planerat, två streck = målintervallet. */
export function rundmatare({ max, fyll, plan, mal, storlek = 132, tal: t = '≈ 420', under = 'kcal ätet' }) {
  const R = storlek / 2 - 12, c = storlek / 2, start = 135, svep = 270
  const pkt = (v) => { const a = ((start + (svep * Math.min(v, max)) / max) * Math.PI) / 180; return [c + R * Math.cos(a), c + R * Math.sin(a)] }
  const bage = (fran, till) => { if (till <= fran) return ''; const [x1, y1] = pkt(fran), [x2, y2] = pkt(till); const stor = ((till - fran) / max) * svep > 180 ? 1 : 0; return `M${x1.toFixed(1)} ${y1.toFixed(1)} A ${R} ${R} 0 ${stor} 1 ${x2.toFixed(1)} ${y2.toFixed(1)}` }
  const streck = (v) => { const a = ((start + (svep * v) / max) * Math.PI) / 180; return `<line x1="${(c + (R - 8) * Math.cos(a)).toFixed(1)}" y1="${(c + (R - 8) * Math.sin(a)).toFixed(1)}" x2="${(c + (R + 9) * Math.cos(a)).toFixed(1)}" y2="${(c + (R + 9) * Math.sin(a)).toFixed(1)}" stroke="var(--text)" stroke-width="2.5" stroke-linecap="round"/>` }
  return `<svg width="${storlek}" height="${storlek}" viewBox="0 0 ${storlek} ${storlek}" style="display:block;margin:4px auto -14px" role="img" aria-label="Energi ${t} ${under}"><defs><pattern id="rand" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="3" height="6" fill="var(--data-svag)"/></pattern></defs>
    <path d="${bage(0, max)}" fill="none" stroke="var(--spar)" stroke-width="14" stroke-linecap="round"/>
    ${plan ? `<path d="${bage(0, plan)}" fill="none" stroke="url(#rand)" stroke-width="14" stroke-linecap="round"/>` : ''}
    ${fyll ? `<path d="${bage(0, fyll)}" fill="none" stroke="var(--data)" stroke-width="14" stroke-linecap="round"/>` : ''}
    ${streck(mal[0])}${streck(mal[1])}
    <text x="${c}" y="${c + 4}" text-anchor="middle" style="font:700 ${t.length > 6 ? 1.125 : 1.375}rem var(--rubrik);font-variant-numeric:tabular-nums;letter-spacing:-0.02em" fill="var(--text)">${t}</text>
    <text x="${c}" y="${c + 22}" text-anchor="middle" style="font:500 var(--t-liten) var(--typsnitt)" fill="var(--text-svag)">${under}</text></svg>`
}
