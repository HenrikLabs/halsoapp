// Data och vardag i B:s anda: Idag (före och efter registrering), morgonregistreringen, Vecka, Handla, Insikter och Vikt.
// Neutrala rutor, stora tal i Bricolage, data i blågrått, gran bara på knappar. Inga mörka eller tonade kort.
import {
  ik, i20, pil, nerpil, status, lank, mark, sek, maltid, matare, minigraf, viktgraf, tal, trend14, vag14, trend28, vag28,
  avsnitt, rad, ikonknapp, stjarnor, utvFlikar, forandring, grafForklaring, veckodagar, veckaForklaring, meny,
  r, etikett, iruta, topp4, rundmatare, RECEPT,
} from './grund.mjs'
import { receptbild } from './illustrationer.mjs'

const tumme = (namn, foto = true) => { const rc = RECEPT.find((x) => x.namn === namn); return `<span class="bildram" style="width:64px;border-radius:14px;flex:none">${receptbild(rc, { foto, bredd: 160 })}</span>` }

/* ---------- Idag ---------- */
const toppIdag = topp4('Torsdag 10 december', 'Vecka 50 · Hösten 2026, vecka 9', `<span class="ikonknappar">${ikonknapp('settings')}</span>`)

const energiRuta = ({ fore = false } = {}) => r(`${etikett('local_fire_department', 'Energi')}
  ${rundmatare(fore ? { max: 2400, fyll: 0, plan: 1700, mal: [1850, 2050], tal: '–', under: 'inget ätet' } : { max: 2400, fyll: 420, plan: 1700, mal: [1850, 2050] })}
  <div class="liten svag" style="text-align:center">mål ${tal(1850)}–${tal(2050)}</div>
  <div class="matare-text mt3"><span>Protein</span><b>${fore ? '–' : '≈ 28 g'}</b></div>
  ${matare({ max: 200, fyll: fore ? 0 : 28, plan: 114, mal: [140, 170] })}<div class="liten svag mt2">mål 140–170 g</div>`)

const stegRuta = ({ fore = false } = {}) => r(`${etikett('steps', 'Steg i går')}
  ${fore ? `<div class="rtal svag">–</div><div class="liten svag mt1">saknas</div>` : `<div class="rtal">${tal(8280)}</div><div class="liten svag mt1">mål ${tal(8000)}</div>`}
  <div style="margin-top:22px">${matare({ max: 10000, fyll: fore ? 0 : 8280, mal: 8000 })}</div>
  <div class="liten svag" style="margin-top:22px">Snitt 7 dagar</div><div class="rnamn tal" style="margin-top:2px">${tal(7140)}</div>`)

const nastaRuta = ({ fore = false } = {}) => r(`${etikett('restaurant', 'Nästa måltid', `<span class="svag">${i20('chevron_right')}</span>`)}
  <div class="rnamn mt3">${fore ? 'Frukost' : 'Lunch'}</div><div class="mt1">${fore ? 'Gröt med bär' : 'Matsal, normal'}</div>
  <div class="etikett svag mt2 flex" style="gap:6px">${mark('plan')}${fore ? '≈ 420' : '≈ 720'} kcal</div>`)

const passRuta = () => r(`${etikett('sports_gymnastics', 'Pass i dag', `<span class="ikonknapp" style="margin:-12px -12px -12px 0;color:var(--accent)" aria-label="Lägg till pass">${i20('add')}</span>`)}
  <div class="rnamn mt3">Kroppsvikt A</div><div class="svag mt1">25 min</div>
  <span class="knapp sekundar liten mt3" style="padding:0 18px 0 14px">${i20('check')}Klar</span>`)

const attGora = () => avsnitt('Att göra <small>2</small>', `<div class="lista">
  ${rad({ vanster: iruta('ac_unit'), titel: 'Ta fram köttfärslasagne ur frysen', sub: 'Till lunch i morgon', pil: pil() })}
  <div class="rad block" style="padding-top:var(--s-2);padding-bottom:var(--s-2)">
    <div class="flex">${iruta('star')}<div style="flex:1">Hur smakade pastan i går?</div><span class="ikonknapp" style="margin-right:-12px;color:var(--text-svag)">${ik('close')}</span></div>
    <div style="padding-left:56px">${stjarnor()}</div></div></div>`)

