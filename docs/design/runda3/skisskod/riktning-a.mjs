// Riktning A – Levande färgspråk. Färg efter område, aldrig efter bra eller dåligt.
// Mat = aprikos/terrakotta, Aktivitet = havsblå, Kropp och vikt = djupt bläck, Plan och handlingar = gran.
// Struktur, typsnitt (Inter) och byggstenar är desamma som efter runda 2.
import { A } from './paletter.mjs'
import {
  ik, i20, pil, nerpil, topp, ikonknapp, status, lank, mark, sek, maltid, utvFlikar, stjarnor, matareRad, forandring, grafForklaring,
  veckodagar, veckaForklaring, stegHtml, portionsval, avsnitt, rad, kpi, matare, minigraf, viktgraf, meny, tal, trend14, vag14, RECEPT, KATIKON, ingredienser,
} from './gemensam.mjs'

export const id = 'a'
export const namn = 'A. Levande färgspråk'
export const palett = A

export const css = `
.omr-mat{--omr:var(--mat);--omr-yta:var(--mat-yta);--pa-omr-yta:var(--pa-mat-yta);--matare:var(--mat);--matare-svag:var(--mat-svag);--mark:var(--mat);--mark-svag:var(--mat-svag);--graf:var(--mat)}
.omr-akt{--omr:var(--akt);--omr-yta:var(--akt-yta);--pa-omr-yta:var(--pa-akt-yta);--matare:var(--akt);--matare-svag:var(--akt-svag);--mark:var(--akt);--mark-svag:var(--akt-svag);--graf:var(--akt)}
.omr-kropp{--omr:var(--kropp);--omr-yta:var(--kropp-yta);--pa-omr-yta:var(--pa-kropp-yta);--matare:var(--kropp);--matare-svag:var(--kropp-svag);--mark:var(--kropp);--mark-svag:var(--kropp-svag);--graf:var(--kropp);--graf-svag:var(--kropp-svag)}
.omr-plan{--omr:var(--plan);--omr-yta:var(--plan-yta);--pa-omr-yta:var(--pa-plan-yta);--graf:var(--plan)}
/* Ikonbehållare i områdets ton */
.ikonruta.omr{background:var(--omr-yta);color:var(--omr)}
.tonad .ikonruta.omr{background:var(--yta);color:var(--omr)}
/* Huvudkort i områdets ton: tonad yta, spåret i mätaren blir ljust */
.kort.tonad,.lista.tonad{background:var(--omr-yta)}
.tonad .matare{background:var(--yta)}
.tonad .rad .sub,.tonad .plan-kcal{color:var(--text-svag)}
/* Avsnittsrubrik med områdets symbol */
.avsnitt-titel{display:flex;align-items:center;gap:8px}
.avsnitt-titel .oi{color:var(--omr)}
/* Fyllt huvudkort (kropp och vikt) */
.hjalte.fylld{background:var(--kropp-fylld);color:var(--pa-kropp-fylld);--text:var(--pa-kropp-fylld);--text-svag:var(--pa-kropp-fylld-svag);--avdelare:var(--kropp-fylld-linje);--linje:var(--kropp-fylld-linje);
  --graf:var(--pa-kropp-fylld);--graf-svag:var(--kropp-fylld-punkt);--graf-kant:var(--kropp-fylld);--graf-band:rgb(255 255 255 / 0.1);--graf-stod:var(--kropp-fylld-linje);--graf-text:var(--pa-kropp-fylld-svag);--yta-hog:var(--kropp-fylld-linje);--yta:var(--kropp-fylld)}
.hjalte.fylld .status,.hjalte.fylld .status .ikon{color:var(--pa-kropp-fylld)}
.hjalte.fylld .status.svag{color:var(--pa-kropp-fylld-svag)}
.hjalte.fylld .bock{background:var(--pa-kropp-fylld);color:var(--kropp-fylld)}
.hjalte.fylld .segment.litet{background:rgb(255 255 255 / 0.1)}
.hjalte.fylld .segment.litet span{color:var(--pa-kropp-fylld-svag)}
.hjalte.fylld .segment.litet span.vald{background:var(--pa-kropp-fylld);color:var(--kropp-fylld);box-shadow:none}
.hjalte.fylld .ht-etikett{color:var(--pa-kropp-fylld-svag)}
.kpi .k-tal .ki{display:inline-block;vertical-align:-3px;margin-right:4px;color:var(--omr)}
.staplar i.nu{background:var(--omr)}
/* Veckoremsan: dagens kolumn i gran, måltidsmarkörer i matens ton */
.remsa{display:grid;grid-template-columns:repeat(7,1fr);margin:0 -8px}
.remsa>div{text-align:center;padding:8px 0 10px;border-radius:14px}
.remsa .idag{background:var(--plan-yta);box-shadow:inset 0 0 0 2px var(--plan)}
.remsa .idag .d{color:var(--pa-plan-yta);font-weight:600}
.remsa .mk{display:flex;flex-direction:column;align-items:center;gap:5px;margin-top:8px;height:46px;justify-content:center}
.dag-idag{box-shadow:inset 0 0 0 2px var(--plan)}
.pill .ikon{color:var(--omr,var(--accent))}
.stegnr{width:28px;height:28px;border-radius:50%;background:var(--mat-yta);color:var(--pa-mat-yta);display:grid;place-items:center;font-weight:600;font-size:var(--t-etikett);flex:none}
.pv{width:36px;height:36px;border-radius:50%;display:grid;place-items:center;background:var(--mat-yta);color:var(--pa-mat-yta)}
.receptband{background:var(--mat-yta);margin:0 calc(-1 * var(--sidmarginal));padding:0 var(--sidmarginal) var(--s-5);border-radius:0 0 28px 28px}
.receptband .stor{width:64px;height:64px;border-radius:18px;background:var(--yta);color:var(--mat);display:grid;place-items:center}
.forslag.akt{background:var(--akt-yta);color:var(--pa-akt-yta)}
.forslag.akt .matare{background:var(--yta)}
.forslag.akt .matare .fyll{background:var(--akt)}
.forslag.akt .matare .streck{background:var(--pa-akt-yta)}
.meny .vald .p{background:var(--plan-yta);color:var(--pa-plan-yta)}
`

