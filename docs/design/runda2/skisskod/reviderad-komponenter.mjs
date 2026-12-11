// Byggstenar för de reviderade skisserna i designrunda 2. Statisk HTML, all data påhittad.
// Bygger på appens src/stil/tokens.css. De få värden som föreslås ändras står samlade i TOKENFORSLAG
// och i README (avsnitt 2.4). Inga andra nya värden används.

/**
 * Föreslagna ändringar av tokens.css (UI-förbättringarna 1, 2, 4, 7 och 8).
 * Ljust: något mörkare varmgrå bakgrund, nästan vita kort och listor, mörkare dämpad text.
 * Mörkt: samma steg mellan ytorna, ljusare dämpad text.
 */
export const TOKENFORSLAG = `
:root{
  --gra-25:#fefdfb;
  --bakgrund:var(--gra-200);
  --yta:var(--gra-25);
  --yta-hog:var(--gra-150);
  --yta-hogst:var(--gra-300);
  --text-svag:#4d5049;
  --kontur:#7c7f77;
  --avdelare:var(--gra-150);
  --spar:var(--gra-200);
  --t-liten:0.8125rem;
  --t-avsnitt:var(--t-brod);
  --sidmarginal:20px;
  --invers-yta:var(--gra-800);
  --invers-text:var(--gra-50);
  --invers-accent:var(--gran-200);
}
@media (prefers-color-scheme: dark){:root{
  --bakgrund:#0e100e;
  --yta:#1e211e;
  --yta-hog:var(--morkgra-300);
  --yta-hogst:var(--morkgra-400);
  --text-svag:#b4b7b0;
  --avdelare:var(--morkgra-300);
  --spar:var(--morkgra-300);
  --invers-yta:var(--morkgra-900);
  --invers-text:var(--gra-900);
  --invers-accent:var(--gran-600);
}}
`

/** Värdena ovan i klartext, för kontrastkontrollen och README. */
export const FORSLAG_FARGER = {
  ljust: { bakgrund: '#eae8e2', yta: '#fefdfb', 'yta-hog': '#efede8', 'yta-hogst': '#dcd9d1', text: '#1b1d1a', 'text-svag': '#4d5049', accent: '#1d6656', 'accent-yta': '#cfe6dd', 'pa-accent-yta': '#0b3a30', data: '#3d5671', 'data-svag': '#738496', kontur: '#7c7f77', 'invers-yta': '#2a2d29', 'invers-text': '#fbfaf7', 'invers-accent': '#a9d2c3' },
  morkt: { bakgrund: '#0e100e', yta: '#1e211e', 'yta-hog': '#2b2f2b', 'yta-hogst': '#323631', text: '#e5e5e0', 'text-svag': '#b4b7b0', accent: '#8dcdb8', 'accent-yta': '#1f3b34', 'pa-accent-yta': '#cdebe0', data: '#a9bed6', 'data-svag': '#6f7d8c', kontur: '#8b8f88', 'invers-yta': '#e5e5e0', 'invers-text': '#1b1d1a', 'invers-accent': '#1d6656' },
}