const matIdag = (fore = false) => avsnitt('Mat i dag', `<div class="lista kompakt">
    ${maltid('Frukost', fore ? 'plan' : 'aten', 'Gröt med bär', fore ? '≈ 420' : '420', fore)}
    ${maltid('Lunch', 'plan', 'Matsal, normal', '≈ 720', true)}
    ${maltid('Middag', 'plan', 'Pasta med kalkonfärssås', '≈ 560', true)}
  </div>
  <div class="mellan" style="align-items:flex-start"><div class="forklaring"><span>${mark('aten')}ätet</span><span>${mark('plan')}planerat</span><span>≈ uppskattat</span></div><span style="margin-top:4px">${sek('Lägg till')}</span></div>`, { hoger: lank('Vecka') })

export const idag = () => `<main class="sida">
  ${toppIdag}
  <div class="rutnat mt2">
    ${r(`${etikett('monitor_weight', 'Trendvikt', `<span class="svag">${i20('chevron_right')}</span>`)}
      <div class="jattetal">90,0<small>kg</small></div>
      <div class="statusrad">${status('trending_down', '−0,6 kg senaste veckan', 'data')}</div>
      ${minigraf(trend14, { punkter: vag14, hojd: 48, bredd: 336 })}
      <div class="ht-fot"><span class="bock">${ik('check', { storlek: 16 })}</span><span style="flex:1">I morse <b class="tal">89,6 kg</b> · steg i går <b class="tal">${tal(8280)}</b></span><span class="svag">${i20('chevron_right')}</span></div>`, 'bred')}
    ${energiRuta()}${stegRuta()}${nastaRuta()}${passRuta()}
  </div>
  ${attGora()}
  ${matIdag()}
</main>${meny('idag')}`

export const idagFore = () => `<main class="sida">
  ${toppIdag}
  <div class="rutnat mt2">
    ${r(`${etikett('wb_twilight', 'I morse')}
      <div class="rnamn" style="font-size:var(--t-sidrubrik);margin-top:8px;line-height:1.1">God morgon</div>
      <div class="statusrad" style="flex-direction:column;gap:6px;margin-top:12px">${status('radio_button_unchecked', 'Vikt i dag saknas', 'svag')}${status('radio_button_unchecked', 'Steg i går saknas', 'svag')}</div>
      <div class="liten svag mt3">Senaste trendvikt 90,1 kg i går</div>
      <span class="knapp primar bred mt4" style="height:56px">${ik('edit_note', { fylld: true })}Registrera morgonen</span>`, 'bred')}
    ${energiRuta({ fore: true })}${stegRuta({ fore: true })}${nastaRuta({ fore: true })}${passRuta()}
  </div>
  ${attGora()}
  ${matIdag(true)}
</main>${meny('idag')}`

/* ---------- Morgonregistreringen (bottenark över Idag) ---------- */
const val = (lista, vald, kol = lista.length) => `<div class="val" style="grid-template-columns:repeat(${kol},1fr)">${lista.map((t) => `<span class="${t === vald ? 'vald' : ''}">${t}</span>`).join('')}</div>`
const faltrad = (namn, varde, enhet, aktiv = false) => `<div class="mellan mt3"><span class="halvfet">${namn}</span><div class="falt ${aktiv ? 'aktiv' : ''}" style="width:200px"><b>${varde}</b><span>${enhet}</span></div></div>`
export const registrering = () => `<div style="height:915px;overflow:hidden;position:relative">
  <div style="filter:none">${idagFore().replace(/<nav[\s\S]*<\/nav>/, '')}</div>
  <div class="sloja" style="position:absolute"></div>
  <div class="ark" style="position:absolute;top:64px;bottom:0;padding-bottom:0;display:flex;flex-direction:column">
    <div class="handtag"></div>
    <div class="ark-titel"><b>Registrera</b>${ikonknapp('close')}</div>
    <div style="flex:1;overflow:hidden">
      <div class="avsnitt-titel" style="font-size:var(--t-brod);margin-top:12px">I morse <span class="svag" style="font-family:var(--typsnitt);font-weight:500">· tor 10 dec</span></div>
      ${faltrad('Vikt', '89,6', 'kg', true)}
      ${faltrad('Sömn', '7,4', 'tim')}
      <div class="etikett halvfet mt4">Hur sov du?</div><div class="mt2">${val(['1', '2', '3', '4', '5'], '4')}</div>
      <div class="liten svag mt1">1 = dåligt, 5 = bra</div>
      <div class="avsnitt-titel" style="font-size:var(--t-brod);margin-top:24px">I går <span class="svag" style="font-family:var(--typsnitt);font-weight:500">· ons 9 dec</span></div>
      ${faltrad('Steg', tal(8280), 'steg')}
      <div class="etikett halvfet mt4">Följde du kostplanen i går?</div><div class="mt2">${val(['Ja', 'Delvis', 'Nej'], 'Ja')}</div>
      <div class="etikett halvfet mt4">Alkoholfri dag?</div><div class="mt2">${val(['Ja', 'Nej'], '')}</div>
    </div>
    <div class="blad-fot" style="padding:12px 0 20px;background:var(--bakgrund);box-shadow:0 -1px 0 var(--avdelare);margin:0 calc(-1 * var(--sidmarginal));padding-left:var(--sidmarginal);padding-right:var(--sidmarginal)"><span class="knapp primar bred" style="height:56px">Spara</span></div>
  </div></div>`