const omrIkon = (namn) => `<span class="oi">${ik(namn, { storlek: 20, fylld: true })}</span>`
const omrRuta = (namn, omr) => `<span class="ikonruta omr omr-${omr}">${ik(namn)}</span>`
const titel = (text, ikon) => `${omrIkon(ikon)}${text}`

const attGora = avsnitt('Att göra <small>2</small>', `<div class="lista">
  ${rad({ vanster: omrRuta('ac_unit', 'mat'), titel: 'Ta fram köttfärslasagne ur frysen', sub: 'Till lunch i morgon', pil: pil() })}
  <div class="rad block" style="padding-top:var(--s-2);padding-bottom:var(--s-2)">
    <div class="flex">${omrRuta('star', 'mat')}<div style="flex:1">Hur smakade pastan i går?</div><span class="ikonknapp" style="margin-right:-12px;color:var(--text-svag)">${ik('close')}</span></div>
    <div style="padding-left:52px">${stjarnor()}</div>
  </div></div>`)

const huvudkort = `<section class="kort hjalte fylld">
  <div class="ht-etikett"><span class="flex" style="gap:6px">${ik('monitor_weight', { storlek: 18, fylld: true })}Trendvikt</span>${i20('chevron_right')}</div>
  <div class="huvudtal"><b>90,0</b><span>kg</span></div>
  <div class="statusrad">${status('trending_down', '−0,6 kg senaste veckan')}</div>
  ${minigraf(trend14, { punkter: vag14, hojd: 52 })}
  <div class="ht-fot"><span class="bock">${ik('check', { storlek: 16 })}</span><span style="flex:1">I morse <b class="tal">89,6 kg</b> · steg i går <b class="tal">${tal(8280)}</b></span>${i20('chevron_right')}</div>
</section>`

