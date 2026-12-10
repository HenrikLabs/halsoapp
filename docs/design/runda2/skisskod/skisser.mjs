// Skisser av förslaget i designrunda 2: struktur och hierarki. Statisk HTML, all data påhittad.
// Kör: SKISS_PAKET=<mapp med node_modules> node docs/design/runda2/skisskod/skisser.mjs [utmapp] [namn,namn]
// Kräver paketet @material-symbols/svg-400 (Apache 2.0) i SKISS_PAKET. Det ingår inte i appen.
import { writeFileSync, mkdirSync, mkdtempSync } from 'node:fs'
import { join, dirname, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'
import { STIL, skapaIkoner, rad, avsnitt, kpi, chip, matare, punkter, meny, minigraf, viktgraf, stapelgraf, sida, fmt } from './komponenter.mjs'

const require = createRequire(import.meta.url)
const { chromium } = require('playwright')
const HAR = dirname(fileURLToPath(import.meta.url))
const ROT = resolve(HAR, '../../../..')
const NM = process.env.SKISS_PAKET ?? join(HAR, 'paket/node_modules')
const UT = resolve(process.argv[2] ?? join(HAR, '../efter'))
const BARA = process.argv[3] ? process.argv[3].split(',') : null
const TOKENS = `file://${join(ROT, 'src/stil/tokens.css')}`
mkdirSync(UT, { recursive: true })
const ik = skapaIkoner(NM)

/* ---------- Påhittad data ---------- */
let fro = 7
const slump = () => ((fro = (fro * 16807) % 2147483647) / 2147483647)
const trend28 = Array.from({ length: 28 }, (_, i) => 92.3 - (i / 27) * 2.3 + Math.sin(i / 4) * 0.05)
const vag28 = trend28.map((t, i) => ([3, 9, 13, 20, 24].includes(i) ? null : Math.round((t + (slump() - 0.5) * 1.1 - 0.25) * 10) / 10))
const band28 = trend28.map((_, i) => [92.6 - i * 0.075, 91.7 - i * 0.095])
const trend14 = trend28.slice(14)
const vag14 = vag28.slice(14)
const ja = (n, pa = []) => Array.from({ length: n }, (_, i) => (pa.includes(i) ? 'nej' : 'ja'))

const tillbaka = (text) => `<div class="tillbaka">${ik('arrow_back')}${text}</div>`
const topp = (titel, under, hoger = '') => `<header class="topp"><div><h1>${titel}</h1>${under ? `<div class="under">${under}</div>` : ''}</div>${hoger}</header>`
const ikonknapp = (namn) => `<span class="ikonknapp">${ik(namn)}</span>`
const utvFlikar = (vald) => `<div class="segment">${['Insikter', 'Vikt', 'Aktivitet', 'Vanor', 'Mått'].map((f) => `<span class="${f === vald ? 'vald' : ''}">${f}</span>`).join('')}</div>`
const mark = (s) => `<span class="mark ${s}"></span>`
const maltidsrad = (typ, s, namn, hoger = '') => `<div class="rad"><span class="typ">${typ}</span>${mark(s)}<div class="huvud">${namn}</div>${hoger ? `<div class="hoger svag etikett">${hoger}</div>` : ''}</div>`
const laggTill = (klass = 'tonad') => `<span class="knapp ${klass} liten">${ik('add', { storlek: 20 })}Lägg till</span>`

/* ---------- Vyerna ---------- */
const VYER = {}

VYER.idag = () => `<main class="sida">
  ${topp('Torsdag 10 december', 'Vecka 50 · Hösten 2026, vecka 9', ikonknapp('settings'))}
  <section class="hjalte">
    <div class="hjalte-etikett">Trendvikt ${ik('chevron_right', { storlek: 20 })}</div>
    <div class="hjalte-tal"><b>90,0</b><span>kg</span></div>
    <div class="chips" style="margin-top:6px">${chip('−0,6 kg senaste veckan', 'data')}</div>
    ${minigraf(trend14, { punkter: vag14, hojd: 52, bredd: 356 })}
    <div class="hjalte-fot"><span class="bockcirkel">${ik('check', { storlek: 16 })}</span><span style="flex:1">I morse <b class="tal">89,6</b> · steg i går <b class="tal">8 280</b></span>${ik('chevron_right', { storlek: 20 })}</div>
  </section>
  ${avsnitt('Att göra <b>· 2</b>', `<div class="grupp kompakt">
    ${rad({ vanster: `<span class="radikon rund">${ik('ac_unit', { storlek: 20 })}</span>`, titel: 'Ta fram köttfärslasagne ur frysen', sub: 'Till lunch i morgon' })}
    ${rad({ vanster: `<span class="radikon rund">${ik('star', { storlek: 20 })}</span>`, titel: 'Betyg på pastan', sub: 'Lagad i går', hoger: `<span class="flex svag">${'☆'.repeat(5).split('').map((s) => `<span style="font-size:20px">${s}</span>`).join('')}</span>` })}
  </div>`)}
  ${avsnitt('Mat i dag', `<div class="grupp">
    ${maltidsrad('Frukost', 'aten', 'Gröt med bär', '420')}
    ${maltidsrad('Lunch', 'plan', 'Matsal, normal', '≈ 720')}
    ${maltidsrad('Middag', 'plan', 'Pasta med kalkonfärssås', '≈ 560')}
    <div class="rad" style="display:block;padding:var(--s-3) var(--s-4) var(--s-4)">
      <div class="mellan etikett"><span><b class="tal">≈ 420</b> <span class="svag">kcal ätet · planerat ≈ 1 700</span></span><span class="svag">mål 1 850–2 050</span></div>
      ${matare({ max: 2400, fyll: 420, plan: 1700, mal: [1850, 2050] })}
      <div class="mellan etikett mt3"><span><b class="tal">≈ 28 g</b> <span class="svag">protein · planerat ≈ 114</span></span><span class="svag">mål 140–170</span></div>
      ${matare({ max: 200, fyll: 28, plan: 114, mal: [140, 170] })}
    </div>
  </div>
  <div class="mellan mt3"><span class="svag liten">${mark('aten')} ätet &nbsp; ${mark('plan')} planerat &nbsp; ≈ uppskattat</span>${laggTill()}</div>`, `<span class="lank">Vecka ${ik('chevron_right')}</span>`)}
  ${avsnitt('Aktivitet', `<div class="grupp">
    ${rad({ vanster: `<span class="radikon">${ik('sports_gymnastics', { storlek: 22 })}</span>`, titel: 'Kroppsvikt A', sub: '25 min · 4 övningar', hoger: '<span class="knapp tonad liten">Klar</span>' })}
    <div class="rad" style="display:block;padding:var(--s-3) var(--s-4) var(--s-4)">
      <div class="mellan etikett"><span class="flex">${ik('steps', { storlek: 18 })}<span>Steg i går <b class="tal">8 280</b></span></span><span class="svag">mål 8 000</span></div>
      ${matare({ max: 10000, fyll: 8280, mal: 8000 })}
    </div>
  </div>`, `<span class="lank">${ik('add', { storlek: 18 })}Pass</span>`)}
</main>${meny(ik, 'idag')}`

VYER['idag-fore'] = () => `<main class="sida">
  ${topp('Torsdag 10 december', 'Vecka 50 · Hösten 2026, vecka 9', ikonknapp('settings'))}
  <section class="hjalte" style="padding:var(--s-5)">
    <div class="hjalte-etikett">God morgon</div>
    <div style="font-size:var(--t-underrubrik);font-weight:var(--v-halvfet);margin-top:4px">Vikt och gårdagens steg</div>
    <div class="chips">${chip('Vikt –', 'kontur')}${chip('Steg i går –', 'kontur')}${chip('3 frågor', 'kontur')}</div>
    <div class="knapp primar bred mt4" style="height:56px">Registrera morgonen</div>
  </section>
  ${avsnitt('Att göra <b>· 2</b>', `<div class="grupp kompakt">
    ${rad({ vanster: `<span class="radikon rund">${ik('ac_unit', { storlek: 20 })}</span>`, titel: 'Ta fram köttfärslasagne ur frysen', sub: 'Till lunch i morgon' })}
    ${rad({ vanster: `<span class="radikon rund">${ik('star', { storlek: 20 })}</span>`, titel: 'Betyg på pastan', sub: 'Lagad i går', hoger: `<span class="flex svag">${'☆☆☆☆☆'.split('').map((s) => `<span style="font-size:20px">${s}</span>`).join('')}</span>` })}
  </div>`)}
  ${avsnitt('Mat i dag', `<div class="grupp">
    ${maltidsrad('Frukost', 'plan', 'Gröt med bär', '420')}
    ${maltidsrad('Lunch', 'plan', 'Matsal, normal', '≈ 720')}
    ${maltidsrad('Middag', 'plan', 'Pasta med kalkonfärssås', '≈ 560')}
  </div><div class="mellan mt3"><span class="svag liten">planerat ≈ 1 700 kcal · ≈ 114 g protein</span>${laggTill()}</div>`, `<span class="lank">Vecka ${ik('chevron_right')}</span>`)}
  ${avsnitt('Aktivitet', `<div class="grupp">${rad({ vanster: `<span class="radikon">${ik('sports_gymnastics', { storlek: 22 })}</span>`, titel: 'Kroppsvikt A', sub: '25 min · 4 övningar', hoger: '<span class="knapp tonad liten">Klar</span>' })}</div>`)}
</main>${meny(ik, 'idag')}`

const arkval = [
  ['cookie', 'Extra', 'Snacks, efterrätt, dryck eller annat'],
  ['wine_bar', 'Alkohol', 'Öl, vin, drink eller sprit'],
  ['nutrition', 'Mellanmål', 'Mina måltider, recept eller rester'],
  ['bookmark', 'Markera dag', 'Sjuk, resa, fest, hård träning …'],
]
const laggTillArk = (dag, sammanfattning) => `<div class="sloja"></div><div class="ark">
  <div class="handtag"></div>
  <div class="ark-titel"><span>Lägg till · ${dag}</span>${ik('close')}</div>
  <div class="val4">${arkval.map(([i, t, s]) => `<div><span class="v-ikon">${ik(i)}</span><b>${t}</b><span class="sub">${s}</span></div>`).join('')}</div>
  ${avsnitt('Redan tillagt den här dagen', `<div class="grupp kompakt">${sammanfattning}</div>`)}
</div>`
VYER['idag-lagg-till'] = () => VYER.idag() + laggTillArk('tor 10 dec', rad({ vanster: `<span class="radikon rund">${ik('cookie', { storlek: 20 })}</span>`, titel: 'Snacks, litet · choklad', hoger: '<span class="svag">≈ 150 kcal</span>' }) + rad({ vanster: `<span class="radikon rund">${ik('bookmark', { storlek: 20 })}</span>`, titel: 'Hård träning', hoger: `<span class="svag">${ik('close', { storlek: 20 })}</span>` }))

/* Vecka */
const dagar = [
  ['Mån', '7', ['aten', 'aten', 'aten'], '1 730', 'klar'],
  ['Tis', '8', ['aten', 'aten', 'aten'], '1 730', 'klar'],
  ['Ons', '9', ['aten', 'aten', 'aten'], '1 900', 'klar'],
  ['Tor', '10', ['aten', 'plan', 'plan'], '1 700', 'idag'],
  ['Fre', '11', ['plan', 'plan', 'plan'], '1 620', ''],
  ['Lör', '12', ['plan', 'plan', 'plan'], '1 730', ''],
  ['Sön', '13', ['plan', 'plan', 'plan'], '1 690', ''],
]
const veckoremsa = `<div style="display:grid;grid-template-columns:repeat(7,1fr);gap:4px;margin-top:var(--s-4)">${dagar.map(([d, n, m, kcal, s]) => `<div style="text-align:center;padding:8px 0 10px;border-radius:14px;${s === 'idag' ? 'background:var(--yta);box-shadow:inset 0 0 0 2px var(--accent)' : ''}">
  <div class="liten svag">${d}</div><div class="halvfet tal" style="font-size:17px">${n}</div>
  <div style="display:flex;flex-direction:column;align-items:center;gap:4px;margin-top:6px">${m.map((x) => mark(x)).join('')}</div>
  <div class="liten svag tal" style="margin-top:6px">${kcal.replace(' ', '')}</div></div>`).join('')}</div>`
const dagsrad = (d, n, kcal, prickar) => `<div class="rad"><div class="huvud"><div class="halvfet">${d} ${n} dec</div></div><span class="flex">${prickar.map((x) => mark(x)).join('')}</span><div class="hoger svag etikett" style="width:84px">≈ ${kcal} kcal</div><span class="pil">${ik('keyboard_arrow_down')}</span></div>`
const dagHuvud = (titel, extra = '', kcal = '') => `<div class="avsnitt-huvud" style="padding-top:var(--s-2)"><div class="flex"><span class="halvfet">${titel}</span>${extra}</div><span class="flex"><span class="svag etikett">${kcal}</span><span class="lank">${ik('add', { storlek: 18 })}Lägg till</span></span></div>`
const lagaRad = (namn, sub) => `<div class="rad" style="background:var(--accent-yta);color:var(--pa-accent-yta)"><span class="typ" style="color:inherit;font-weight:600">Laga</span>${ik('skillet', { storlek: 20 })}<div class="huvud"><div>${namn}</div><div class="sub" style="color:inherit;opacity:.8">${sub}</div></div>${ik('chevron_right')}</div>`
VYER.vecka = () => `<main class="sida">
  ${topp('Vecka 50', '7–13 december', '<span class="knapp tonad liten" style="margin-top:4px">' + ik('add', { storlek: 20 }) + 'Planera</span>')}
  <section class="hjalte" style="padding:var(--s-4)">
    <div class="mellan"><span class="flex">${ik('chevron_left')}<span class="hjalte-etikett">Veckan i korthet</span></span>${ik('chevron_right')}</div>
    ${veckoremsa}
    ${kpi([['≈ 1 730', 'kcal per dag, planerat'], ['≈ 118 g', 'protein per dag'], ['3 av 6', 'pass klara']], 'k3 mt3')}
  </section>
  <div class="chips rulla mt3">${chip('Kyl och frys · 5', 'kontur', ik('kitchen', { storlek: 18 }))}${chip('Rapport', 'kontur', ik('edit_note', { storlek: 18 }))}${chip('3 att laga', 'kontur', ik('skillet', { storlek: 18 }))}</div>
  ${avsnitt('Har varit', `<div class="grupp kompakt">${dagsrad('Mån', 7, '1 730', ['aten', 'aten', 'aten'])}${dagsrad('Tis', 8, '1 730', ['aten', 'aten', 'aten'])}${dagsrad('Ons', 9, '1 900', ['aten', 'aten', 'aten'])}</div>`)}
  <section class="avsnitt">${dagHuvud('Torsdag 10', chip('I dag', 'vald liten'), '≈ 1 700 kcal')}
  <div class="grupp" style="box-shadow:inset 0 0 0 2px var(--accent)">
    ${maltidsrad('Frukost', 'aten', 'Gröt med bär')}
    ${maltidsrad('Lunch', 'plan', 'Matsal, normal')}
    ${maltidsrad('Middag', 'plan', 'Pasta med kalkonfärssås')}
    ${maltidsrad('Pass', 'plan', 'Kroppsvikt A · 25 min')}
  </div></section>
  <section class="avsnitt">${dagHuvud('Fredag 11', '', '≈ 1 620 kcal')}
  <div class="grupp">
    ${maltidsrad('Frukost', 'plan', 'Gröt med bär')}
    ${maltidsrad('Lunch', 'plan', `Köttfärslasagne ${ik('ac_unit', { storlek: 16, klass: 'svag' }).replace('<svg', '<svg style="display:inline;vertical-align:-2px"')}`)}
    ${maltidsrad('Middag', 'plan', 'Pasta med kalkonfärssås')}
  </div></section>
  <section class="avsnitt">${dagHuvud('Lördag 12', '', '≈ 1 730 kcal')}
  <div class="grupp">
    ${lagaRad('Kycklingtacos i ugn', '2 portioner')}
    ${maltidsrad('Frukost', 'plan', 'Helgfrukost')}
    ${maltidsrad('Lunch', 'plan', 'Pasta med kalkonfärssås')}
    ${maltidsrad('Middag', 'plan', 'Kycklingtacos i ugn')}
    ${maltidsrad('Pass', 'plan', 'Simning · 52 × 25 m')}
  </div></section>
</main>${meny(ik, 'vecka')}`
VYER['vecka-lagg-till'] = () => VYER.vecka() + laggTillArk('fre 11 dec', rad({ titel: '<span class="svag">Inget ännu</span>' }))

/* Handla */
const vara = (namn, mangd, sub = '', klar = false) => `<div class="rad" style="${klar ? 'opacity:.55' : ''}"><span style="width:24px;height:24px;border-radius:50%;box-shadow:inset 0 0 0 2px var(--kontur);flex:none;${klar ? 'background:var(--accent);box-shadow:none' : ''}"></span><div class="huvud"><div style="${klar ? 'text-decoration:line-through' : ''}">${namn}</div>${sub ? `<div class="sub">${sub}</div>` : ''}</div><div class="hoger halvfet">${mangd}</div></div>`
const kategori = (namn, antal, rader) => `<section class="avsnitt" style="margin-top:var(--s-4)"><div class="avsnitt-huvud"><div class="avsnitt-titel">${namn}</div><span class="svag liten">${antal}</span></div><div class="grupp kompakt">${rader}</div></section>`
VYER.handla = () => `<main class="sida">
  ${topp('Handla', 'Tor 10 – sön 13 dec · 2 rätter', `<span class="ikonknappar">${ikonknapp('ios_share')}${ikonknapp('more_vert')}</span>`)}
  <section class="hjalte" style="padding:var(--s-4) var(--s-5)">
    <div class="hjalte-etikett">Kvar att handla</div>
    <div class="hjalte-tal"><b style="font-size:40px">16</b><span>av 17 varor</span></div>
    ${matare({ max: 17, fyll: 1, vanster: '1 i korgen', hoger: '2 att kolla hemma' })}
  </section>
  ${kategori('Frukt och grönt', '5', vara('bananer', '6 st') + vara('gul lök', '1 st') + vara('isbergssallad', '¼ st') + vara('potatis', '800 g') + vara('tomat', '1 ½ st'))}
  ${kategori('Kött och chark', '1', vara('kycklingfilé', '850 g', '2 rätter'))}
  ${kategori('Mejeri och ägg', '5', vara('gräddfil 12 %', '1 dl') + vara('kvarg naturell', '1 kg') + vara('matlagningsgrädde 7 %', '2,5 dl') + vara('mjölk 1,5 %', '2 l') + vara('riven ost 17 %', '140 g', '2 rätter'))}
  ${kategori('Bröd', '1', vara('tortillabröd', '4 st'))}
  ${kategori('Fryst', '2', vara('blåbär frysta', '500 g') + vara('broccoli', '250 g'))}
  <section class="avsnitt" style="margin-top:var(--s-4)"><div class="avsnitt-huvud"><div class="avsnitt-titel">Kolla hemma</div></div><div class="chips" style="margin-top:0">${chip('salt · 1 tsk', 'kontur')}${chip('svartpeppar', 'kontur')}</div></section>
  ${kategori('I korgen', '1', vara('Kaffe', '', '', true))}
  <div class="fast-botten" style="margin:0 calc(-1 * var(--sidmarginal))"><span class="knapp primar bred">${ik('add')}Lägg till vara</span></div>
</main>${meny(ik, 'handla')}`

/* Recept */
const receptrad = (ikon, namn, tid, prot, extra = '') => `<div class="rad" style="min-height:72px"><span class="radikon" style="width:48px;height:48px">${ik(ikon)}</span><div class="huvud"><div class="halvfet">${namn}</div><div class="sub flex" style="gap:10px"><span class="flex" style="gap:3px">${ik('schedule', { storlek: 16 })}${tid}</span><span>≈ ${prot} g protein</span>${extra}</div></div></div>`
const stj = (n) => `<span class="flex" style="gap:2px">${ik('star', { fylld: true, storlek: 14 })}${n}</span>`
const hj = `<span style="color:var(--accent)">${ik('favorite', { fylld: true, storlek: 16 })}</span>`
VYER.receptlista = () => `<main class="sida">
  ${topp('Recept', '10 recept · 3 favoriter', ikonknapp('add'))}
  <div class="flex" style="height:52px;border-radius:var(--r-rund);background:var(--yta-hog);padding:0 var(--s-4);color:var(--text-svag)">${ik('search')}Sök namn, ingrediens eller tagg</div>
  <div class="chips rulla">${chip('Filter', 'kontur', ik('tune', { storlek: 18 }))}${chip('Favoriter', 'kontur', ik('favorite', { storlek: 18 }))}${chip('Snabbt', 'kontur')}${chip('Proteinrikt', 'kontur')}${chip('Meal prep', 'kontur')}</div>
  ${avsnitt('Alla recept', `<div class="grupp">
    ${receptrad('soup_kitchen', 'Chili con carne', '50 min', 44, hj + stj(4))}
    ${receptrad('oven_gen', 'Fläskfilé med rotfrukter', '45 min', 45)}
    ${receptrad('oven_gen', 'Kebabgratäng', '45 min', 36, stj(3))}
    ${receptrad('soup_kitchen', 'Krämig kycklinggryta med ris', '35 min', 47, stj(4))}
    ${receptrad('oven_gen', 'Kycklinggratäng med potatis', '1 tim', 48, hj + stj(5))}
    ${receptrad('lunch_dining', 'Kycklingtacos i ugn', '35 min', 46, stj(4))}
    ${receptrad('oven_gen', 'Köttfärslasagne', '1 tim 30 min', 42, hj + stj(5))}
  </div>`, '<span class="lank">Namn A–Ö ' + ik('keyboard_arrow_down', { storlek: 18 }) + '</span>')}
</main>${meny(ik, 'recept')}`

VYER.recept = () => `<main class="sida" style="padding-bottom:0">
  <div class="mellan" style="padding-top:var(--s-2)">${tillbaka('Recept')}<span class="ikonknappar"><span class="ikonknapp" style="color:var(--accent)">${ik('favorite', { fylld: true })}</span>${ikonknapp('more_vert')}</span></div>
  <div class="radikon" style="width:100%;height:132px;border-radius:var(--r-ark);margin-top:var(--s-2)">${ik('oven_gen', { storlek: 48 })}</div>
  <h1 style="font-size:var(--t-rubrik);line-height:1.15;margin:var(--s-4) 0 0">Kycklinggratäng med potatis</h1>
  <div class="flex mt2 etikett svag" style="gap:var(--s-3)"><span class="flex" style="gap:2px;color:var(--text)">${'★★★★★'}</span><span>Ugn · frysvänlig</span></div>
  <div class="chips">${chip('vardag', 'kontur liten')}${chip('gratäng', 'kontur liten')}${chip('meal prep', 'kontur liten')}${chip('+3', 'kontur liten')}</div>
  ${avsnitt('Per portion · uppskattat', kpi([['≈ 520', 'kcal'], ['≈ 48 g', 'protein'], ['60', 'min, 20 aktiv'], ['4', 'portioner']], 'k4'))}
  <div class="segment mt5"><span class="vald">Ingredienser</span><span>Gör så här · 5</span><span>Bra att veta</span></div>
  <div class="mellan"><span class="avsnitt-titel" style="padding-left:4px">8 ingredienser</span><span class="flex"><span class="ikonknapp" style="margin:0;background:var(--yta-hog);width:40px;height:40px">${ik('remove')}</span><b class="tal" style="width:64px;text-align:center">4 port.</b><span class="ikonknapp" style="margin:0;background:var(--yta-hog);width:40px;height:40px">${ik('add')}</span></span></div>
  <div class="grupp kompakt mt2">${[['600 g', 'kycklingfilé'], ['800 g', 'potatis'], ['1 st', 'gul lök'], ['250 g', 'broccoli'], ['2,5 dl', 'matlagningsgrädde 7 %'], ['100 g', 'riven ost 17 %']].map(([m, n]) => `<div class="rad"><b class="tal" style="width:64px">${m}</b><div class="huvud">${n}</div></div>`).join('')}
  <div class="rad"><span class="svag etikett" style="width:64px">Hemma</span><div class="huvud svag">salt 1 tsk · svartpeppar</div></div></div>
  <div class="fast-botten" style="margin:var(--s-3) calc(-1 * var(--sidmarginal)) 0"><span class="knapp tonad" style="flex:1">${ik('add')}Planera</span><span class="knapp primar" style="flex:1.4">${ik('skillet')}Börja laga</span></div>
</main>${meny(ik, 'recept')}`

VYER['recept-meny'] = () => VYER.recept() + `<div class="sloja"></div><div class="ark"><div class="handtag"></div><div class="ark-titel"><span>Kycklinggratäng med potatis</span>${ik('close')}</div>
  <div class="grupp mt4">${[['edit', 'Redigera'], ['add_photo_alternate', 'Lägg till bild'], ['content_copy', 'Duplicera'], ['bookmark_add', 'Spara som min måltid'], ['archive', 'Arkivera']].map(([i, t]) => rad({ vanster: `<span class="radikon rund">${ik(i, { storlek: 20 })}</span>`, titel: t })).join('')}</div></div>`

/* Utveckling */
const xet = [[0, '13 nov'], [27, '10 dec']]
VYER.insikter = () => `<main class="sida">
  ${topp('Utveckling', 'Hösten 2026 · vecka 9')}
  ${utvFlikar('Insikter')}
  <section class="hjalte">
    <div class="hjalte-etikett">Takt, senaste 3 veckorna</div>
    <div class="hjalte-tal"><b>−0,6</b><span>kg/vecka</span></div>
    <div class="chips" style="margin-top:6px">${chip('I linje med planen', 'data', ik('check', { storlek: 18 }))}${chip('−0,8 till −0,5', 'kontur')}</div>
    ${viktgraf({ trend: trend28, vagningar: vag28, band: band28, lo: 88.5, hi: 93, bredd: 364, hojd: 150, xEtiketter: xet })}
    <div class="liten svag flex mt1" style="gap:12px"><span class="flex" style="gap:4px"><i style="width:14px;height:3px;background:var(--data);border-radius:2px"></i>trend</span><span class="flex" style="gap:4px"><i style="width:6px;height:6px;border-radius:50%;background:var(--data-svag)"></i>vägning</span><span class="flex" style="gap:4px"><i style="width:14px;height:10px;background:var(--data-band)"></i>förväntat med planen</span></div>
  </section>
  ${kpi([['≈ 2 590', 'förbränning, kcal/dag'], ['92 %', 'följsamhet, 21 d'], ['v 50', 'prognos 90,0 kg']], 'k3 mt3')}
  ${avsnitt('Förslag <b>· 1</b>', `<div class="forslag">
    <div class="f-rubrik">${ik('lightbulb', { storlek: 20 })}Stegsnittet har minskat</div>
    <div class="mt3">${matare({ max: 10000, fyll: 6200, mal: 8000, vanster: 'Nu 6 200 steg/dag', hoger: 'förut 8 300 · mål 8 000' })}</div>
    <div class="f-text mt2">Att komma tillbaka motsvarar ≈ 90 kcal per dag.</div>
    <div class="knapprad"><span class="knapp primar liten">Uppfattat</span><span class="knapp text liten">Påminn nästa vecka</span><span style="flex:1"></span><span class="lank" style="color:inherit">Därför ${ik('chevron_right', { storlek: 18 })}</span></div>
  </div>`)}
  ${avsnitt('Förändringar', `<div class="grupp kompakt">${[
    ['wine_bar', 'Alkohol', '4 → 15', 'drycker', 4, 15, 16],
    ['cookie', 'Extra', '4 → 7', 'st', 4, 7, 16],
    ['monitor_weight', 'Dagar med vikt', '14 → 10', 'av 14', 14, 10, 14],
    ['exercise', 'Träningspass', '8 → 10', 'pass', 8, 10, 12],
    ['straighten', 'Midja', '100,0 → 98,5', 'cm', 100, 98.5, 104],
  ].map(([i, n, v, e, a, b, m]) => `<div class="rad"><span class="radikon rund" style="width:36px;height:36px">${ik(i, { storlek: 20 })}</span><div class="huvud"><div>${n}</div><div class="sub tal">${v} ${e}</div></div><span class="jmf"><span class="staplar"><i class="fore" style="width:${(a / m) * 100}%"></i><i class="nu" style="width:${(b / m) * 100}%"></i></span></span></div>`).join('')}</div>
  <div class="fotnot flex" style="gap:12px"><span class="flex" style="gap:4px"><i style="width:14px;height:6px;border-radius:3px;background:var(--gra-300)"></i>14 dagar före</span><span class="flex" style="gap:4px"><i style="width:14px;height:6px;border-radius:3px;background:var(--data)"></i>senaste 14 dagarna</span></div>`, '<span class="lank">14 d mot 14 d</span>')}
  ${avsnitt('Senaste ändringen', `<div class="grupp">${rad({ vanster: `<span class="radikon rund">${ik('history', { storlek: 20 })}</span>`, titel: 'Energimål −150 kcal', sub: '9 nov · takt −0,3 → −0,6 kg/v', pil: true, ik })}</div>`)}
  ${avsnitt('Milstolpar', `<div class="chips rulla" style="margin-top:0">${chip('Armhävningar 17 st', '', ik('military_tech', { storlek: 18 }))}${chip('30 dagar med vikt', '', ik('event_available', { storlek: 18 }))}${chip('Under 95 kg', '', ik('trending_down', { storlek: 18 }))}</div>`)}
  ${avsnitt('Underlag, 21 dagar', `<div class="grupp" style="padding:var(--s-4)">
    <div class="mellan etikett"><span>Vägningar</span><b class="tal">17 av 21</b></div>${matare({ max: 21, fyll: 17 })}
    <div class="mellan etikett mt3"><span>Kompletta dagar</span><b class="tal">16 av 21</b></div>${matare({ max: 21, fyll: 16 })}
  </div>
  <div class="grupp kompakt mt2">${rad({ titel: 'Tidigare förslag', hoger: '<span class="svag">1</span>', pil: true, ik })}${rad({ titel: 'Så räknas detta', pil: true, ik })}</div>`)}
</main>${meny(ik, 'utveckling')}`

const tabell = (huvud, rader, kolumner) => `<div class="grupp kompakt"><div class="rad" style="min-height:36px;font-size:var(--t-liten);color:var(--text-svag)">${huvud.map((h, i) => `<span style="${kolumner[i]}">${h}</span>`).join('')}</div>${rader.map((r) => `<div class="rad tal">${r.map((c, i) => `<span style="${kolumner[i]}">${c}</span>`).join('')}</div>`).join('')}</div>`
VYER.vikt = () => `<main class="sida">
  ${topp('Utveckling', 'Hösten 2026 · vecka 9')}
  ${utvFlikar('Vikt')}
  <section class="hjalte">
    <div class="hjalte-etikett">Trendvikt</div>
    <div class="hjalte-tal"><b>90,0</b><span>kg</span></div>
    <div class="chips" style="margin-top:6px">${chip('−0,6 senaste veckan', 'data')}${chip('−5,1 sedan start', 'data')}</div>
    <div class="segment litet mt4" style="margin-bottom:0;background:var(--yta)"><span class="vald">4 v</span><span>3 mån</span><span>1 år</span><span>Allt</span></div>
    ${viktgraf({ trend: trend28, vagningar: vag28, lo: 88.5, hi: 93, bredd: 364, hojd: 170, xEtiketter: xet, markeringar: [{ i: 22, text: 'Julbord' }] })}
  </section>
  ${kpi([['89,5', '7-dagarsmedel · 5 vägn.', 'kg'], ['89,6', 'i morse', 'kg'], ['84,0', 'målvikt', 'kg']], 'k3 mt3')}
  ${avsnitt('Vecka för vecka', tabell(['Vecka', 'Medel', 'Ändring', 'Vägn.'], [
    ['v 50', '89,5 kg', '−0,4', '3 av 4'], ['v 49', '89,9 kg', '−0,6', '5 av 7'], ['v 48', '90,5 kg', '−0,6', '6 av 7'], ['v 47', '91,1 kg', '−0,7', '7 av 7'], ['v 46', '91,8 kg', '−0,5', '7 av 7'],
  ], ['flex:1', 'width:80px;text-align:right', 'width:64px;text-align:right', 'width:72px;text-align:right;color:var(--text-svag)']) + '<div class="fotnot">Tryck på en vecka för att se och ändra dagarna.</div>', '<span class="lank">Alla veckor ' + ik('chevron_right', { storlek: 18 }) + '</span>')}
</main>${meny(ik, 'utveckling')}`

VYER.aktivitet = () => `<main class="sida">
  ${topp('Utveckling', 'Hösten 2026 · vecka 9')}
  ${utvFlikar('Aktivitet')}
  <section class="hjalte">
    <div class="hjalte-etikett">Steg per dag, den här veckan</div>
    <div class="hjalte-tal"><b>5 240</b><span>steg</span></div>
    <div class="chips" style="margin-top:6px">${chip('mål 8 000', 'kontur')}${chip('nått 1 av 3 dagar', 'kontur')}</div>
    ${stapelgraf([8330, 8140, 9870, 8130, 6380, 7840, 6450, 5240], ['v43', 'v44', 'v45', 'v46', 'v47', 'v48', 'v49', 'v50'], { max: 11000, mal: 8000, markera: 7, bredd: 356, hojd: 120 })}
  </section>
  ${kpi([['3 av 5', 'pass den här veckan'], ['105', 'minuter'], ['1 250 m', 'simning, senast']], 'k3 mt3')}
  ${avsnitt('Förslag', `<div class="forslag"><div class="f-rubrik">${ik('trending_up', { storlek: 20 })}Rask promenad: 40 → 45 min</div><div class="f-text">Har känts lätt eller måttligt de tre senaste gångerna.</div><div class="knapprad"><span class="knapp primar liten">Godkänn</span><span class="knapp text liten">Inte nu</span></div></div>`)}
  ${avsnitt('Fysiska tester', `<div class="grupp">${[
    ['Armhävningar', '17', 'st', '9 → 14 → 17', [9, 14, 17]],
    ['Planka', '80', 's', '45 → 65 → 80', [45, 65, 80]],
    ['Promenad 2 km', '18,4', 'min', '19,5 → 18,4', [19.5, 18.4]],
  ].map(([n, v, e, hist, s]) => rad({ titel: n, sub: hist, hoger: `<span class="flex"><span style="width:56px">${minigraf(s, { bredd: 56, hojd: 24 }).replace('class="graf"', 'style="display:block"')}</span><b>${v}</b> <span class="svag etikett">${e}</span></span>` })).join('')}</div>`, '<span class="lank">' + ik('add', { storlek: 18 }) + 'Test</span>')}
  ${avsnitt('Mer', `<div class="grupp">${rad({ vanster: `<span class="radikon">${ik('calendar_month', { storlek: 20 })}</span>`, titel: 'Vecka för vecka', sub: 'Steg, pass och minuter', pil: true, ik })}${rad({ vanster: `<span class="radikon">${ik('fitness_center', { storlek: 20 })}</span>`, titel: 'Träningsprogram', sub: 'Grundprogram · 3 pass/vecka', pil: true, ik })}${rad({ vanster: `<span class="radikon">${ik('steps', { storlek: 20 })}</span>`, titel: 'Stegmål', sub: 'Minst 8 000 per dag', pil: true, ik })}</div>`)}
</main>${meny(ik, 'utveckling')}`

const vanrad = (namn, vecka, text, ruta) => `<div class="rad" style="display:block;padding:var(--s-3) var(--s-4)"><div class="mellan"><span>${namn}</span><span class="flex">${punkter(vecka)}<b class="tal etikett" style="width:52px;text-align:right">${text}</b></span></div><div class="ruta mt2">${ruta.map((s) => `<i class="${s}"></i>`).join('')}</div></div>`
const ruta = (nej, okant, borjan = 0) => Array.from({ length: 28 }, (_, i) => (i < borjan ? 'okant' : nej.includes(i) ? 'nej' : okant.includes(i) ? 'okant' : 'ja'))
const fram = ['fram', 'fram', 'fram', 'fram']
VYER.vanor = () => `<main class="sida">
  ${topp('Utveckling', 'Hösten 2026 · vecka 9')}
  ${utvFlikar('Vanor')}
  <section class="hjalte">
    <div class="hjalte-etikett">Senaste 4 veckorna</div>
    <div class="hjalte-tal"><b>74</b><span>av 100 registrerade dagar</span></div>
    <div class="chips" style="margin-top:6px">${chip('4 aktiva vanor', 'kontur')}${chip('9 dagar utan svar', 'kontur')}</div>
  </section>
  ${avsnitt('Per vana', `<div class="grupp">
    ${vanrad('Alkoholfri dag', ['ja', 'ja', 'ja', ...fram], '3 av 3', ruta([4, 5, 11, 12, 18, 19, 25], [6, 20]))}
    ${vanrad('Grönsaker till middagen', ['ja', 'ja', 'ja', ...fram], '3 av 3', ruta([2, 3, 9, 15, 16, 22], [6, 20]))}
    ${vanrad('Inget kvällssnacks', ['ja', 'ja', 'ja', ...fram], '3 av 3', ruta([3, 4, 10, 17, 18, 24, 26], [6, 20]))}
    ${vanrad('Stretch 10 minuter', ['nej', 'nej', 'nej', ...fram], '0 av 3', ruta([1, 3, 4, 8, 10, 11, 12, 15, 16, 22, 23, 25, 26, 27], [6, 20]))}
  </div>
  <div class="fotnot flex" style="gap:12px"><span class="flex" style="gap:4px"><i style="width:12px;height:12px;border-radius:3px;background:var(--data)"></i>ja</span><span class="flex" style="gap:4px"><i style="width:12px;height:12px;border-radius:3px;background:var(--gra-200)"></i>nej</span><span class="flex" style="gap:4px"><i style="width:12px;height:12px;border-radius:3px;background:repeating-linear-gradient(135deg,var(--gra-200) 0 2px,transparent 2px 4px)"></i>inte registrerat</span><span style="flex:1"></span><span>4 veckor → i dag</span></div>`, '<span class="lank">Veckorna bakåt ' + ik('chevron_right', { storlek: 18 }) + '</span>')}
  <div class="mt4"><span class="knapp tonad liten" style="display:inline-flex">${ik('add', { storlek: 20 })}Vana</span></div>
</main>${meny(ik, 'utveckling')}`

VYER.matt = () => `<main class="sida">
  ${topp('Utveckling', 'Hösten 2026 · vecka 9')}
  ${utvFlikar('Mått')}
  <section class="hjalte">
    <div class="hjalte-etikett">Midja, senast 6 dec</div>
    <div class="hjalte-tal"><b>98,5</b><span>cm</span></div>
    <div class="chips" style="margin-top:6px">${chip('−1,5 sedan förra', 'data')}${chip('−5,5 sedan start', 'data')}</div>
    ${minigraf([104, 102.5, 101.5, 100, 98.5], { punkter: [104, 102.5, 101.5, 100, 98.5], hojd: 64, bredd: 356 })}
    <div class="mellan liten svag"><span>12 okt</span><span>6 dec</span></div>
  </section>
  ${avsnitt('Alla mått', `<div class="grupp">${rad({ titel: 'Midja', sub: '5 mätningar', hoger: '<b>98,5 cm</b><div class="sub">−5,5 sedan start</div>', pil: true, ik })}${rad({ titel: 'Höft', sub: '2 mätningar', hoger: '<b>106 cm</b><div class="sub">−2 sedan start</div>', pil: true, ik })}</div>`)}
  <div class="fotnot">Söndagsgenomgången föreslår att mäta midjan varannan vecka.</div>
  <div class="fast-botten" style="margin:var(--s-5) calc(-1 * var(--sidmarginal)) 0"><span class="knapp primar bred">${ik('add')}Nytt mått</span></div>
</main>${meny(ik, 'utveckling')}`

/* Söndagsgenomgången */
const stegnamn = ['Veckan som gått', 'Rapport', 'Planera', 'Inköp', 'Kopia']
const sondagTopp = (n, titel, under) => `<div class="mellan" style="padding-top:var(--s-2)">${tillbaka('Pausa')}<span class="svag etikett">Steg ${n} av 5</span></div>
  <div class="steg">${stegnamn.map((_, i) => `<i class="${i + 1 < n ? 'klar' : i + 1 === n ? 'nu' : ''}"></i>`).join('')}</div>
  <div class="mellan liten svag mt1">${stegnamn.map((s, i) => `<span style="flex:1;${i + 1 === n ? 'color:var(--text);font-weight:600' : ''}">${s}</span>`).join('')}</div>
  ${topp(titel, under)}`
VYER['sondag-1'] = () => `<main class="sida">
  ${sondagTopp(1, 'Vecka 49', '30 november – 6 december')}
  <section class="hjalte">
    <div class="hjalte-etikett">Trendvikt söndag</div>
    <div class="hjalte-tal"><b>90,5</b><span>kg</span></div>
    <div class="chips" style="margin-top:6px">${chip('−0,6 på veckan', 'data')}${chip('I linje med planen', 'data', ik('check', { storlek: 18 }))}</div>
    ${minigraf(trend28.slice(7, 21), { punkter: vag28.slice(7, 21), hojd: 48, bredd: 356 })}
  </section>
  ${avsnitt('Veckan i siffror', kpi([['89,9', 'veckomedel · 5 vägningar', 'kg'], ['6 450', 'steg/dag · mål nått 2 av 6'], ['4', 'pass · 130 min'], ['9', 'drycker ≈ 1 090 kcal']], 'rutnat'))}
  ${avsnitt('Mat, per dag', `<div class="grupp" style="padding:var(--s-4)">
    <div class="mellan etikett"><span>Energi <b class="tal">≈ 2 210 kcal</b></span><span class="svag">mål 1 850–2 050</span></div>${matare({ max: 2600, fyll: 2210, mal: [1850, 2050] })}
    <div class="mellan etikett mt3"><span>Protein <b class="tal">≈ 112 g</b></span><span class="svag">mål 140–170</span></div>${matare({ max: 200, fyll: 112, mal: [140, 170] })}
    <div class="liten svag mt3">Snitt på 6 av 7 dagar med komplett näring.</div>
  </div>`, '<span class="lank">Måltider ' + ik('chevron_right', { storlek: 18 }) + '</span>')}
  ${avsnitt('Vanor', `<div class="grupp kompakt">${[['Alkoholfri dag', ['ja', 'ja', 'ja', 'ja', 'nej', 'okant', 'okant'], '4 av 5'], ['Grönsaker till middagen', ['ja', 'nej', 'ja', 'ja', 'nej', 'okant', 'okant'], '3 av 5'], ['Inget kvällssnacks', ['ja', 'ja', 'nej', 'ja', 'nej', 'okant', 'okant'], '3 av 5'], ['Stretch 10 minuter', ['nej', 'ja', 'nej', 'ja', 'nej', 'okant', 'okant'], '2 av 5']].map(([n, p, t]) => `<div class="rad"><div class="huvud">${n}</div>${punkter(p)}<b class="tal etikett" style="width:48px;text-align:right">${t}</b></div>`).join('')}</div>`)}
  ${avsnitt('Förslag <b>· 1</b>', `<div class="forslag"><div class="f-rubrik">${ik('lightbulb', { storlek: 20 })}Stegsnittet har minskat</div><div class="f-text">8 300 → 6 200 steg/dag. Att komma tillbaka motsvarar ≈ 90 kcal per dag.</div><div class="knapprad"><span class="knapp primar liten">Uppfattat</span><span class="knapp text liten">Påminn nästa vecka</span></div></div>`)}
  ${avsnitt('Underlag', `<div class="chips" style="margin-top:0">${chip('Vikt 5 av 7', 'kontur')}${chip('Näring 6 av 7', 'kontur')}${chip('Steg 7 av 7', 'kontur')}${chip('Julbord lör', 'kontur', ik('bookmark', { storlek: 18 }))}</div>`)}
  <div class="grupp kompakt mt4">${rad({ titel: 'Förändringar mot veckorna före', sub: 'Alkohol, midja, pass', pil: true, ik })}${rad({ titel: 'Avvikelser och kommentarer', hoger: '<span class="svag">3</span>', pil: true, ik })}</div>
  <div class="fast-botten" style="margin:var(--s-4) calc(-1 * var(--sidmarginal)) 0"><span class="knapp primar bred">Nästa: Rapport till coachen</span></div>
</main>`

const valkort = (ikon, titel, sub, rek = false) => `<div class="grupp" style="padding:var(--s-4);display:flex;gap:var(--s-3);align-items:center;${rek ? 'box-shadow:inset 0 0 0 2px var(--accent)' : ''}"><span class="radikon rund" style="width:48px;height:48px;${rek ? 'background:var(--accent-yta);color:var(--pa-accent-yta)' : ''}">${ik(ikon)}</span><div style="flex:1"><div class="halvfet">${titel}</div><div class="etikett svag">${sub}</div></div>${ik('chevron_right')}</div>`
VYER['sondag-3'] = () => `<main class="sida">
  ${sondagTopp(3, 'Planera nästa vecka', 'Måndag 7 – söndag 13 december')}
  <section class="hjalte" style="padding:var(--s-4) var(--s-5)">
    <div class="hjalte-etikett">Redan planerat</div>
    <div class="hjalte-tal"><b style="font-size:40px">21</b><span>av 21 måltider</span></div>
    ${matare({ max: 21, fyll: 21 })}
    <div class="chips">${chip('3 tillagningar', 'kontur')}${chip('≈ 1 730 kcal/dag', 'kontur')}${chip('≈ 118 g protein', 'kontur')}</div>
  </section>
  ${avsnitt('Välj hur du vill börja', `<div style="display:grid;gap:var(--s-2)">
    ${valkort('content_copy', 'Kopiera veckan som gått', 'Bara tomma platser fylls. Kan ångras.')}
    ${valkort('content_paste', 'Importera från coachen', 'Klistra in coachens svar')}
    ${valkort('edit_calendar', 'Planera själv', 'Öppnar Vecka på nästa vecka')}
  </div>`)}
  <div class="fotnot">Vecka och Importera leder tillbaka hit.</div>
  <div class="fast-botten" style="margin:var(--s-5) calc(-1 * var(--sidmarginal)) 0"><span class="knapp kontur" style="flex:1">Tillbaka</span><span class="knapp primar" style="flex:2">Nästa: Inköpslista</span></div>
</main>`

/* Inställningar */
const irad = (ikon, titel, sub, hoger = '') => rad({ vanster: `<span class="radikon rund">${ik(ikon, { storlek: 20 })}</span>`, titel, sub, hoger, pil: true, ik })
VYER.installningar = () => `<main class="sida">
  <div style="padding-top:var(--s-2)">${tillbaka('Idag')}</div>
  ${topp('Inställningar', '')}
  <section class="hjalte">
    <div class="hjalte-etikett">Säkerhetskopia</div>
    <div class="hjalte-tal"><b style="font-size:32px">4 dagar</b><span>sedan</span></div>
    <div class="etikett svag mt1">All data finns bara i den här telefonen.</div>
    <div class="knapprad mt4"><span class="knapp primar" style="flex:1">Spara säkerhetskopia</span><span class="knapp kontur liten" style="height:48px">Återställ</span></div>
  </section>
  ${avsnitt('Plan och mål', `<div class="grupp">${irad('flag', 'Mål', 'Energi 1 850–2 050 · protein 140–170 · steg 8 000')}${irad('restaurant', 'Mat', 'Mina måltider, veckomall, matsal, kyl')}${irad('shopping_basket', 'Inköp', 'Butikens ordning, basvaror, varje vecka')}</div>`)}
  ${avsnitt('Registrering och insikter', `<div class="grupp">${irad('wb_twilight', 'Morgonregistrering', 'Visas direkt: energi, hunger, markera dag')}${irad('lightbulb', 'Insikter och förslag', 'Golv 1 500 kcal · milstolpar visas')}</div>`)}
  ${avsnitt('Import och export', `<div class="grupp">${irad('download', 'Importera', 'Recept, veckomeny, dagslogg, program')}${irad('upload', 'Exportera', 'Receptbiblioteket, historik (CSV)')}${irad('smart_toy', 'Instruktion till AI-coach', 'Kopiera texten')}</div>`)}
  ${avsnitt('Telefonen och appen', `<div class="grupp">${irad('storage', 'Lagring', 'Beständig lagring: av · 422 kB', `<span class="chip liten" style="background:var(--varning-yta);color:var(--varning)">Åtgärda</span>`)}${irad('info', 'Om appen', 'Version 0.7.1 · Vad är nytt')}</div>`)}
</main>${meny(ik, 'idag')}`

const malrad = (titel, varde, sub = '') => rad({ titel, sub, hoger: `<b>${varde}</b>`, pil: true, ik })
VYER['installningar-mal'] = () => `<main class="sida">
  <div style="padding-top:var(--s-2)">${tillbaka('Inställningar')}</div>
  ${topp('Mål', 'Hösten 2026 · viktnedgång · sedan 12 okt')}
  ${avsnitt('Per dag', `<div class="grupp">${malrad('Energi', '1 850–2 050 kcal', 'Sedan 9 nov')}${malrad('Protein', '140–170 g')}${malrad('Steg', 'minst 8 000')}</div><div class="fotnot">Ett ändrat mål gäller från i dag. Tidigare veckor behåller sitt mål. Appen ändrar aldrig målen själv.</div>`)}
  ${avsnitt('Program', `<div class="grupp">${malrad('Programtyp', 'Viktnedgång')}${malrad('Målvikt', '84,0 kg')}</div>`)}
  ${avsnitt('Insikter och förslag', `<div class="grupp">${malrad('Golv för energimålet', '1 500 kcal')}${malrad('Milstolpar', 'Visas')}</div>`)}
  ${avsnitt('Kroppsuppgifter', `<div class="grupp">${malrad('För förbränningens startvärde', 'Man · 1980 · 182 cm')}</div>`)}
</main>${meny(ik, 'idag')}`

VYER['installningar-mal-ark'] = () => VYER['installningar-mal']() + `<div class="sloja"></div><div class="ark">
  <div class="handtag"></div><div class="ark-titel"><span>Energi per dag</span>${ik('close')}</div>
  <div class="etikett svag mt1">Nu 1 850–2 050 kcal. Ett nytt mål gäller från i dag.</div>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:var(--s-3);margin-top:var(--s-4)">${[['Från', '1850'], ['Till', '2050']].map(([l, v]) => `<div><div class="etikett halvfet">${l}</div><div class="mellan" style="height:64px;border-radius:var(--r-falt);box-shadow:inset 0 0 0 1px var(--kontur);background:var(--yta);padding:0 var(--s-4);margin-top:6px"><b class="tal" style="font-size:26px">${v}</b><span class="svag">kcal</span></div></div>`).join('')}</div>
  <div class="etikett svag mt3">Fyll i båda för ett intervall. Tomt = inget mål.</div>
  <div class="knapp primar bred mt5">Spara</div>
</div>`

/* ---------- Bildtagning ---------- */
const ARK = new Set(['idag-lagg-till', 'vecka-lagg-till', 'recept-meny', 'installningar-mal-ark'])
const TMP = mkdtempSync(join(tmpdir(), 'runda2-'))
const browser = await chromium.launch()
const ctx = await browser.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 2, colorScheme: 'light', locale: 'sv-SE' })
const p = await ctx.newPage()
for (const [namn, vy] of Object.entries(VYER)) {
  if (BARA && !BARA.includes(namn)) continue
  const fil = join(TMP, `${namn}.html`)
  writeFileSync(fil, sida({ tokens: TOKENS, stil: STIL, innehall: vy(), kant: !ARK.has(namn) }))
  await p.goto(`file://${fil}`)
  await p.evaluate(() => document.fonts.ready)
  await p.waitForTimeout(100)
  await p.screenshot({ path: join(UT, `${namn}.png`), fullPage: !ARK.has(namn) })
  console.log('bild', namn)
}
await browser.close()
export { fmt }