/* ---------- Vecka ---------- */
const remsa = () => `<div class="remsa">${veckodagar.map(([d, n, m, kcal, l]) => `<div class="${l === 'idag' ? 'idag' : ''}">
  <div class="liten ${l === 'idag' ? 'halvfet' : 'svag'}">${l === 'idag' ? 'I dag' : d}</div><div class="n tal">${n}</div>
  <div class="mk">${m.map((x) => mark(x)).join('')}</div>
  <div class="liten tal ${l === 'varit' ? 'halvfet' : 'plan-kcal'}" style="margin-top:6px;white-space:nowrap;letter-spacing:-0.04em;font-size:13px">${kcal}</div></div>`).join('')}</div>`
const dagsrad = (d, kcal, prickar, sub = '') => `<div class="rad"><div class="huvud"><div class="halvfet">${d}</div>${sub ? `<div class="sub">${sub}</div>` : ''}</div><span class="flex" style="gap:6px">${prickar.map((x) => mark(x)).join('')}</span><div class="hoger etikett" style="width:76px">${kcal}</div><span class="pil">${nerpil()}</span></div>`
const dagHuvud = (t, extra = '', kcal = '') => `<div class="avsnitt-huvud"><div class="flex" style="gap:10px"><span class="avsnitt-titel">${t}</span>${extra}</div><span class="flex" style="gap:var(--s-3)">${kcal ? `<span class="plan-kcal etikett tal">${kcal}</span>` : ''}${sek('Lägg till')}</span></div>`
const kpiRuta = (v, e, ikon) => r(`<div class="r-etikett"><span class="flex">${ik(ikon, { storlek: 18, fylld: true })}</span></div><div class="rnamn tal mt2" style="white-space:nowrap">${v}</div><div class="liten svag mt1">${e}</div>`, '', 'padding:14px 14px 12px')
const pass = (n) => `<div class="rad"><span class="typ">Pass</span>${mark('plan')}<div class="huvud">${n}</div></div>`
const VECKASTIL = `<style>
.remsa{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:3px}
.remsa>div{min-width:0;text-align:center;padding:10px 0;border-radius:18px;background:var(--yta-hog)}
.remsa .idag{background:var(--yta);box-shadow:inset 0 0 0 2px var(--accent)}
.remsa .idag .halvfet{color:var(--accent)}
.remsa .n{font-family:var(--rubrik);font-weight:700;font-size:22px;line-height:1.1}
.remsa .mk{display:flex;flex-direction:column;align-items:center;gap:5px;margin-top:8px;height:46px;justify-content:center}
.dag-idag{box-shadow:inset 0 0 0 2px var(--accent),var(--skugga)!important}
</style>`