const idag = () => `<main class="sida">
  ${topp('Torsdag 10 december', 'Vecka 50 · Hösten 2026, vecka 9', `<span class="ikonknappar">${ikonknapp('settings')}</span>`)}
  ${huvudkort}
  ${attGora}
  <div class="omr-mat">${avsnitt(titel('Mat i dag', 'restaurant'), `<div class="lista tonad kompakt">
    ${maltid('Frukost', 'aten', 'Gröt med bär', '420')}
    ${maltid('Lunch', 'plan', 'Matsal, normal', '≈ 720', true)}
    ${maltid('Middag', 'plan', 'Pasta med kalkonfärssås', '≈ 560', true)}
    <div class="rad block" style="padding-top:var(--s-3)">
      ${matareRad(`≈ ${tal(420)}`, 'kcal ätet', `${tal(1850)}–${tal(2050)}`, { max: 2400, fyll: 420, plan: 1700, mal: [1850, 2050] }, true)}
      ${matareRad('≈ 28 g', 'protein ätet', '140–170 g', { max: 200, fyll: 28, plan: 114, mal: [140, 170] })}
    </div></div>
    <div class="mellan" style="align-items:flex-start"><div class="forklaring"><span>${mark('aten')}ätet</span><span>${mark('plan')}planerat</span><span>≈ uppskattat</span></div><span style="margin-top:4px">${sek('Lägg till')}</span></div>`, { hoger: lank('Vecka') })}</div>
  <div class="omr-akt">${avsnitt(titel('Aktivitet', 'directions_walk'), `<div class="lista tonad">
    ${rad({ vanster: omrRuta('sports_gymnastics', 'akt'), titel: 'Kroppsvikt A', sub: '25 min · 4 övningar', hoger: sek('Klar', 'check') })}
    <div class="rad block" style="padding-top:var(--s-2)"><div class="flex">${omrRuta('steps', 'akt')}<div style="flex:1"><div class="matare-text"><span>Steg i går <b>${tal(8280)}</b></span><span class="svag">mål ${tal(8000)}</span></div>${matare({ max: 10000, fyll: 8280, mal: 8000 })}</div></div></div>
  </div>`, { hoger: lank('Pass', 'add', true) })}</div>
</main>${meny('idag')}`

/* ---------- Vecka ---------- */
const remsa = () => `<div class="remsa omr-mat">${veckodagar.map(([d, n, m, kcal, l]) => `<div class="${l === 'idag' ? 'idag' : ''}">
  <div class="liten d ${l === 'idag' ? '' : 'svag'}">${d}</div><div class="halvfet tal" style="font-size:17px">${n}</div>
  <div class="mk">${m.map((x) => mark(x)).join('')}</div>
  <div class="liten tal ${l === 'varit' ? 'halvfet' : 'plan-kcal'}" style="margin-top:6px;white-space:nowrap;letter-spacing:-0.02em">${kcal}</div></div>`).join('')}</div>`
const dagsrad = (d, kcal, prickar, sub = '') => `<div class="rad"><div class="huvud"><div class="halvfet">${d}</div>${sub ? `<div class="sub">${sub}</div>` : ''}</div><span class="flex omr-mat" style="gap:6px">${prickar.map((x) => mark(x)).join('')}</span><div class="hoger etikett" style="width:76px">${kcal}</div><span class="pil">${nerpil()}</span></div>`
const dagHuvud = (t, extra = '', kcal = '') => `<div class="avsnitt-huvud"><div class="flex" style="gap:10px"><span class="avsnitt-titel">${t}</span>${extra}</div><span class="flex" style="gap:var(--s-3)">${kcal ? `<span class="plan-kcal etikett tal">${kcal}</span>` : ''}${sek('Lägg till')}</span></div>`
const pass = (namn) => `<div class="rad omr-akt"><span class="typ">Pass</span>${mark('plan')}<div class="huvud">${namn}</div></div>`
const laga = (n, sub) => rad({ vanster: omrRuta('skillet', 'mat'), titel: `<span class="halvfet">Laga: ${n}</span>`, sub, pil: pil() })
const omrPill = (text, ikon, omr, antal = '') => `<span class="pill omr-${omr}">${ik(ikon, { storlek: 18, fylld: true })}${text}${antal ? ` <span class="antal">${antal}</span>` : ''}</span>`