export const STIL = `
*{box-sizing:border-box}
html,body{margin:0;background:var(--bakgrund);color:var(--text);font-family:var(--typsnitt);font-size:16px;line-height:1.4;-webkit-font-smoothing:antialiased}
body{width:412px;position:relative}
.tal{font-variant-numeric:tabular-nums}
.ikon{display:block;flex:none}
.svag{color:var(--text-svag)}
.liten{font-size:var(--t-liten)}
.etikett{font-size:var(--t-etikett)}
.halvfet{font-weight:var(--v-halvfet)}
.sida{padding:0 var(--sidmarginal) var(--s-6)}
.flex{display:flex;align-items:center;gap:var(--s-2)}
.mellan{display:flex;justify-content:space-between;align-items:center;gap:var(--s-2)}
.mt1{margin-top:var(--s-1)}.mt2{margin-top:var(--s-2)}.mt3{margin-top:var(--s-3)}.mt4{margin-top:var(--s-4)}.mt5{margin-top:var(--s-5)}

/* Sidhuvud */
.topp{display:flex;align-items:flex-start;justify-content:space-between;gap:var(--s-3);padding:var(--s-5) 0 var(--s-2)}
.topp h1{font-size:var(--t-rubrik);font-weight:var(--v-fet);letter-spacing:-0.01em;line-height:1.15;margin:0}
.topp .under{color:var(--text-svag);font-size:var(--t-etikett);margin-top:var(--s-1)}
.ikonknapp{width:var(--tryckyta);height:var(--tryckyta);display:grid;place-items:center;border-radius:var(--r-rund);color:var(--text);flex:none}
.ikonknappar{display:flex;margin:-8px -12px 0 0}
.appbar{display:flex;align-items:center;gap:var(--s-1);height:56px;margin:0 -12px}
.appbar .titel{flex:1;min-width:0;font-weight:var(--v-halvfet);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tillbaka{display:flex;align-items:center;gap:var(--s-1);height:var(--tryckyta);padding:0 12px;font-weight:var(--v-medel)}

/* Kort och huvudtal */
.kort{background:var(--yta);border-radius:var(--r-grupp)}
.hjalte{padding:var(--s-5) var(--s-5) var(--s-4)}
.ht-etikett{font-size:var(--t-etikett);font-weight:var(--v-medel);color:var(--text-svag);display:flex;justify-content:space-between;align-items:center;min-height:24px}
.huvudtal{display:flex;align-items:baseline;gap:6px;margin-top:2px}
.huvudtal b{font-size:var(--t-display);font-weight:var(--v-halvfet);letter-spacing:-0.03em;line-height:1.05;font-variant-numeric:tabular-nums}
.huvudtal span{font-size:var(--t-underrubrik);color:var(--text-svag);font-weight:var(--v-medel)}
.ht-fot{display:flex;align-items:center;gap:var(--s-3);min-height:var(--tryckyta);margin:var(--s-3) calc(-1 * var(--s-5)) calc(-1 * var(--s-4));padding:0 var(--s-5);border-top:1px solid var(--avdelare);font-size:var(--t-etikett)}
.bock{width:24px;height:24px;border-radius:50%;background:var(--accent);color:var(--accent-text);display:grid;place-items:center;flex:none}

/* Status: text med liten ikon, utan ram (rättning A) */
.statusrad{display:flex;flex-wrap:wrap;gap:var(--s-1) var(--s-4);margin-top:var(--s-2)}
.status{display:inline-flex;align-items:center;gap:6px;font-size:var(--t-etikett);font-weight:var(--v-medel);color:var(--text)}
.status .ikon{width:18px;height:18px;color:var(--data)}
.status.data{color:var(--data)}
.status.svag{color:var(--text-svag);font-weight:var(--v-normal)}
.status.svag .ikon{color:var(--text-svag)}
.status.accent{color:var(--accent);font-weight:var(--v-halvfet)}
.status.accent .ikon{color:var(--accent)}

/* Piller: bara för det som går att trycka på (rättning A). 36 px synligt, 48 px träffyta. */
.pillrad{display:flex;gap:var(--s-2);margin-top:var(--s-3);flex-wrap:nowrap}
.pill{display:inline-flex;align-items:center;gap:6px;height:36px;margin:6px 0;padding:0 14px 0 12px;border-radius:var(--r-rund);background:var(--yta);box-shadow:inset 0 0 0 1px var(--linje);font-size:var(--t-etikett);font-weight:var(--v-halvfet);color:var(--text);white-space:nowrap}
.pill .ikon{width:18px;height:18px;color:var(--accent)}
.pill .antal{color:var(--text-svag);font-weight:var(--v-medel)}

/* Avsnitt (UI 3: större rubrik, mörk text, mer luft ovanför) */
.avsnitt{margin-top:var(--s-5)}
.avsnitt-huvud{display:flex;justify-content:space-between;align-items:center;min-height:var(--tryckyta);gap:var(--s-2)}
.avsnitt-titel{font-size:var(--t-avsnitt);font-weight:var(--v-halvfet);color:var(--text)}
.avsnitt-titel small{font-size:var(--t-etikett);font-weight:var(--v-medel);color:var(--text-svag);margin-left:6px}
.avsnitt-under{font-size:var(--t-etikett);color:var(--text-svag);margin:-6px 0 var(--s-2)}
.lank{display:inline-flex;align-items:center;gap:2px;min-height:var(--tryckyta);padding:0 12px;margin-right:-12px;color:var(--accent);font-weight:var(--v-halvfet);font-size:var(--t-etikett);white-space:nowrap}
.lank .ikon{width:20px;height:20px}
.fotnot{font-size:var(--t-liten);color:var(--text-svag);padding:var(--s-2) var(--s-1) 0}
.forklaring{display:flex;flex-wrap:wrap;gap:var(--s-1) var(--s-4);font-size:var(--t-liten);color:var(--text-svag);padding:var(--s-3) var(--s-1) 0}
.forklaring span{display:inline-flex;align-items:center;gap:6px}

/* Listor (UI 7: färre avdelare – bara i långa listor) */
.lista{background:var(--yta);border-radius:var(--r-grupp);overflow:hidden;padding:var(--s-1) 0}
.rad{display:flex;align-items:center;gap:var(--s-3);min-height:56px;padding:var(--s-2) var(--s-4)}
.lista.delad .rad+.rad{position:relative}
.lista.delad .rad+.rad::before{content:'';position:absolute;left:var(--s-4);right:0;top:0;border-top:1px solid var(--avdelare)}
.lista.delad.indrag .rad+.rad::before{left:68px}
.rad .huvud{flex:1;min-width:0}
.rad .huvud>div:first-child{line-height:1.3}
.rad .sub{font-size:var(--t-etikett);color:var(--text-svag);margin-top:2px}
.rad .hoger{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
.rad .pil{color:var(--text-svag)}
.rad .typ{width:64px;font-size:var(--t-etikett);color:var(--text-svag);flex:none}
.rad.block{display:block;padding:var(--s-3) var(--s-4) var(--s-4)}
.kompakt .rad{min-height:var(--tryckyta)}

/* Ikonrutor (UI 4): samma storlek överallt. Handling = ljus accent, information = neutral. */
.ikonruta{width:40px;height:40px;border-radius:var(--r-falt);display:grid;place-items:center;flex:none;background:var(--yta-hog);color:var(--text)}
.ikonruta .ikon{width:22px;height:22px}
.ikonruta.handling{background:var(--accent-yta);color:var(--pa-accent-yta)}

/* Markörer för måltider */
.mark{width:12px;height:12px;border-radius:50%;flex:none;display:inline-block}
.mark.aten{background:var(--text)}
.mark.plan{box-shadow:inset 0 0 0 1.6px var(--text-svag)}
.mark.okand{border:1.6px dashed var(--text-svag)}
.mark.tom{height:2px;border-radius:1px;background:var(--kontur);width:10px}
.plan-kcal{color:var(--text-svag)}

/* Nyckeltal i rad */
.kpi{display:grid}
.kpi.k2{grid-template-columns:1fr 1fr}.kpi.k3{grid-template-columns:repeat(3,1fr)}.kpi.k4{grid-template-columns:repeat(4,1fr)}
.kpi>div{padding:var(--s-4) var(--s-3) var(--s-4) var(--s-4)}
.kpi.kort>div+div{box-shadow:inset 1px 0 0 var(--avdelare)}
.kpi.rutnat{grid-template-columns:1fr 1fr}
.kpi.rutnat>div:nth-child(n+3){box-shadow:inset 0 1px 0 var(--avdelare)}
.kpi.rutnat>div:nth-child(even){box-shadow:inset 1px 0 0 var(--avdelare)}
.kpi.rutnat>div:nth-child(4){box-shadow:inset 1px 1px 0 var(--avdelare)}
.k-tal{font-size:var(--t-underrubrik);font-weight:var(--v-halvfet);font-variant-numeric:tabular-nums;letter-spacing:-0.01em;white-space:nowrap;line-height:1.2}
.k-tal small{font-size:var(--t-etikett);font-weight:var(--v-medel);color:var(--text-svag);margin-left:3px}
.k-tal.okant{color:var(--text-svag)}
.k-etikett{font-size:var(--t-liten);color:var(--text-svag);margin-top:2px;line-height:1.3}
.kpi.k4>div{padding:var(--s-3) var(--s-2);text-align:center}

/* Mätare */
.matare{position:relative;height:10px;border-radius:var(--r-rund);background:var(--spar);margin-top:var(--s-2)}
.matare.tunn{height:6px;margin-top:0}
.matare.pa-bakgrund{background:var(--yta-hogst)}
.matare i{position:absolute;top:0;bottom:0;left:0;border-radius:var(--r-rund)}
.matare .fyll{background:var(--data)}
.matare .plan{background:repeating-linear-gradient(135deg,var(--data-svag) 0 3px,transparent 3px 6px)}
.matare .mal{position:absolute;top:-4px;bottom:-4px;border-left:2px solid var(--text);border-right:2px solid var(--text);background:var(--tryck);border-radius:2px}
.matare .streck{position:absolute;top:-4px;bottom:-4px;width:2px;background:var(--text);border-radius:1px}
.matare-text{display:flex;justify-content:space-between;align-items:baseline;gap:var(--s-2);font-size:var(--t-etikett);font-variant-numeric:tabular-nums}
.matare-text b{font-weight:var(--v-halvfet)}
.forkl-fyll{width:14px;height:8px;border-radius:4px;background:var(--data);display:inline-block}
.forkl-plan{width:14px;height:8px;border-radius:4px;background:repeating-linear-gradient(135deg,var(--data-svag) 0 3px,transparent 3px 6px);display:inline-block;box-shadow:inset 0 0 0 1px var(--data-svag)}
.forkl-mal{width:10px;height:12px;border-left:2px solid var(--text);border-right:2px solid var(--text);display:inline-block}

/* Veckopunkter (vanor) */
.punkter{display:flex;gap:6px;align-items:center}
.punkter i{width:12px;height:12px;border-radius:50%;display:block}
.punkter i.ja{background:var(--data)}
.punkter i.nej{box-shadow:inset 0 0 0 1.6px var(--data-svag)}
.punkter i.okant{border:1.6px dashed var(--data-svag)}

/* Knappar (UI 5): huvudknapp fylld, sekundär tonad med stark text, tertiär som text */
.knapp{display:inline-flex;align-items:center;justify-content:center;gap:var(--s-2);height:var(--tryckyta);padding:0 var(--s-5);border-radius:var(--r-rund);font-weight:var(--v-halvfet);font-size:var(--t-brod);white-space:nowrap}
.knapp .ikon{width:20px;height:20px}
.knapp.primar{background:var(--accent);color:var(--accent-text)}
.knapp.sekundar{background:var(--accent-yta);color:var(--pa-accent-yta)}
.knapp.text{color:var(--accent);padding:0 var(--s-3)}
.knapp.liten{height:40px;margin:4px 0;font-size:var(--t-etikett);padding:0 var(--s-4) 0 12px}
.knapp.bred{width:100%}
.knapprad{display:flex;gap:var(--s-2);align-items:center;flex-wrap:wrap}
.fast-botten{display:flex;gap:var(--s-2);padding:var(--s-3) var(--sidmarginal) var(--s-4);margin:var(--s-5) calc(-1 * var(--sidmarginal)) 0;background:var(--bakgrund);box-shadow:0 -1px 0 var(--avdelare)}
.fast-botten .knapp{flex:1}

/* Förslag */
.forslag{background:var(--accent-yta);color:var(--pa-accent-yta);border-radius:var(--r-grupp);padding:var(--s-4) var(--s-4) var(--s-2)}
.forslag .f-rubrik{display:flex;gap:var(--s-2);align-items:center;font-weight:var(--v-halvfet)}
.forslag .f-text{font-size:var(--t-etikett);margin-top:var(--s-2)}
.forslag .matare{background:rgb(255 255 255 / 0.55)}
.forslag .matare .fyll{background:var(--pa-accent-yta)}
.forslag .matare .streck{background:var(--pa-accent-yta)}
.forslag .knapp.text{color:var(--pa-accent-yta);text-decoration:underline;text-underline-offset:3px}
@media (prefers-color-scheme: dark){.forslag .matare{background:rgb(0 0 0 / 0.3)}}

/* Jämförelse förut → nu */
.staplar{display:flex;flex-direction:column;gap:4px;width:96px;flex:none}
.staplar i{height:6px;border-radius:3px;display:block}
.staplar i.fore{background:var(--yta-hogst)}
.staplar i.nu{background:var(--data)}

/* Bottenmeny */
.meny{display:grid;grid-template-columns:repeat(5,1fr);height:var(--meny-hojd);padding:var(--s-3) 0 var(--s-4);background:var(--yta);box-shadow:0 -1px 0 var(--avdelare)}
.meny div{display:flex;flex-direction:column;align-items:center;gap:var(--s-1);font-size:var(--t-liten);font-weight:var(--v-medel);color:var(--text-svag)}
.meny .p{width:56px;height:32px;border-radius:var(--r-rund);display:grid;place-items:center}
.meny .vald{color:var(--text);font-weight:var(--v-fet)}
.meny .vald .p{background:var(--accent-yta);color:var(--pa-accent-yta)}

/* Bottenark */
.sloja{position:fixed;inset:0;background:var(--sloja)}
.ark{position:fixed;left:0;right:0;bottom:0;background:var(--bakgrund);border-radius:var(--r-ark) var(--r-ark) 0 0;padding:var(--s-2) var(--sidmarginal) var(--s-5)}
.ark .handtag{width:32px;height:4px;border-radius:2px;background:var(--kontur);margin:var(--s-2) auto var(--s-2)}
.ark-titel{display:flex;justify-content:space-between;align-items:center;margin-right:-12px}
.ark-titel b{font-size:var(--t-underrubrik);font-weight:var(--v-halvfet)}

/* Snackbar med Ångra (UI 8) */
.snack{position:fixed;left:var(--s-4);right:var(--s-4);bottom:calc(var(--meny-hojd) + var(--s-3));background:var(--invers-yta);color:var(--invers-text);border-radius:var(--r-falt);min-height:52px;display:flex;align-items:center;gap:var(--s-3);padding:0 var(--s-1) 0 var(--s-4);font-size:var(--t-etikett);box-shadow:0 4px 16px rgb(0 0 0 / 0.18)}
.snack>span:first-child{flex:1}
.snack .knapp.text{color:var(--invers-accent);height:var(--tryckyta)}

/* Rubrik som stannar kvar vid rullning */
.klister{display:flex;justify-content:space-between;align-items:center;min-height:56px;margin:var(--s-5) calc(-1 * var(--sidmarginal)) 0;padding:0 var(--sidmarginal);background:var(--bakgrund)}
.klister.fast{margin-top:0;box-shadow:0 1px 0 var(--avdelare)}

/* Stegindikator */
.steg{display:flex;gap:6px;margin-top:var(--s-1)}
.steg i{flex:1;height:4px;border-radius:2px;background:var(--yta-hogst)}
.steg i.klar{background:var(--accent);opacity:.45}
.steg i.nu{background:var(--accent)}
.stegnamn{display:flex;gap:6px;font-size:var(--t-liten);color:var(--text-svag);margin-top:6px}
.stegnamn span{flex:1}
.stegnamn .nu{color:var(--text);font-weight:var(--v-halvfet)}

/* Segment (flikar i Utveckling) – går att trycka på, därför pillerform */
.segment{display:flex;background:var(--yta-hogst);border-radius:var(--r-rund);padding:4px;margin:var(--s-3) 0 var(--s-4)}
.segment span{flex:1;text-align:center;font-size:var(--t-etikett);font-weight:var(--v-halvfet);color:var(--text-svag);height:40px;line-height:40px;border-radius:var(--r-rund)}
.segment span.vald{background:var(--yta);color:var(--text);box-shadow:0 1px 2px rgb(0 0 0 / 0.08)}
.segment.litet{background:var(--yta-hog);margin:var(--s-4) 0 0}
.segment.litet span{height:36px;line-height:36px}

.graf{display:block;margin-top:var(--s-3);overflow:visible}

/* Skärmkant: var första skärmen slutar (inte en del av designen) */
.skarmkant{position:absolute;left:0;right:0;top:835px;border-top:2px dashed #c2185b;pointer-events:none;z-index:50}
.skarmkant span{position:absolute;right:8px;top:-22px;font:600 11px/1 system-ui,sans-serif;color:#fff;background:#c2185b;padding:4px 6px;border-radius:4px}
`