export const vecka = ({ foto = true } = {}) => `${VECKASTIL}<main class="sida">
  ${topp4('Vecka 50', '7–13 december', `<span class="knapp primar liten" style="margin-top:4px">${i20('add')}Planera</span>`)}
  <div class="mellan" style="margin:-4px 0 4px -12px">${lank('Förra', 'chevron_left', true)}${lank('Nästa')}</div>
  ${r(`${remsa()}${veckaForklaring}`, '', 'padding:12px')}
  <div class="rutnat mt3" style="grid-template-columns:repeat(auto-fit,minmax(6.8rem,1fr));gap:10px">${kpiRuta(`≈ ${tal(1730)}`, 'kcal per dag', 'local_fire_department')}${kpiRuta('≈ 118 g', 'protein per dag', 'egg_alt')}${kpiRuta('3 av 6', 'pass klara', 'directions_walk')}</div>
  <div class="pillrad">${`<span class="pill">${ik('kitchen', { storlek: 18, fylld: true })}Kyl och frys <span class="antal">5</span></span><span class="pill">${ik('edit_note', { storlek: 18, fylld: true })}Veckorapport</span>`}</div>
  ${avsnitt('Har varit', `<div class="lista delad">${dagsrad('Mån 7', tal(1730), ['aten', 'aten', 'aten'])}${dagsrad('Tis 8', tal(1730), ['aten', 'aten', 'aten'])}${dagsrad('Ons 9', `≈ ${tal(1900)}`, ['aten', 'aten', 'aten'], 'Restaurang till middag')}</div>`)}
  <section class="avsnitt">${dagHuvud('Torsdag 10', '', `≈ ${tal(1700)}`)}
  <div class="lista kompakt dag-idag">
    ${maltid('Frukost', 'aten', 'Gröt med bär', '420')}
    ${maltid('Lunch', 'plan', 'Matsal, normal', '≈ 720', true)}
    ${maltid('Middag', 'plan', 'Pasta med kalkonfärssås', '≈ 560', true)}
    ${pass('Kroppsvikt A · 25 min')}
  </div></section>
  <section class="avsnitt">${dagHuvud('Fredag 11', '', `≈ ${tal(1620)}`)}
  <div class="lista kompakt">
    ${maltid('Frukost', 'plan', 'Gröt med bär', '≈ 420', true)}
    ${maltid('Lunch', 'plan', 'Köttfärslasagne', '≈ 640', true)}
    ${maltid('Middag', 'plan', 'Pasta med kalkonfärssås', '≈ 560', true)}
  </div></section>
  <section class="avsnitt">${dagHuvud('Lördag 12', '', `≈ ${tal(1730)}`)}
  <div class="lista kompakt">
    ${rad({ vanster: tumme('Kycklingtacos i ugn', foto), titel: '<span class="halvfet">Laga: Kycklingtacos i ugn</span>', sub: '2 portioner · 35 min', pil: pil() })}
    ${maltid('Frukost', 'plan', 'Helgfrukost', '≈ 520', true)}
    ${maltid('Lunch', 'plan', 'Pasta med kalkonfärssås', '≈ 560', true)}
    ${maltid('Middag', 'plan', 'Kycklingtacos i ugn', '≈ 650', true)}
    ${pass('Simning · 52 × 25 m')}
  </div></section>
</main>${meny('vecka')}`