const vecka = () => `<main class="sida">
  ${topp('Vecka 50', '7–13 december', `<span class="knapp primar liten" style="margin-top:4px">${i20('add')}Planera</span>`)}
  <div class="mellan" style="margin:-4px -12px 4px">${lank('Förra', 'chevron_left', true)}${lank('Nästa')}</div>
  <section class="kort" style="padding:var(--s-3)">
    ${remsa()}
    <div class="omr-mat">${veckaForklaring}</div>
    <div class="kpi k3">
      <div class="omr-mat"><div class="k-tal">≈ ${tal(1730)}</div><div class="k-etikett flex" style="gap:4px"><span style="color:var(--mat)">${ik('restaurant', { storlek: 14, fylld: true })}</span>kcal per dag</div></div>
      <div class="omr-mat"><div class="k-tal">≈ 118 g</div><div class="k-etikett flex" style="gap:4px"><span style="color:var(--mat)">${ik('egg_alt', { storlek: 14, fylld: true })}</span>protein per dag</div></div>
      <div class="omr-akt"><div class="k-tal">3 av 6</div><div class="k-etikett flex" style="gap:4px"><span style="color:var(--akt)">${ik('directions_walk', { storlek: 14, fylld: true })}</span>pass klara</div></div>
    </div>
  </section>
  <div class="pillrad">${omrPill('Kyl och frys', 'kitchen', 'mat', '5')}${omrPill('Veckorapport', 'edit_note', 'plan')}</div>
  ${avsnitt('Har varit', `<div class="lista delad">${dagsrad('Mån 7', tal(1730), ['aten', 'aten', 'aten'])}${dagsrad('Tis 8', tal(1730), ['aten', 'aten', 'aten'])}${dagsrad('Ons 9', `≈ ${tal(1900)}`, ['aten', 'aten', 'aten'], 'Restaurang till middag')}</div>`)}
  <section class="avsnitt">${dagHuvud('Torsdag 10', status('', 'I dag', 'accent'), `≈ ${tal(1700)}`)}
  <div class="lista kompakt dag-idag omr-mat">
    ${maltid('Frukost', 'aten', 'Gröt med bär', '420')}
    ${maltid('Lunch', 'plan', 'Matsal, normal', '≈ 720', true)}
    ${maltid('Middag', 'plan', 'Pasta med kalkonfärssås', '≈ 560', true)}
    ${pass('Kroppsvikt A · 25 min')}
  </div></section>
  <section class="avsnitt">${dagHuvud('Fredag 11', '', `≈ ${tal(1620)}`)}
  <div class="lista kompakt omr-mat">
    ${maltid('Frukost', 'plan', 'Gröt med bär', '≈ 420', true)}
    ${maltid('Lunch', 'plan', 'Köttfärslasagne', '≈ 640', true)}
    ${maltid('Middag', 'plan', 'Pasta med kalkonfärssås', '≈ 560', true)}
  </div></section>
  <section class="avsnitt">${dagHuvud('Lördag 12', '', `≈ ${tal(1730)}`)}
  <div class="lista kompakt omr-mat">
    ${laga('Kycklingtacos i ugn', '2 portioner · 35 min')}
    ${maltid('Frukost', 'plan', 'Helgfrukost', '≈ 520', true)}
    ${maltid('Lunch', 'plan', 'Pasta med kalkonfärssås', '≈ 560', true)}
    ${maltid('Middag', 'plan', 'Kycklingtacos i ugn', '≈ 650', true)}
    ${pass('Simning · 52 × 25 m')}
  </div></section>
</main>${meny('vecka')}`

