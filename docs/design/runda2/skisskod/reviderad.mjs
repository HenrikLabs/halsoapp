// Reviderade skisser i designrunda 2, i ljust och mörkt läge. Statisk HTML, all data påhittad.
// Kör: SKISS_PAKET=<mapp med node_modules> node docs/design/runda2/skisskod/reviderad.mjs [utmapp] [namn,namn]
// Kräver paketet @material-symbols/svg-400 (Apache 2.0) i SKISS_PAKET och Playwright. Inget av det ingår i appen.
import { writeFileSync, mkdirSync, mkdtempSync } from 'node:fs'
import { join, dirname, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'
import { skapaIkoner } from './komponenter.mjs'
import { STIL, avsnitt, rad, kpi, matare, punkter, meny, minigraf, viktgraf, sida, tal } from './reviderad-komponenter.mjs'

const require = createRequire(import.meta.url)
const { chromium } = require('playwright')
const HAR = dirname(fileURLToPath(import.meta.url))
const ROT = resolve(HAR, '../../../..')
const NM = process.env.SKISS_PAKET ?? join(HAR, 'paket/node_modules')
const UT = resolve(process.argv[2] ?? join(HAR, '../reviderad'))
const BARA = process.argv[3] ? process.argv[3].split(',') : null
const TOKENS = `file://${join(ROT, 'src/stil/tokens.css')}`
mkdirSync(UT, { recursive: true })
const ik = skapaIkoner(NM)

/* ---------- Påhittad data (samma som i första förslaget) ---------- */
let fro = 7
const slump = () => ((fro = (fro * 16807) % 2147483647) / 2147483647)
const trend28 = Array.from({ length: 28 }, (_, i) => 92.3 - (i / 27) * 2.3 + Math.sin(i / 4) * 0.05)
const vag28 = trend28.map((t, i) => ([3, 9, 13, 20, 24].includes(i) ? null : Math.round((t + (slump() - 0.5) * 1.1 - 0.25) * 10) / 10))
const band42 = Array.from({ length: 42 }, (_, i) => [92.6 - i * 0.075, 91.7 - i * 0.095])
const trend14 = trend28.slice(14)
const vag14 = vag28.slice(14)

/* ---------- Små delar ---------- */
const i18 = (namn, o = {}) => ik(namn, { storlek: 18, ...o })
const i20 = (namn, o = {}) => ik(namn, { storlek: 20, ...o })
const pil = ik('chevron_right')
const nerpil = ik('keyboard_arrow_down')
const topp = (titel, under, hoger = '') => `<header class="topp"><div><h1>${titel}</h1>${under ? `<div class="under">${under}</div>` : ''}</div>${hoger}</header>`
const ikonknapp = (namn, stil = '') => `<span class="ikonknapp" style="${stil}">${ik(namn)}</span>`
const ruta = (namn, handling = false) => `<span class="ikonruta${handling ? ' handling' : ''}">${ik(namn)}</span>`
const status = (ikon, text, klass = '') => `<span class="status ${klass}">${ikon ? ik(ikon, { storlek: 18 }) : ''}${text}</span>`
const pill = (text, ikon = '', antal = '') => `<span class="pill">${ikon ? i18(ikon) : ''}${text}${antal ? ` <span class="antal">${antal}</span>` : ''}</span>`
const lank = (text, ikon = 'chevron_right', fore = false) => `<span class="lank">${fore ? i20(ikon) : ''}${text}${fore ? '' : i20(ikon)}</span>`
const mark = (s) => `<span class="mark ${s}"></span>`
const sek = (text, ikon = 'add') => `<span class="knapp sekundar liten">${ikon ? i20(ikon) : ''}${text}</span>`
const maltid = (typ, s, namn, kcal = '', planerat = false) => `<div class="rad"><span class="typ">${typ}</span>${mark(s)}<div class="huvud">${namn}</div>${kcal ? `<div class="hoger etikett ${planerat ? 'plan-kcal' : ''}">${kcal}</div>` : ''}</div>`
const forklaringMat = `<div class="forklaring"><span>${mark('aten')}ätet</span><span>${mark('plan')}planerat</span><span>≈ uppskattat</span></div>`
const forklaringMatare = `<div class="forklaring"><span><i class="forkl-fyll"></i>ätet</span><span><i class="forkl-plan"></i>planerat</span><span><i class="forkl-mal"></i>mål</span></div>`
const utvFlikar = (vald) => `<div class="segment">${['Insikter', 'Vikt', 'Aktivitet', 'Vanor', 'Mått'].map((f) => `<span class="${f === vald ? 'vald' : ''}">${f}</span>`).join('')}</div>`
const stjarnor = `<div class="flex" style="gap:0;margin:2px 0 -4px -8px">${Array.from({ length: 5 }, () => `<span class="ikonknapp" style="color:var(--text-svag)">${ik('star', { storlek: 28 })}</span>`).join('')}</div>`

/** Energi och protein: bara ätet och mål ovanför mätarna (rättning F). */
const matareRad = (namn, atet, enhet, mal, malText, max, fyll, plan, forsta = false) => `<div class="${forsta ? '' : 'mt4'}">
  <div class="matare-text"><span>${namn} <b>${atet}</b> ${atet.startsWith('Inget') ? '' : `<span class="svag">${enhet}</span>`}</span><span class="svag">mål ${malText}</span></div>
  ${matare({ max, fyll, plan, mal })}</div>`

const VYER = {}

/* ---------- Idag ---------- */
const attGora = `${avsnitt('Att göra <small>2</small>', `<div class="lista">
    ${rad({ vanster: ruta('ac_unit', true), titel: 'Ta fram köttfärslasagne ur frysen', sub: 'Till lunch i morgon', pil })}
    <div class="rad block" style="padding-top:var(--s-2);padding-bottom:var(--s-2)">
      <div class="flex"><span class="ikonruta handling">${ik('star')}</span><div style="flex:1">Hur smakade pastan i går?</div><span class="ikonknapp" style="margin-right:-12px;color:var(--text-svag)">${ik('close')}</span></div>
      <div style="padding-left:52px">${stjarnor}</div>
    </div>
  </div>`)}`

VYER.idag = () => `<main class="sida">
  ${topp('Torsdag 10 december', 'Vecka 50 · Hösten 2026, vecka 9', `<span class="ikonknappar">${ikonknapp('settings')}</span>`)}
  <section class="kort hjalte">
    <div class="ht-etikett">Trendvikt ${i20('chevron_right')}</div>
    <div class="huvudtal"><b>90,0</b><span>kg</span></div>
    <div class="statusrad">${status('trending_down', '−0,6 kg senaste veckan', 'data')}</div>
    ${minigraf(trend14, { punkter: vag14, hojd: 52 })}
    <div class="ht-fot"><span class="bock">${ik('check', { storlek: 16 })}</span><span style="flex:1">I morse <b class="tal">89,6 kg</b> · steg i går <b class="tal">${tal(8280)}</b></span>${i20('chevron_right')}</div>
  </section>
  ${attGora}
  ${avsnitt('Mat i dag', `<div class="lista kompakt">
    ${maltid('Frukost', 'aten', 'Gröt med bär', '420')}
    ${maltid('Lunch', 'plan', 'Matsal, normal', '≈ 720', true)}
    ${maltid('Middag', 'plan', 'Pasta med kalkonfärssås', '≈ 560', true)}
    <div class="rad block" style="padding-top:var(--s-3)">
      ${matareRad('', `≈ ${tal(420)}`, 'kcal ätet', [1850, 2050], `${tal(1850)}–${tal(2050)}`, 2400, 420, 1700, true)}
      ${matareRad('', '≈ 28 g', 'protein ätet', [140, 170], '140–170 g', 200, 28, 114)}
    </div>
  </div>
  <div class="mellan" style="align-items:flex-start">${forklaringMat}<span style="margin-top:4px">${sek('Lägg till')}</span></div>`, { hoger: lank('Vecka') })}
  ${avsnitt('Aktivitet', `<div class="lista">
    ${rad({ vanster: ruta('sports_gymnastics'), titel: 'Kroppsvikt A', sub: '25 min · 4 övningar', hoger: sek('Klar', 'check') })}
    <div class="rad block" style="padding-top:var(--s-2)">
      <div class="flex">${ruta('steps')}<div style="flex:1"><div class="matare-text"><span>Steg i går <b>${tal(8280)}</b></span><span class="svag">mål ${tal(8000)}</span></div>${matare({ max: 10000, fyll: 8280, mal: 8000 })}</div></div>
    </div>
  </div>`, { hoger: lank('Pass', 'add', true) })}
</main>${meny(ik, 'idag')}`

VYER['idag-fore'] = () => `<main class="sida">
  ${topp('Torsdag 10 december', 'Vecka 50 · Hösten 2026, vecka 9', `<span class="ikonknappar">${ikonknapp('settings')}</span>`)}
  <section class="kort hjalte">
    <div class="ht-etikett">God morgon</div>
    <div style="font-size:var(--t-underrubrik);font-weight:var(--v-halvfet);margin-top:2px">Vikt och gårdagens steg</div>
    <div class="statusrad" style="flex-direction:column;gap:6px;margin-top:var(--s-3)">
      ${status('monitor_weight', 'Vikt i dag saknas', 'svag')}
      ${status('steps', 'Steg i går saknas', 'svag')}
    </div>
    <div class="knapp primar bred mt4" style="height:56px">Registrera morgonen</div>
  </section>
  ${attGora}
  ${avsnitt('Mat i dag', `<div class="lista kompakt">
    ${maltid('Frukost', 'plan', 'Gröt med bär', '≈ 420', true)}
    ${maltid('Lunch', 'plan', 'Matsal, normal', '≈ 720', true)}
    ${maltid('Middag', 'plan', 'Pasta med kalkonfärssås', '≈ 560', true)}
    <div class="rad block" style="padding-top:var(--s-3)">
      ${matareRad('', 'Inget ätet ännu', '', [1850, 2050], `${tal(1850)}–${tal(2050)} kcal`, 2400, 0, 1700, true)}
      ${matareRad('', 'Inget ätet ännu', '', [140, 170], '140–170 g protein', 200, 0, 114)}
    </div>
  </div>
  <div class="mellan" style="align-items:flex-start">${forklaringMatare}<span style="margin-top:4px">${sek('Lägg till')}</span></div>`, { hoger: lank('Vecka') })}
  ${avsnitt('Aktivitet', `<div class="lista">${rad({ vanster: ruta('sports_gymnastics'), titel: 'Kroppsvikt A', sub: '25 min · 4 övningar', hoger: sek('Klar', 'check') })}</div>`, { hoger: lank('Pass', 'add', true) })}
</main>${meny(ik, 'idag')}`

/* ---------- + Lägg till (svar 1: Aktivitet är med) ---------- */
const arkval = [
  ['cookie', 'Extra', 'Snacks, efterrätt, dryck'],
  ['wine_bar', 'Alkohol', 'Öl, vin, drink eller sprit'],
  ['nutrition', 'Mellanmål', 'Mina måltider, recept, rester'],
  ['directions_walk', 'Aktivitet', 'Pass, promenad, simning'],
  ['bookmark', 'Markera dag', 'Sjuk, resa, fest, hård träning …'],
]
const laggTillArk = (dag, redan) => `<div class="sloja"></div><div class="ark">
  <div class="handtag"></div>
  <div class="ark-titel"><b>Lägg till · ${dag}</b>${ikonknapp('close')}</div>
  <div class="lista mt2">${arkval.map(([i, t, s]) => rad({ vanster: ruta(i, true), titel: `<span class="halvfet">${t}</span>`, sub: s, pil })).join('')}</div>
  ${avsnitt('Redan tillagt i dag', `<div class="lista">${redan}</div>`, { klass: 'litet' })}
</div>`
VYER['lagg-till'] = () => VYER.idag() + laggTillArk('torsdag 10 dec',
  rad({ vanster: ruta('cookie'), titel: 'Snacks, litet · choklad', hoger: `<span class="svag etikett">≈ 150 kcal</span>`, pil }) +
  rad({ vanster: ruta('bookmark'), titel: 'Hård träning', hoger: `<span class="ikonknapp" style="margin-right:-12px;color:var(--text-svag)">${ik('close')}</span>` }))

/* ---------- Vecka ---------- */
// [dag, datum, markörer, kcal, läge] läge: 'varit' | 'idag' | 'kommer'
const veckoremsa = (dagar) => `<div style="display:grid;grid-template-columns:repeat(7,1fr);gap:0;margin:0 -8px">${dagar.map(([d, n, m, kcal, l]) => `<div style="text-align:center;padding:8px 0 10px;border-radius:14px;min-height:48px;${l === 'idag' ? 'box-shadow:inset 0 0 0 2px var(--accent)' : ''}">
  <div class="liten ${l === 'idag' ? 'halvfet' : 'svag'}" style="${l === 'idag' ? 'color:var(--accent)' : ''}">${d}</div><div class="halvfet tal" style="font-size:17px">${n}</div>
  <div style="display:flex;flex-direction:column;align-items:center;gap:5px;margin-top:8px;height:46px;justify-content:center">${m.map((x) => mark(x)).join('')}</div>
  <div class="liten tal ${l === 'varit' ? 'halvfet' : 'plan-kcal'}" style="margin-top:6px;white-space:nowrap;letter-spacing:-0.02em">${kcal}</div></div>`).join('')}</div>`
const veckaForklaring = `<div class="forklaring" style="padding:var(--s-3) var(--s-1) 0;border-top:1px solid var(--avdelare);margin-top:var(--s-2)"><span>${mark('aten')}ätet</span><span>${mark('plan')}planerat</span><span>${mark('okand')}okänt</span><span>${mark('tom')}inget planerat</span><span>≈ planerade kcal</span></div>`
const dagsrad = (d, kcal, prickar, sub = '') => `<div class="rad"><div class="huvud"><div class="halvfet">${d}</div>${sub ? `<div class="sub">${sub}</div>` : ''}</div><span class="flex" style="gap:6px">${prickar.map((x) => mark(x)).join('')}</span><div class="hoger etikett" style="width:76px">${kcal}</div><span class="pil">${nerpil}</span></div>`
const dagHuvud = (titel, extra = '', kcal = '') => `<div class="avsnitt-huvud"><div class="flex" style="gap:10px"><span class="avsnitt-titel">${titel}</span>${extra}</div><span class="flex" style="gap:var(--s-3)">${kcal ? `<span class="plan-kcal etikett tal">${kcal}</span>` : ''}${sek('Lägg till')}</span></div>`
const lagaRad = (namn, sub) => rad({ vanster: ruta('skillet', true), titel: `<span class="halvfet">Laga: ${namn}</span>`, sub, pil, klass: '' })
const frys = ik('ac_unit', { storlek: 16 }).replace('<svg', '<svg style="display:inline;vertical-align:-2px;color:var(--text-svag)"')

VYER.vecka = () => `<main class="sida">
  ${topp('Vecka 50', '7–13 december', `<span class="ikonknappar">${ikonknapp('chevron_left')}${ikonknapp('chevron_right')}</span>`)}
  <section class="kort" style="padding:var(--s-3) var(--s-3) var(--s-3);margin-top:var(--s-2)">
    ${veckoremsa([
      ['Mån', '7', ['aten', 'aten', 'aten'], tal(1730), 'varit'],
      ['Tis', '8', ['aten', 'aten', 'aten'], tal(1730), 'varit'],
      ['Ons', '9', ['aten', 'aten', 'aten'], `≈${tal(1900)}`, 'varit'],
      ['Tor', '10', ['aten', 'plan', 'plan'], `≈${tal(1700)}`, 'idag'],
      ['Fre', '11', ['plan', 'plan', 'plan'], `≈${tal(1620)}`, 'kommer'],
      ['Lör', '12', ['plan', 'plan', 'plan'], `≈${tal(1730)}`, 'kommer'],
      ['Sön', '13', ['plan', 'plan', 'plan'], `≈${tal(1690)}`, 'kommer'],
    ])}
    ${veckaForklaring}
    ${kpi([[`≈ ${tal(1730)}`, 'kcal per dag'], ['≈ 118 g', 'protein per dag'], ['3 av 6', 'pass klara']], 'k3')}
  </section>
  <div class="pillrad">${pill('Kyl och frys', 'kitchen', '5')}${pill('Veckorapport', 'edit_note')}</div>
  ${avsnitt('Har varit', `<div class="lista delad">${dagsrad('Mån 7', tal(1730), ['aten', 'aten', 'aten'])}${dagsrad('Tis 8', tal(1730), ['aten', 'aten', 'aten'])}${dagsrad('Ons 9', `≈ ${tal(1900)}`, ['aten', 'aten', 'aten'], 'Restaurang till middag')}</div>`)}
  <section class="avsnitt">${dagHuvud('Torsdag 10', status('', 'I dag', 'accent'), `≈ ${tal(1700)}`)}
  <div class="lista kompakt" style="box-shadow:inset 0 0 0 2px var(--accent)">
    ${maltid('Frukost', 'aten', 'Gröt med bär', '420')}
    ${maltid('Lunch', 'plan', 'Matsal, normal', '≈ 720', true)}
    ${maltid('Middag', 'plan', 'Pasta med kalkonfärssås', '≈ 560', true)}
    ${maltid('Pass', 'plan', 'Kroppsvikt A · 25 min')}
  </div></section>
  <section class="avsnitt">${dagHuvud('Fredag 11', '', `≈ ${tal(1620)}`)}
  <div class="lista kompakt">
    ${maltid('Frukost', 'plan', 'Gröt med bär', '≈ 420', true)}
    ${maltid('Lunch', 'plan', `Köttfärslasagne ${frys}`, '≈ 640', true)}
    ${maltid('Middag', 'plan', 'Pasta med kalkonfärssås', '≈ 560', true)}
  </div></section>
  <section class="avsnitt">${dagHuvud('Lördag 12', '', `≈ ${tal(1730)}`)}
  <div class="lista kompakt">
    ${lagaRad('Kycklingtacos i ugn', '2 portioner · 35 min')}
    ${maltid('Frukost', 'plan', 'Helgfrukost', '≈ 520', true)}
    ${maltid('Lunch', 'plan', 'Pasta med kalkonfärssås', '≈ 560', true)}
    ${maltid('Middag', 'plan', 'Kycklingtacos i ugn', '≈ 650', true)}
    ${maltid('Pass', 'plan', 'Simning · 52 × 25 m')}
  </div></section>
  <section class="avsnitt">${dagHuvud('Söndag 13', '', `≈ ${tal(1690)}`)}
  <div class="lista kompakt">
    ${lagaRad('Kycklinggratäng med potatis', '4 portioner · 1 tim')}
    ${maltid('Frukost', 'plan', 'Helgfrukost', '≈ 520', true)}
    ${maltid('Lunch', 'plan', 'Kycklingtacos i ugn', '≈ 650', true)}
    ${maltid('Middag', 'plan', 'Kycklinggratäng med potatis', '≈ 520', true)}
  </div></section>
</main>${meny(ik, 'vecka')}`

/* Vecka 1: programmet startade i måndags och nästan inget är planerat (rättning H) */
const tomRad = (typ) => `<div class="rad"><span class="typ">${typ}</span>${mark('tom')}<div class="huvud svag">Inte planerad</div><span class="pil">${ik('add', { storlek: 20 })}</span></div>`
const tomDag = (d) => `<div class="rad"><div class="huvud"><div class="halvfet">${d}</div><div class="sub">Inget planerat</div></div><span class="flex" style="gap:6px">${mark('tom')}${mark('tom')}${mark('tom')}</span>${sek('Lägg till')}</div>`
VYER['vecka-tom'] = () => `<main class="sida">
  ${topp('Vecka 42', '12–18 oktober · programvecka 1', `<span class="ikonknappar">${ikonknapp('chevron_left')}${ikonknapp('chevron_right')}</span>`)}
  <section class="kort" style="padding:var(--s-3);margin-top:var(--s-2)">
    ${veckoremsa([
      ['Mån', '12', ['aten', 'okand', 'aten'], tal(1880), 'varit'],
      ['Tis', '13', ['aten', 'okand', 'okand'], '–', 'varit'],
      ['Ons', '14', ['aten', 'aten', 'aten'], `≈${tal(2050)}`, 'varit'],
      ['Tor', '15', ['aten', 'plan', 'plan'], `≈${tal(1760)}`, 'idag'],
      ['Fre', '16', ['tom', 'tom', 'plan'], '–', 'kommer'],
      ['Lör', '17', ['tom', 'tom', 'tom'], '–', 'kommer'],
      ['Sön', '18', ['tom', 'tom', 'tom'], '–', 'kommer'],
    ])}
    ${veckaForklaring}
    <div class="statusrad" style="padding:var(--s-3) var(--s-1) var(--s-1)">${status('info', 'Snitt per dag visas när fler dagar är kompletta', 'svag')}</div>
  </section>
  <div class="pillrad">${pill('Kyl och frys', 'kitchen', '0')}${pill('Veckorapport', 'edit_note')}</div>
  ${avsnitt('Har varit', `<div class="lista delad">${dagsrad('Mån 12', tal(1880), ['aten', 'okand', 'aten'], 'Lunch okänd')}${dagsrad('Tis 13', '–', ['aten', 'okand', 'okand'], 'Lunch och middag okända')}${dagsrad('Ons 14', `≈ ${tal(2050)}`, ['aten', 'aten', 'aten'])}</div>`)}
  <section class="avsnitt">${dagHuvud('Torsdag 15', status('', 'I dag', 'accent'), `≈ ${tal(1760)}`)}
  <div class="lista kompakt" style="box-shadow:inset 0 0 0 2px var(--accent)">
    ${maltid('Frukost', 'aten', 'Gröt med bär', '420')}
    ${maltid('Lunch', 'plan', 'Matsal, normal', '≈ 720', true)}
    ${maltid('Middag', 'plan', 'Chili con carne', '≈ 620', true)}
  </div></section>
  <section class="avsnitt">${dagHuvud('Fredag 16', '', '')}
  <div class="lista kompakt">${tomRad('Frukost')}${tomRad('Lunch')}${maltid('Middag', 'plan', 'Chili con carne', '≈ 620', true)}</div></section>
  ${avsnitt('Helgen', `<div class="lista delad">${tomDag('Lör 17')}${tomDag('Sön 18')}</div>
  <div class="fotnot">Tips: Söndagsgenomgången kan kopiera en vecka som gått till nästa.</div>`)}
</main>${meny(ik, 'vecka')}`

/* ---------- Handla (rättning B: tunn rad med mätare i sidhuvudet) ---------- */
const vara = (namn, mangd, sub = '', klar = false) => `<div class="rad"${klar ? ' style="opacity:.6"' : ''}><span class="ikonknapp" style="margin:-4px -8px -4px -12px"><span style="width:24px;height:24px;border-radius:50%;display:grid;place-items:center;${klar ? 'background:var(--accent);color:var(--accent-text)' : 'box-shadow:inset 0 0 0 2px var(--kontur)'}">${klar ? ik('check', { storlek: 18 }) : ''}</span></span><div class="huvud"><div style="${klar ? 'text-decoration:line-through' : ''}">${namn}</div>${sub ? `<div class="sub">${sub}</div>` : ''}</div><div class="hoger halvfet">${mangd}</div></div>`
const kategori = (namn, antal, rader) => `<section class="avsnitt" style="margin-top:var(--s-5)"><div class="avsnitt-huvud" style="min-height:40px"><div class="avsnitt-titel">${namn}</div><span class="svag etikett">${antal}</span></div><div class="lista delad indrag">${rader}</div></section>`
const handlaTopp = (kvar = 16, korgen = 1) => `${topp('Handla', 'Tor 10 – sön 13 dec · 2 rätter', `<span class="ikonknappar">${ikonknapp('ios_share')}${ikonknapp('more_vert')}</span>`)}
  <div class="flex" style="gap:var(--s-3);margin-top:var(--s-1)"><span class="etikett tal" style="white-space:nowrap"><b>${kvar}</b> <span class="svag">av 17 kvar</span></span><div style="flex:1">${matare({ max: 17, fyll: korgen, tunn: true, klass: 'pa-bakgrund' })}</div><span class="etikett svag" style="white-space:nowrap">${korgen} i korgen</span></div>`
VYER.handla = () => `<main class="sida">
  ${handlaTopp()}
  ${kategori('Frukt och grönt', '5', vara('bananer', '6 st') + vara('gul lök', '1 st') + vara('isbergssallad', '¼ st') + vara('potatis', '800 g') + vara('tomat', '1 ½ st'))}
  ${kategori('Kött och chark', '1', vara('kycklingfilé', '850 g', '2 rätter'))}
  ${kategori('Mejeri och ägg', '5', vara('gräddfil 12 %', '1 dl') + vara('kvarg naturell', '1 kg') + vara('matlagningsgrädde 7 %', '2,5 dl') + vara('mjölk 1,5 %', '2 l') + vara('riven ost 17 %', '140 g', '2 rätter'))}
  ${kategori('Bröd', '1', vara('tortillabröd', '4 st'))}
  ${kategori('Fryst', '2', vara('blåbär frysta', '500 g') + vara('broccoli', '250 g'))}
  ${kategori('Kolla hemma', '2', vara('salt', '1 tsk') + vara('svartpeppar', ''))}
  <section class="avsnitt" style="margin-top:var(--s-5)"><div class="lista">${rad({ vanster: ruta('shopping_basket'), titel: 'I korgen', sub: 'Kaffe', hoger: '<span class="svag">1</span>', pil: nerpil })}</div></section>
  <div class="fast-botten"><span class="knapp sekundar">${ik('add')}Lägg till vara</span></div>
</main>${meny(ik, 'handla')}`

/* Avbockning: raden bockas, stryks och glider ner till I korgen. Snackbar med Ångra. */
VYER['handla-bockad'] = () => `<main class="sida">
  ${handlaTopp(15, 2)}
  ${kategori('Frukt och grönt', '5', vara('bananer', '6 st') + vara('gul lök', '1 st') + vara('isbergssallad', '¼ st') + vara('potatis', '800 g') + vara('tomat', '1 ½ st'))}
  ${kategori('Kött och chark', '1', vara('kycklingfilé', '850 g', '2 rätter'))}
  ${kategori('Mejeri och ägg', '5', vara('gräddfil 12 %', '1 dl') + vara('kvarg naturell', '1 kg', '', true) + vara('matlagningsgrädde 7 %', '2,5 dl') + vara('mjölk 1,5 %', '2 l') + vara('riven ost 17 %', '140 g', '2 rätter'))}
</main><div class="snack"><span>Kvarg naturell ligger i korgen</span><span class="knapp text">Ångra</span></div>${meny(ik, 'handla')}`

/* ---------- Recept (svar 2: inga flikar, rubriker som stannar kvar, Bra att veta hopfällt) ---------- */
const ingredienser = [['600 g', 'kycklingfilé'], ['800 g', 'potatis'], ['1 st', 'gul lök'], ['250 g', 'broccoli'], ['2,5 dl', 'matlagningsgrädde 7 %'], ['100 g', 'riven ost 17 %']]
const stegLista = [
  'Sätt ugnen på 200 °C. Skala och skiva potatisen tunt.',
  'Skär kycklingen i bitar och hacka löken. Bryn i en stekpanna, salta och peppra.',
  'Varva potatis, kyckling och broccoli i en ugnsform.',
  'Häll över grädden och strö över osten.',
  'Grädda mitt i ugnen i cirka 40 minuter, tills potatisen är mjuk.',
]
const stegHtml = (fran = 0) => `<div class="lista">${stegLista.slice(fran).map((t, i) => `<div class="rad" style="align-items:flex-start;padding-top:var(--s-3);padding-bottom:var(--s-3)"><span style="width:28px;height:28px;border-radius:50%;background:var(--yta-hog);display:grid;place-items:center;font-weight:600;font-size:var(--t-etikett);flex:none">${fran + i + 1}</span><div class="huvud" style="padding-top:3px">${t}</div></div>`).join('')}</div>`
const portionsval = `<span class="flex" style="gap:0;margin-right:-4px"><span class="ikonknapp"><span class="ikonruta" style="width:36px;height:36px;border-radius:50%">${ik('remove', { storlek: 20 })}</span></span><b class="tal etikett" style="width:56px;text-align:center">4 port.</b><span class="ikonknapp"><span class="ikonruta" style="width:36px;height:36px;border-radius:50%">${ik('add', { storlek: 20 })}</span></span></span>`
const receptBotten = (stil = '') => `<div class="fast-botten" style="${stil}"><span class="knapp sekundar" style="flex:1">${ik('add')}Planera</span><span class="knapp primar" style="flex:1.4">${ik('skillet')}Börja laga</span></div>`
VYER.recept = () => `<main class="sida" style="padding-bottom:0">
  <div class="appbar"><span class="tillbaka">${ik('arrow_back')}Recept</span><span style="flex:1"></span><span class="ikonknapp" style="color:var(--accent)">${ik('favorite', { fylld: true })}</span>${ikonknapp('more_vert')}</div>
  <div class="flex" style="gap:var(--s-3);align-items:flex-start;margin-top:var(--s-2)"><span class="ikonruta" style="margin-top:2px">${ik('oven_gen')}</span><h1 style="font-size:26px;line-height:1.2;margin:0;font-weight:var(--v-fet)">Kycklinggratäng med potatis</h1></div>
  <div class="statusrad" style="margin-top:var(--s-3)">${status('star', '5 av 5', '')}${status('ac_unit', 'Frysvänlig', 'svag')}${status('schedule', '60 min', 'svag')}</div>
  <div class="statusrad">${status('sell', 'vardag, gratäng, meal prep, kyckling, potatis, ugn', 'svag')}</div>
  <div class="kort mt4">${kpi([['≈ 520', 'kcal'], ['≈ 48 g', 'protein'], ['60 min', '20 aktiv'], ['4', 'portioner']], 'k4 kort')}</div>
  <div class="fotnot">Per portion · uppskattat</div>
  <div class="klister"><span class="avsnitt-titel">Ingredienser <small>8</small></span>${portionsval}</div>
  <div class="lista">${ingredienser.map(([m, n]) => `<div class="rad" style="min-height:48px"><b class="tal" style="width:64px">${m}</b><div class="huvud">${n}</div></div>`).join('')}
  <div class="rad" style="min-height:48px"><span class="svag etikett" style="width:64px">Hemma</span><div class="huvud svag">salt 1 tsk · svartpeppar</div></div></div>
  <div class="klister"><span class="avsnitt-titel">Gör så här <small>5 steg</small></span></div>
  ${stegHtml()}
  <section class="avsnitt" style="margin-top:var(--s-5)"><div class="lista">${rad({ vanster: ruta('info'), titel: 'Bra att veta', sub: 'Näring, förvaring, anteckningar', pil: nerpil })}</div></section>
  ${receptBotten()}
</main>${meny(ik, 'recept')}`

/* Receptet rullat till stegen: rubriken ”Gör så här” stannar under sidhuvudet. */
VYER['recept-rullad'] = () => `<main class="sida" style="padding-bottom:0;height:835px;overflow:hidden;position:relative">
  <div style="position:relative;z-index:2;background:var(--bakgrund);margin:0 calc(-1 * var(--sidmarginal));padding:0 var(--sidmarginal)">
    <div class="appbar"><span class="ikonknapp">${ik('arrow_back')}</span><span class="titel">Kycklinggratäng med potatis</span><span class="ikonknapp" style="color:var(--accent)">${ik('favorite', { fylld: true })}</span>${ikonknapp('more_vert')}</div>
    <div class="klister fast" style="margin:0 calc(-1 * var(--sidmarginal))"><span class="avsnitt-titel">Gör så här <small>5 steg</small></span><span class="svag etikett">4 portioner</span></div>
  </div>
  <div style="margin-top:-52px;position:relative;z-index:1">${stegHtml(0)}</div>
  <section class="avsnitt" style="margin-top:var(--s-5)"><div class="lista">${rad({ vanster: ruta('info'), titel: 'Bra att veta', sub: 'Näring, förvaring, anteckningar', pil: nerpil })}</div></section>
  <div style="position:absolute;left:0;right:0;bottom:0">${receptBotten('margin:0')}</div>
</main>${meny(ik, 'recept')}`

/* ---------- Utveckling → Insikter ---------- */
const xet = [[0, '13 nov'], [27, '10 dec'], [41, '24 dec']]
const grafForklaring = `<div class="forklaring" style="padding-left:0"><span><i style="width:16px;height:3px;background:var(--data);border-radius:2px;display:inline-block"></i>trend</span><span><i style="width:7px;height:7px;border-radius:50%;background:var(--data-svag);display:inline-block"></i>vägning</span><span><i style="width:16px;height:10px;background:var(--data-band);display:inline-block"></i>förväntat med planen</span><span><i style="width:16px;border-top:1.5px dashed var(--data-svag);display:inline-block"></i>prognos</span></div>`
const forandring = (i, n, fore, nu, enhet, a, b, m) => `<div class="rad">${ruta(i)}<div class="huvud"><div>${n}</div><div class="sub tal">${fore} → <b style="color:var(--text);font-weight:600">${nu}</b> ${enhet}</div></div><span class="staplar"><i class="fore" style="width:${(a / m) * 100}%"></i><i class="nu" style="width:${(b / m) * 100}%"></i></span></div>`
VYER.insikter = () => `<main class="sida">
  ${topp('Utveckling', 'Hösten 2026 · vecka 9')}
  ${utvFlikar('Insikter')}
  <section class="kort hjalte">
    <div class="ht-etikett">Takt, senaste 3 veckorna</div>
    <div class="huvudtal"><b>−0,6</b><span>kg per vecka</span></div>
    <div class="statusrad" style="flex-direction:column;gap:4px">
      ${status('check_circle', 'I linje med planen', 'data')}
      ${status('', 'Troligen mellan −0,5 och −0,8 kg per vecka', 'svag')}
    </div>
    <div class="segment litet"><span class="vald">4 veckor</span><span>3 månader</span></div>
    ${viktgraf({ trend: trend28, vagningar: vag28, band: band42, framat: 14, lo: 87.6, hi: 92.9, xEtiketter: xet })}
    ${grafForklaring}
  </section>
  <div class="kort mt3">${kpi([[`≈ ${tal(2590)}`, 'förbränning, kcal per dag'], ['92 %', 'följsamhet, 3 veckor'], ['88 kg', 'troligen vecka 2–4']], 'k3 kort')}</div>
  ${avsnitt('Förslag <small>1</small>', `<div class="forslag">
    <div class="mellan" style="margin:-12px 0 -8px"><div class="f-rubrik">${ik('lightbulb', { storlek: 20 })}Stegsnittet har minskat</div><span class="lank" style="color:inherit">Därför${i20('chevron_right')}</span></div>
    <div class="mt3"><div class="matare-text"><span>Nu <b>${tal(6200)}</b> steg per dag</span><span>mål ${tal(8000)}</span></div>${matare({ max: 10000, fyll: 6200, mal: 8000 })}</div>
    <div class="f-text">Förut ${tal(8300)}. Att komma tillbaka motsvarar ungefär 90 kcal per dag.</div>
    <div class="knapprad mt2"><span class="knapp primar liten">Uppfattat</span><span class="knapp text liten">Påminn nästa vecka</span></div>
  </div>`)}
  ${avsnitt('Förändringar', `<div class="lista">
    ${forandring('wine_bar', 'Alkohol', '4', '15', 'drycker', 4, 15, 16)}
    ${forandring('cookie', 'Extra', '4', '7', 'gånger', 4, 7, 16)}
    ${forandring('monitor_weight', 'Dagar med vikt', '14', '10', 'av 14', 14, 10, 14)}
    ${forandring('exercise', 'Träningspass', '8', '10', 'pass', 8, 10, 12)}
    ${forandring('straighten', 'Midja', '100,0', '98,5', 'cm', 100, 98.5, 104)}
  </div>
  <div class="forklaring"><span><i style="width:16px;height:6px;border-radius:3px;background:var(--yta-hogst);display:inline-block"></i>14 dagar före</span><span><i style="width:16px;height:6px;border-radius:3px;background:var(--data);display:inline-block"></i>senaste 14 dagarna</span></div>`, { under: 'Senaste 14 dagarna mot de 14 dagarna före' })}
  ${avsnitt('Mer', `<div class="lista">
    ${rad({ vanster: ruta('history'), titel: 'Energimålet sänktes 150 kcal', sub: '9 nov · takten nu −0,6, före −0,3', pil })}
    ${rad({ vanster: ruta('military_tech'), titel: 'Milstolpar', sub: 'Senast: 17 armhävningar, 3 dec', hoger: '<span class="svag">3</span>', pil })}
    ${rad({ vanster: ruta('fact_check'), titel: 'Underlag', sub: '17 av 21 dagar med vikt, 16 kompletta', pil })}
    ${rad({ vanster: ruta('lightbulb'), titel: 'Tidigare förslag', hoger: '<span class="svag">1</span>', pil })}
    ${rad({ vanster: ruta('calculate'), titel: 'Så räknas detta', pil })}
  </div>`)}
</main>${meny(ik, 'utveckling')}`

/* Insikter, vecka 1: dag 4 av programmet, fyra vägningar (rättning H) */
const insamlingRad = (namn, framsteg, av, nar, ikon) => `<div class="rad block" style="padding-top:var(--s-3);padding-bottom:var(--s-3)"><div class="flex" style="gap:var(--s-3)">${ruta(ikon)}<div style="flex:1"><div class="mellan"><span>${namn}</span><span class="svag etikett">${nar}</span></div><div class="mt2">${matare({ max: av, fyll: framsteg, tunn: true })}</div><div class="liten svag mt1 tal">${framsteg} av ${av} ${namn === 'Takt' ? 'vägningar' : namn === 'Förbränning' ? 'dagar med komplett intag' : 'dagar'}</div></div></div></div>`
const tomGraf = () => {
  const v = [94.6, 94.1, 94.4, 93.9]
  const bredd = 332, hojd = 150, v0 = 28, h0 = 14, b = bredd - v0 - 6, hh = hojd - h0 - 26, lo = 92.5, hi = 95.5
  const x = (i) => v0 + (i / 13) * b, y = (t) => h0 + (1 - (t - lo) / (hi - lo)) * hh
  let s = `<svg class="graf" width="${bredd}" height="${hojd}" viewBox="0 0 ${bredd} ${hojd}" style="font:13px var(--typsnitt)">`
  for (let t = 93; t <= 95; t++) s += `<line x1="${v0}" x2="${bredd}" y1="${y(t)}" y2="${y(t)}" stroke="var(--linje)" stroke-dasharray="3 4"/><text x="0" y="${y(t) + 4.5}" fill="var(--text-svag)">${t}</text>`
  v.forEach((t, i) => (s += `<circle cx="${x(i)}" cy="${y(t)}" r="3.4" fill="var(--data-svag)"/>`))
  s += `<text x="${x(8.5)}" y="${y(94.2)}" text-anchor="middle" fill="var(--text-svag)">Trenden visas efter fler vägningar</text>`
  s += `<text x="${v0}" y="${hojd - 4}" fill="var(--text-svag)">12 okt</text><text x="${bredd}" y="${hojd - 4}" text-anchor="end" fill="var(--text-svag)">25 okt</text>`
  return s + '</svg>'
}
VYER['insikter-tom'] = () => `<main class="sida">
  ${topp('Utveckling', 'Hösten 2026 · vecka 1')}
  ${utvFlikar('Insikter')}
  <section class="kort hjalte">
    <div class="ht-etikett">Takt</div>
    <div style="font-size:var(--t-underrubrik);font-weight:var(--v-halvfet);margin-top:4px;line-height:1.3">Första takten om cirka 10 dagar</div>
    <div class="mt3"><div class="matare-text"><span><b>4</b> av 10 vägningar</span><span class="svag">dag 4 av 14</span></div>${matare({ max: 10, fyll: 4 })}</div>
    ${tomGraf()}
  </section>
  <div class="kort mt3">${kpi([[`≈ ${tal(2750)}`, 'förbränning, startvärde'], ['–', 'följsamhet, samlas in', '', true], ['–', 'prognos, om cirka 3 veckor', '', true]], 'k3 kort')}</div>
  ${avsnitt('Samlas in', `<div class="lista">
    ${insamlingRad('Takt', 4, 10, 'om cirka 10 dagar', 'trending_down')}
    ${insamlingRad('Förbränning', 3, 14, 'om cirka 2 veckor', 'local_fire_department')}
    ${insamlingRad('Prognos', 4, 28, 'om cirka 3 veckor', 'event')}
    ${insamlingRad('Förändringar', 4, 29, 'om cirka 4 veckor', 'compare_arrows')}
  </div>`, { under: 'Varje insikt visas när det finns tillräckligt med data.' })}
  ${avsnitt('Mer', `<div class="lista">${rad({ vanster: ruta('calculate'), titel: 'Så räknas detta', pil })}</div>`)}
</main>${meny(ik, 'utveckling')}`

/* ---------- Söndagsgenomgången, steg 1 ---------- */
const stegnamn = ['Veckan', 'Rapport', 'Planera', 'Inköp', 'Kopia']
const sondagTopp = (n, titel, under) => `<div class="mellan" style="margin:0 -12px"><span class="tillbaka">${ik('close')}Pausa</span><span class="svag etikett" style="padding-right:12px">Steg ${n} av 5</span></div>
  <div class="steg">${stegnamn.map((_, i) => `<i class="${i + 1 < n ? 'klar' : i + 1 === n ? 'nu' : ''}"></i>`).join('')}</div>
  <div class="stegnamn">${stegnamn.map((s, i) => `<span class="${i + 1 === n ? 'nu' : ''}">${s}</span>`).join('')}</div>
  ${topp(titel, under)}`
VYER['sondag-1'] = () => `<main class="sida">
  ${sondagTopp(1, 'Vecka 49', '30 november – 6 december')}
  <section class="kort hjalte">
    <div class="ht-etikett">Trendvikt söndag</div>
    <div class="huvudtal"><b>90,5</b><span>kg</span></div>
    <div class="statusrad" style="flex-direction:column;gap:4px">${status('trending_down', '−0,6 kg på veckan', 'data')}${status('check_circle', 'I linje med planen', 'data')}</div>
    ${minigraf(trend28.slice(7, 21), { punkter: vag28.slice(7, 21), hojd: 52 })}
  </section>
  ${avsnitt('Veckan i siffror', `<div class="kort">${kpi([['89,9', 'veckomedel, 5 vägningar', 'kg'], [tal(6450), 'steg per dag, målet nått 2 av 7 dagar'], ['4', 'pass, 130 minuter'], ['9', `drycker, ≈ ${tal(1090)} kcal`]], 'rutnat')}</div>`)}
  ${avsnitt('Mat, snitt per dag', `<div class="lista"><div class="rad block" style="padding-top:var(--s-4)">
    ${matareRad('Energi', `≈ ${tal(2210)}`, 'kcal', [1850, 2050], `${tal(1850)}–${tal(2050)}`, 2600, 2210, 0, true)}
    ${matareRad('Protein', '≈ 112', 'g', [140, 170], '140–170 g', 200, 112, 0)}
    <div class="liten svag mt3">Räknat på 6 av 7 dagar. Julbordet på lördagen är uppskattat.</div>
  </div></div>`, { hoger: lank('Måltider') })}
  ${avsnitt('Vanor', `<div class="lista">${[['Alkoholfri dag', ['ja', 'ja', 'ja', 'ja', 'nej', 'okant', 'okant'], '4 av 5'], ['Grönsaker till middagen', ['ja', 'nej', 'ja', 'ja', 'nej', 'okant', 'okant'], '3 av 5'], ['Inget kvällssnacks', ['ja', 'ja', 'nej', 'ja', 'nej', 'okant', 'okant'], '3 av 5'], ['Stretch 10 minuter', ['nej', 'ja', 'nej', 'ja', 'nej', 'okant', 'okant'], '2 av 5']].map(([n, p, t]) => `<div class="rad" style="min-height:52px"><div class="huvud">${n}</div>${punkter(p)}<span class="tal etikett" style="width:48px;text-align:right">${t}</span></div>`).join('')}</div>
  <div class="forklaring"><span>${punkter(['ja'])}ja</span><span>${punkter(['nej'])}nej</span><span>${punkter(['okant'])}inte registrerat</span><span>mån → sön</span></div>`)}
  ${avsnitt('Förslag <small>1</small>', `<div class="forslag"><div class="f-rubrik">${ik('lightbulb', { storlek: 20 })}Stegsnittet har minskat</div><div class="f-text">Från ${tal(8300)} till ${tal(6200)} steg per dag. Att komma tillbaka motsvarar ungefär 90 kcal per dag.</div><div class="knapprad mt2"><span class="knapp primar liten">Uppfattat</span><span class="knapp text liten">Påminn nästa vecka</span></div></div>`)}
  ${avsnitt('Mer om veckan', `<div class="lista">
    ${rad({ vanster: ruta('fact_check'), titel: 'Underlag', sub: 'Vikt 5 av 7 dagar · näring 6 av 7 · steg 7 av 7', pil })}
    ${rad({ vanster: ruta('compare_arrows'), titel: 'Förändringar mot veckorna före', sub: 'Alkohol, midja, pass', pil })}
    ${rad({ vanster: ruta('bookmark'), titel: 'Avvikelser och kommentarer', sub: 'Julbord lördag', hoger: '<span class="svag">3</span>', pil })}
  </div>`)}
  <div class="fast-botten"><span class="knapp primar">Nästa: Rapport till coachen</span></div>
</main>`

/* ---------- Bildtagning: varje vy i ljust och mörkt läge ---------- */
const ARK = new Set(['lagg-till', 'handla-bockad', 'recept-rullad'])
const TMP = mkdtempSync(join(tmpdir(), 'runda2-rev-'))
const browser = await chromium.launch()
for (const lage of ['ljust', 'morkt']) {
  const ctx = await browser.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 2, colorScheme: lage === 'ljust' ? 'light' : 'dark', locale: 'sv-SE' })
  const p = await ctx.newPage()
  for (const [namn, vy] of Object.entries(VYER)) {
    if (BARA && !BARA.includes(namn)) continue
    const fil = join(TMP, `${namn}.html`)
    writeFileSync(fil, sida({ tokens: TOKENS, stil: STIL, innehall: vy(), kant: !ARK.has(namn) }))
    await p.goto(`file://${fil}`)
    await p.evaluate(() => document.fonts.ready)
    await p.waitForTimeout(80)
    await p.screenshot({ path: join(UT, `${namn}-${lage}.png`), fullPage: !ARK.has(namn) })
    console.log('bild', namn, lage)
  }
  await ctx.close()
}
await browser.close()