/* ---------- Handla ---------- */
const vara = (namn, mangd, sub = '') => `<div class="rad"><span class="kryss"></span><div class="huvud"><div>${namn}</div>${sub ? `<div class="sub">${sub}</div>` : ''}</div><div class="hoger">${mangd}</div></div>`
const kategori = (namn, varor) => `<section class="avsnitt" style="margin-top:20px"><div class="avsnitt-huvud" style="min-height:40px"><span class="avsnitt-titel" style="font-size:18px">${namn}</span><span class="etikett svag">${varor.length}</span></div><div class="lista delad indrag2">${varor.map((v) => vara(...v)).join('')}</div></section>`
export const handla = () => `<style>.kryss{width:24px;height:24px;border-radius:50%;box-shadow:inset 0 0 0 2px var(--kontur);flex:none;margin:12px}.rad:has(.kryss){padding-left:4px}.lista.indrag2 .rad+.rad::before{left:52px!important}</style><main class="sida">
  ${topp4('Handla', 'tor 10 dec – sön 13 dec · 2 rätter', `<span class="ikonknappar">${ikonknapp('ios_share')}${ikonknapp('more_vert')}</span>`)}
  ${r(`<div class="matare-text"><span><b>18 av 19</b> kvar</span><span class="svag">1 i korgen</span></div>${matare({ max: 19, fyll: 1, tunn: true })}`, '', 'padding:14px 18px 16px;margin-top:8px')}
  ${kategori('Frukt och grönt', [['bananer', '6 st', 'varje vecka'], ['gul lök', '1 st'], ['isbergssallad', '¼ st'], ['potatis', '800 g'], ['tomat', '1 ½ st']])}
  ${kategori('Kött och chark', [['kycklingfilé', '850 g', '2 rätter']])}
  ${kategori('Mejeri och ägg', [['gräddfil 12 %', '1 dl'], ['kvarg naturell', '1 kg', 'varje vecka'], ['matlagningsgrädde 7 %', '2,5 dl'], ['mjölk 1,5 %', '2 l', 'varje vecka'], ['riven ost 17 %', '140 g', '2 rätter']])}
  ${kategori('Bröd', [['tortillabröd', '4 st']])}
  ${kategori('Kolla hemma', [['salt', '1 tsk'], ['svartpeppar', 'efter behov']])}
  <div class="lista mt4">${rad({ vanster: iruta('shopping_basket', false), titel: 'I korgen', sub: 'Kaffe', hoger: '<span class="svag">1</span>', pil: nerpil() })}</div>
  <div style="position:absolute;right:20px;top:735px"><span class="knapp sekundar" style="box-shadow:var(--skugga)">${ik('add')}Lägg till vara</span></div>
</main>${meny('handla')}`

/* ---------- Insikter ---------- */
export const insikter = () => `<main class="sida">
  ${topp4('Utveckling', 'Hösten 2026 · vecka 9')}
  ${utvFlikar('Insikter')}
  <div class="rutnat">
  ${r(`${etikett('speed', 'Takt, senaste 3 veckorna')}
    <div class="jattetal">−0,6<small>kg per vecka</small></div>
    <div class="statusrad" style="flex-direction:column;gap:4px">${status('check_circle', 'I linje med planen', 'data')}${status('', 'Troligen mellan −0,5 och −0,8 kg per vecka', 'svag')}</div>
    <div class="segment litet"><span class="vald">4 veckor</span><span>3 månader</span></div>
    ${viktgraf({ bredd: 336 })}${grafForklaring}`, 'bred')}
    ${r(`${etikett('local_fire_department', 'Förbränning')}<div class="rtal">≈ ${tal(2590)}</div><div class="liten svag mt1">kcal per dag</div>`)}
    ${r(`${etikett('task_alt', 'Följsamhet')}<div class="rtal">92<small>%</small></div><div class="liten svag mt1">senaste 3 veckorna</div>`)}
    ${r(`${etikett('event', 'Prognos')}<div class="flex" style="align-items:baseline;gap:10px;flex-wrap:wrap"><div class="rtal">88<small>kg</small></div><div class="etikett">troligen vecka 2–4</div></div><div class="liten svag mt1">med samma takt som nu</div>`, 'bred')}
  </div>
  ${avsnitt('Förslag <small>1</small>', r(`<div class="mellan" style="margin:-12px 0 -8px"><span class="flex halvfet">${iruta('lightbulb', false)}Stegsnittet har minskat</span><span class="lank" style="margin-right:-12px">Därför${i20('chevron_right')}</span></div>
      <div class="mt4"><div class="matare-text"><span>Nu <b>${tal(6200)}</b> steg per dag</span><span class="svag">mål ${tal(8000)}</span></div>${matare({ max: 10000, fyll: 6200, mal: 8000 })}</div>
      <div class="etikett svag mt3">Förut ${tal(8300)}. Att komma tillbaka motsvarar ungefär 90 kcal per dag.</div>
      <div class="knapprad mt3"><span class="knapp primar liten" style="padding:0 20px">Uppfattat</span><span class="knapp text liten">Påminn nästa vecka</span></div>`))}
  ${avsnitt('Förändringar', `<div class="lista">
    ${forandring(iruta('wine_bar', false), 'Alkohol', '4', '15', 'drycker', 4, 15, 16)}
    ${forandring(iruta('cookie', false), 'Extra', '4', '7', 'gånger', 4, 7, 16)}
    ${forandring(iruta('monitor_weight', false), 'Dagar med vikt', '14', '10', 'av 14', 14, 10, 14)}
    ${forandring(iruta('exercise', false), 'Träningspass', '8', '10', 'pass', 8, 10, 12)}
  </div>`, { under: 'Senaste 14 dagarna mot de 14 dagarna före' })}
  ${avsnitt('Mer', `<div class="lista">
    ${rad({ vanster: iruta('history', false), titel: 'Energimålet sänktes 150 kcal', sub: '9 nov · takten nu −0,6, före −0,3', pil: pil() })}
    ${rad({ vanster: iruta('military_tech', false), titel: 'Milstolpar', sub: 'Senast: 17 armhävningar, 3 dec', hoger: '<span class="svag">3</span>', pil: pil() })}
    ${rad({ vanster: iruta('fact_check', false), titel: 'Underlag', sub: '17 av 21 dagar med vikt, 16 kompletta', pil: pil() })}
    ${rad({ vanster: iruta('function', false), titel: 'Så räknas detta', pil: pil() })}
  </div>`)}
</main>${meny('utveckling')}`