/* ---------- Receptlistan ---------- */
const receptlista = () => `<main class="sida">
  ${topp('Recept', '10 recept', `<span class="ikonknappar">${ikonknapp('add')}</span>`)}
  <div class="flex" style="height:52px;border-radius:999px;background:var(--yta);padding:0 16px;gap:12px;margin-top:8px;color:var(--text-svag)">${ik('search')}<span>Sök namn, ingrediens eller tagg</span></div>
  <div class="pillrad omr-mat" style="overflow:hidden">${omrPill('Filter', 'tune', 'mat')}${omrPill('Favoriter', 'favorite', 'mat')}${omrPill('Snabbt', 'timer', 'mat')}${omrPill('Proteinrikt', 'egg_alt', 'mat')}</div>
  <div class="mellan" style="margin-top:4px"><span class="etikett svag">Sorterat efter namn</span>${lank('Namn A–Ö', 'swap_vert')}</div>
  <div class="lista delad indrag omr-mat">${RECEPT.map((r) => rad({
    vanster: omrRuta(KATIKON[r.kat], 'mat'),
    titel: `<span class="halvfet">${r.namn}</span>`,
    sub: `≈ ${r.kcal} kcal · ${r.tid}`,
    hoger: `<div class="flex" style="gap:6px;justify-content:flex-end;color:var(--mat)">${r.fav ? ik('favorite', { storlek: 20, fylld: true }) : ''}${r.betyg ? `<span class="flex etikett" style="gap:2px;color:var(--text)">${ik('star', { storlek: 16, fylld: true })}${r.betyg}</span>` : ''}</div>`,
  })).join('')}</div>
</main>${meny('recept')}`

/* ---------- Ett recept ---------- */
const recept = () => `<main class="sida" style="padding-bottom:0">
  <div class="receptband">
    <div class="appbar"><span class="tillbaka">${ik('arrow_back')}Recept</span><span style="flex:1"></span><span class="ikonknapp" style="color:var(--mat)">${ik('favorite', { fylld: true })}</span>${ikonknapp('more_vert')}</div>
    <div class="flex" style="gap:var(--s-4);align-items:center;margin-top:var(--s-2)"><span class="stor">${ik('oven_gen', { storlek: 36 })}</span><h1 style="font-size:26px;line-height:1.2;margin:0;font-weight:700;color:var(--pa-mat-yta)">Kycklinggratäng med potatis</h1></div>
    <div class="statusrad" style="margin-top:var(--s-3)">${status('star', '5 av 5', '', { fylld: true })}${status('ac_unit', 'Frysvänlig', 'svag')}${status('schedule', '60 min', 'svag')}</div>
    <div class="statusrad">${status('sell', 'vardag, gratäng, meal prep, kyckling, ugn', 'svag')}</div>
  </div>
  <div class="kort mt4">${kpi([['≈ 520', 'kcal'], ['≈ 48 g', 'protein'], ['60 min', '20 aktiv'], ['4', 'portioner']], 'k4 kort')}</div>
  <div class="fotnot">Per portion · uppskattat</div>
  <div class="klister"><span class="avsnitt-titel">Ingredienser <small>8</small></span>${portionsval}</div>
  <div class="lista">${ingredienser.map(([m, n]) => `<div class="rad" style="min-height:48px"><b class="tal" style="width:64px">${m}</b><div class="huvud">${n}</div></div>`).join('')}
  <div class="rad" style="min-height:48px"><span class="svag etikett" style="width:64px">Hemma</span><div class="huvud svag">salt 1 tsk · svartpeppar</div></div></div>
  <div class="klister"><span class="avsnitt-titel">Gör så här <small>5 steg</small></span></div>
  ${stegHtml()}
  <div class="fast-botten"><span class="knapp sekundar" style="flex:1">${ik('add')}Planera</span><span class="knapp primar" style="flex:1.4">${ik('skillet')}Börja laga</span></div>
</main>${meny('recept')}`