/* ---------- HTML-hjälpare ---------- */
/** Tal med mellanslag som tusentalsavgränsare, som i appen (1 730). */
export const tal = (v) => String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')
export const fmt = (v, d = 1) => v.toFixed(d).replace('.', ',').replace('-', '−')

export const avsnitt = (titel, innehall, { hoger = '', under = '', klass = '' } = {}) =>
  `<section class="avsnitt ${klass}"><div class="avsnitt-huvud"><div class="avsnitt-titel">${titel}</div>${hoger}</div>${under ? `<div class="avsnitt-under">${under}</div>` : ''}${innehall}</section>`

export const rad = ({ vanster = '', titel, sub = '', hoger = '', pil = '', klass = '' }) =>
  `<div class="rad ${klass}">${vanster}<div class="huvud"><div>${titel}</div>${sub ? `<div class="sub">${sub}</div>` : ''}</div>${hoger ? `<div class="hoger">${hoger}</div>` : ''}${pil ? `<span class="pil">${pil}</span>` : ''}</div>`

export const kpi = (celler, klass = 'k3') =>
  `<div class="kpi ${klass}">${celler.map(([v, etikett, enhet = '', okant = false]) => `<div><div class="k-tal${okant ? ' okant' : ''}">${v}${enhet ? `<small>${enhet}</small>` : ''}</div><div class="k-etikett">${etikett}</div></div>`).join('')}</div>`