/* ---------- Vikt ---------- */
const veckorad = (v, medel, and, dagar) => `<div class="rad"><div class="huvud halvfet">${v}</div><div class="hoger tal" style="width:84px">${medel}</div><div class="hoger tal svag" style="width:48px">${and}</div><div class="hoger etikett svag" style="width:52px">${dagar}</div><span class="pil">${nerpil()}</span></div>`
export const vikt = () => `<main class="sida">
  ${topp4('Utveckling', 'Hösten 2026 · vecka 9')}
  ${utvFlikar('Vikt')}
  <div class="rutnat">
  ${r(`${etikett('monitor_weight', 'Trendvikt')}
    <div class="jattetal">90,0<small>kg</small></div>
    <div class="statusrad" style="flex-direction:column;gap:4px">${status('trending_down', '−0,6 kg senaste veckan', 'data')}${status('', '−5,1 kg sedan Hösten 2026 startade', 'svag')}</div>
    <div class="segment litet"><span class="vald">4 v</span><span>3 mån</span><span>1 år</span><span>Allt</span></div>
    ${viktgraf({ trend: trend28, vagningar: vag28, band: null, framat: 0, bredd: 336, lo: 88.6, hi: 92.6, xEtiketter: [[0, '13 nov'], [27, '10 dec']] })}
    <div class="forklaring" style="padding-left:0"><span><i style="width:16px;height:3px;background:var(--data);border-radius:2px;display:inline-block"></i>trend</span><span><i style="width:7px;height:7px;border-radius:50%;background:var(--data-svag);display:inline-block"></i>vägning</span></div>`, 'bred')}
    ${r(`${etikett('date_range', '7-dagarsmedel')}<div class="rtal">89,5<small>kg</small></div><div class="liten svag mt1">5 vägningar</div>`)}
    ${r(`${etikett('wb_twilight', 'I morse')}<div class="rtal">89,6<small>kg</small></div><div class="liten svag mt1">vägd 06.40</div>`)}
    ${r(`${etikett('flag', 'Målvikt')}<div class="flex" style="align-items:baseline;gap:10px;flex-wrap:wrap"><div class="rtal">84,0<small>kg</small></div><div class="etikett svag">6,0 kg kvar</div></div>`, 'bred')}
  </div>
  ${avsnitt('Vecka för vecka', `<div class="lista delad">
    <div class="rad liten svag" style="min-height:40px"><div class="huvud">Vecka</div><div class="hoger" style="width:84px">Medel</div><div class="hoger" style="width:48px">Ändr.</div><div class="hoger" style="width:52px">Dagar</div><span style="width:24px"></span></div>
    ${veckorad('v 50', '89,5 kg', '−0,4', '3 av 4')}${veckorad('v 49', '89,9 kg', '−0,6', '5 av 7')}${veckorad('v 48', '90,5 kg', '−0,6', '6 av 7')}${veckorad('v 47', '91,1 kg', '−0,7', '7 av 7')}${veckorad('v 46', '91,8 kg', '−0,4', '7 av 7')}
  </div><div class="fotnot">Tryck på en vecka för att se och ändra dagarna. Steg finns under Aktivitet.</div>`)}
</main>${meny('utveckling')}`

export const vyer = { idag, 'idag-fore': idagFore, registrering, vecka, handla, insikter, vikt }