/* ---------- Insikter ---------- */
const kpiOmr = (omr, ikon, v, etikett) => `<div class="omr-${omr}"><div class="k-tal"><span class="ki">${ik(ikon, { storlek: 18, fylld: true })}</span>${v}</div><div class="k-etikett">${etikett}</div></div>`
const insikter = () => `<main class="sida">
  ${topp('Utveckling', 'Hösten 2026 · vecka 9')}
  ${utvFlikar('Insikter')}
  <section class="kort hjalte fylld">
    <div class="ht-etikett">Takt, senaste 3 veckorna</div>
    <div class="huvudtal"><b>−0,6</b><span>kg per vecka</span></div>
    <div class="statusrad" style="flex-direction:column;gap:4px">${status('check_circle', 'I linje med planen')}${status('', 'Troligen mellan −0,5 och −0,8 kg per vecka', 'svag')}</div>
    <div class="segment litet"><span class="vald">4 veckor</span><span>3 månader</span></div>
    ${viktgraf()}
    ${grafForklaring}
  </section>
  <div class="kort mt3"><div class="kpi k3 kort">${kpiOmr('mat', 'local_fire_department', `≈ ${tal(2590)}`, 'förbränning, kcal per dag')}${kpiOmr('plan', 'task_alt', '92 %', 'följsamhet, 3 veckor')}${kpiOmr('kropp', 'event', '88 kg', 'troligen vecka 2–4')}</div></div>
  ${avsnitt('Förslag <small>1</small>', `<div class="forslag akt">
    <div class="mellan" style="margin:-12px 0 -8px"><div class="f-rubrik">${ik('directions_walk', { storlek: 20, fylld: true })}Stegsnittet har minskat</div><span class="lank" style="color:inherit">Därför${i20('chevron_right')}</span></div>
    <div class="mt3"><div class="matare-text"><span>Nu <b>${tal(6200)}</b> steg per dag</span><span>mål ${tal(8000)}</span></div>${matare({ max: 10000, fyll: 6200, mal: 8000 })}</div>
    <div class="f-text">Förut ${tal(8300)}. Att komma tillbaka motsvarar ungefär 90 kcal per dag.</div>
    <div class="knapprad mt2"><span class="knapp primar liten">Uppfattat</span><span class="knapp text liten" style="color:var(--pa-akt-yta)">Påminn nästa vecka</span></div>
  </div>`)}
  ${avsnitt('Förändringar', `<div class="lista">
    ${forandring(omrRuta('wine_bar', 'mat'), 'Alkohol', '4', '15', 'drycker', 4, 15, 16, 'omr-mat')}
    ${forandring(omrRuta('cookie', 'mat'), 'Extra', '4', '7', 'gånger', 4, 7, 16, 'omr-mat')}
    ${forandring(omrRuta('monitor_weight', 'kropp'), 'Dagar med vikt', '14', '10', 'av 14', 14, 10, 14, 'omr-kropp')}
    ${forandring(omrRuta('exercise', 'akt'), 'Träningspass', '8', '10', 'pass', 8, 10, 12, 'omr-akt')}
    ${forandring(omrRuta('straighten', 'kropp'), 'Midja', '100,0', '98,5', 'cm', 100, 98.5, 104, 'omr-kropp')}
  </div>
  <div class="forklaring"><span><i style="width:16px;height:6px;border-radius:3px;background:var(--yta-hogst);display:inline-block"></i>14 dagar före</span><span><i style="width:16px;height:6px;border-radius:3px;background:var(--text-svag);display:inline-block"></i>senaste 14 dagarna, i områdets färg</span></div>`, { under: 'Senaste 14 dagarna mot de 14 dagarna före' })}
  ${avsnitt('Mer', `<div class="lista">
    ${rad({ vanster: omrRuta('history', 'plan'), titel: 'Energimålet sänktes 150 kcal', sub: '9 nov · takten nu −0,6, före −0,3', pil: pil() })}
    ${rad({ vanster: omrRuta('military_tech', 'kropp'), titel: 'Milstolpar', sub: 'Senast: 17 armhävningar, 3 dec', hoger: '<span class="svag">3</span>', pil: pil() })}
    ${rad({ vanster: omrRuta('fact_check', 'plan'), titel: 'Underlag', sub: '17 av 21 dagar med vikt, 16 kompletta', pil: pil() })}
  </div>`)}
</main>${meny('utveckling')}`

export const vyer = { idag, vecka, receptlista, recept, insikter }