/** Mätare: värden i samma skala (0–max). mal = [min, max] eller ett tal. */
export function matare({ max, fyll = 0, plan = 0, mal = null, tunn = false, klass = '' }) {
  const p = (v) => `${Math.max(0, Math.min(100, (v / max) * 100))}%`
  const malHtml = Array.isArray(mal) ? `<span class="mal" style="left:${p(mal[0])};width:calc(${p(mal[1])} - ${p(mal[0])})"></span>` : mal != null ? `<span class="streck" style="left:${p(mal)}"></span>` : ''
  return `<div class="matare${tunn ? ' tunn' : ''} ${klass}">${plan ? `<i class="plan" style="width:${p(plan)}"></i>` : ''}${fyll ? `<i class="fyll" style="width:${p(fyll)}"></i>` : ''}${malHtml}</div>`
}

export const punkter = (lista) => `<span class="punkter">${lista.map((s) => `<i class="${s}"></i>`).join('')}</span>`

export function meny(ik, vald) {
  const flikar = [['idag', 'today', 'Idag'], ['vecka', 'calendar_view_week', 'Vecka'], ['handla', 'shopping_basket', 'Handla'], ['recept', 'menu_book', 'Recept'], ['utveckling', 'monitoring', 'Utveckling']]
  return `<nav class="meny">${flikar.map(([id, ikon, text]) => `<div class="${id === vald ? 'vald' : ''}"><span class="p">${ik(ikon, { fylld: id === vald })}</span>${text}</div>`).join('')}</nav>`
}

/* ---------- Grafer (UI 6): tjockare linje, tydlig slutpunkt med värde, diskreta stödlinjer, läsbar axeltext ---------- */
const AXEL = 'font:13px var(--typsnitt);font-variant-numeric:tabular-nums'

/** Liten graf utan axlar, med tydlig slutpunkt. */
export function minigraf(varden, { bredd = 332, hojd = 56, punkter: pkt = null } = {}) {
  const alla = [...varden, ...(pkt ?? []).filter((v) => v != null)]
  const lo = Math.min(...alla) - 0.15, hi = Math.max(...alla) + 0.15
  const x = (i, n) => 6 + (i / (n - 1)) * (bredd - 12)
  const y = (v) => 6 + (1 - (v - lo) / (hi - lo)) * (hojd - 12)
  const linje = varden.map((v, i) => `${i ? 'L' : 'M'}${x(i, varden.length).toFixed(1)},${y(v).toFixed(1)}`).join('')
  const prickar = (pkt ?? []).map((v, i) => (v == null ? '' : `<circle cx="${x(i, pkt.length).toFixed(1)}" cy="${y(v).toFixed(1)}" r="2.4" fill="var(--data-svag)"/>`)).join('')
  const sx = x(varden.length - 1, varden.length), sy = y(varden.at(-1))
  return `<svg class="graf" width="${bredd}" height="${hojd}" viewBox="0 0 ${bredd} ${hojd}">${prickar}<path d="${linje}" fill="none" stroke="var(--data)" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${sx}" cy="${sy}" r="5.5" fill="var(--data)" stroke="var(--yta)" stroke-width="2.5"/></svg>`
}

/**
 * Viktgraf: trend, vägningar, valfritt förväntat band (med streckad prognos framåt) och etikett vid slutpunkten.
 * dagar = antal dagar med data, framat = dagar framåt för prognosen.
 */
export function viktgraf({ trend, vagningar, band = null, framat = 0, bredd = 332, hojd = 176, lo, hi, steg = 1, xEtiketter = [], markeringar = [] }) {
  const v0 = 28, h0 = 14, b = bredd - v0 - 6, hh = hojd - h0 - 26
  const n = trend.length, tot = n + framat
  const x = (i) => v0 + (i / (tot - 1)) * b
  const y = (v) => h0 + (1 - (v - lo) / (hi - lo)) * hh
  let s = `<svg class="graf" width="${bredd}" height="${hojd}" viewBox="0 0 ${bredd} ${hojd}" style="${AXEL}">`
  for (let v = Math.ceil(lo); v <= hi; v += steg) s += `<line x1="${v0}" x2="${bredd}" y1="${y(v)}" y2="${y(v)}" stroke="var(--linje)" stroke-dasharray="3 4"/><text x="0" y="${y(v) + 4.5}" fill="var(--text-svag)">${v}</text>`
  for (const m of markeringar) s += `<line x1="${x(m.i)}" x2="${x(m.i)}" y1="${h0}" y2="${h0 + hh}" stroke="var(--kontur)" stroke-dasharray="2 3"/><text x="${x(m.i) + 5}" y="${h0 + 11}" fill="var(--text-svag)">${m.text}</text>`
  if (band) {
    const yta = (lista, start) => {
      const upp = lista.map(([a], i) => `${i ? 'L' : 'M'}${x(start + i).toFixed(1)},${y(a).toFixed(1)}`).join('')
      const ner = lista.map(([, c], i) => `L${x(start + i).toFixed(1)},${y(c).toFixed(1)}`).reverse().join('')
      return `${upp}${ner}Z`
    }
    s += `<path d="${yta(band.slice(0, n), 0)}" fill="var(--data-band)"/>`
    if (framat) {
      const fram = band.slice(n - 1)
      s += `<path d="${yta(fram, n - 1)}" fill="var(--data-band)" opacity=".55"/>`
      s += `<path d="${fram.map(([a], i) => `${i ? 'L' : 'M'}${x(n - 1 + i).toFixed(1)},${y(a).toFixed(1)}`).join('')}" fill="none" stroke="var(--data-svag)" stroke-dasharray="4 4" stroke-width="1.5"/>`
      s += `<path d="${fram.map(([, c], i) => `${i ? 'L' : 'M'}${x(n - 1 + i).toFixed(1)},${y(c).toFixed(1)}`).join('')}" fill="none" stroke="var(--data-svag)" stroke-dasharray="4 4" stroke-width="1.5"/>`
    }
  }
  vagningar.forEach((v, i) => { if (v != null) s += `<circle cx="${x(i)}" cy="${y(v)}" r="2.8" fill="var(--data-svag)"/>` })
  s += `<path d="${trend.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('')}" fill="none" stroke="var(--data)" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>`
  const sx = x(n - 1), sy = y(trend.at(-1))
  s += `<circle cx="${sx}" cy="${sy}" r="6" fill="var(--data)" stroke="var(--yta)" stroke-width="2.5"/>`
  s += `<text x="${sx - 10}" y="${sy - 12}" text-anchor="end" fill="var(--data)" font-weight="700" font-size="15" stroke="var(--yta)" stroke-width="4" paint-order="stroke" stroke-linejoin="round">${fmt(trend.at(-1))}</text>`
  xEtiketter.forEach(([i, t]) => (s += `<text x="${x(i)}" y="${hojd - 4}" text-anchor="${i === 0 ? 'start' : i === tot - 1 ? 'end' : 'middle'}" fill="var(--text-svag)">${t}</text>`))
  return s + '</svg>'
}

export const sida = ({ tokens, stil, innehall, kant = true }) => `<!doctype html><html lang="sv"><head><meta charset="utf-8"><link rel="stylesheet" href="${tokens}"><style>${TOKENFORSLAG}${stil}</style></head><body>${innehall}${kant ? '<div class="skarmkant"><span>Första skärmen slutar här</span></div>' : ''}</body></html>`
