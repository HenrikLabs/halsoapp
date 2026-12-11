// Riktning C – Matglädje. Bilder och illustrationer bär upplevelsen: Dagens middag som stort bildkort,
// recept som rutnät och vågrät rad med bilder, samma illustrationer för kategorier och tomma lägen,
// varmare neutrala toner och ett mjukt rubriktypsnitt (Fraunces, SIL OFL 1.1, följer med appen).
// Bilderna är platshållare (illustrationer.mjs) i väntan på egna foton.
import { C } from './paletter.mjs'
import { bild, kategoriIll } from './illustrationer.mjs'
import {
  ik, i20, pil, nerpil, topp, ikonknapp, status, lank, mark, sek, utvFlikar, stjarnor, matareRad, forandring, grafForklaring,
  veckodagar, veckaForklaring, stegHtml, portionsval, avsnitt, rad, kpi, matare, minigraf, viktgraf, meny, tal, trend14, vag14, RECEPT, ingredienser,
} from './gemensam.mjs'

export const id = 'c'
export const namn = 'C. Matglädje'
export const palett = C

export const css = `
:root{--rubrik:'Fraunces',Georgia,serif}
.topp h1,.avsnitt-titel,.serif{font-family:var(--rubrik);font-variation-settings:'SOFT' 100}
.topp h1{font-size:32px;font-weight:600;letter-spacing:-0.01em}
.avsnitt-titel{font-size:20px;font-weight:600}
.avsnitt-titel small{font-family:var(--typsnitt)}
.bild{display:block;width:100%;height:100%;filter:var(--bild-filter)}
.tumme{width:44px;height:44px;border-radius:50%;overflow:hidden;flex:none;box-shadow:0 0 0 2px var(--yta)}
.tumme.liten{width:36px;height:36px}
.tumme.kvadrat{border-radius:14px;width:56px;height:56px}
.ill{color:var(--text);display:block}
.illruta{width:44px;height:44px;border-radius:50%;background:var(--yta-hog);display:grid;place-items:center;flex:none}
.bildkort{background:var(--yta);border-radius:24px;overflow:hidden}
.bildkort .b{height:196px;position:relative}
.bildkort .text{padding:14px 18px 16px}
.bildkort .namn{font-family:var(--rubrik);font-variation-settings:'SOFT' 100;font-size:22px;font-weight:600;line-height:1.2}
.overbild{position:absolute;display:flex;align-items:center;gap:6px;background:rgb(255 252 247 / .94);color:#251f19;border-radius:999px;height:32px;padding:0 12px;font-size:13px;font-weight:600}
.rundknapp{width:40px;height:40px;border-radius:50%;background:rgb(255 252 247 / .94);color:#251f19;display:grid;place-items:center}
.rad .typ{width:58px}
.stegnr{width:28px;height:28px;border-radius:50%;background:var(--yta-hog);display:grid;place-items:center;font-weight:600;font-size:var(--t-etikett);flex:none}
.pv{width:36px;height:36px;border-radius:50%;display:grid;place-items:center;background:var(--yta-hog)}
.vagrat{display:flex;gap:12px;overflow:hidden;margin:0 calc(-1 * var(--sidmarginal));padding:0 var(--sidmarginal)}
.vagrat .kortet{flex:none;width:236px}
.vagrat .kortet .b{height:150px;border-radius:20px;overflow:hidden;position:relative}
.rutnat{display:grid;grid-template-columns:1fr 1fr;gap:16px 12px}
.rutnat .b{height:132px;border-radius:20px;overflow:hidden;position:relative}
.rnamn{font-family:var(--rubrik);font-variation-settings:'SOFT' 100;font-size:17px;font-weight:600;line-height:1.2;margin-top:8px}
.hjalteBild{height:290px;margin:0 calc(-1 * var(--sidmarginal));position:relative}
.ark-topp{background:var(--bakgrund);border-radius:28px 28px 0 0;margin:-28px calc(-1 * var(--sidmarginal)) 0;padding:20px var(--sidmarginal) 0;position:relative}
`

const tumme = (namn, klass = '') => `<span class="tumme ${klass}">${bild(namn, { b: 120, h: 120, rekvisita: false })}</span>`
const illRuta = (namn) => `<span class="illruta">${kategoriIll(namn, 30)}</span>`
const maltid = (typ, s, namn, kcal, planerat, b) => `<div class="rad"><span class="typ">${typ}</span>${tumme(b, 'liten')}<div class="huvud">${namn}</div>${mark(s)}${kcal ? `<div class="hoger etikett ${planerat ? 'plan-kcal' : ''}" style="width:52px">${kcal}</div>` : ''}</div>`

const idag = () => `<main class="sida">
  ${topp('Torsdag 10 december', 'Vecka 50 · Hösten 2026, vecka 9', `<span class="ikonknappar">${ikonknapp('settings')}</span>`)}
  <section class="kort hjalte">
    <div class="ht-etikett">Trendvikt ${i20('chevron_right')}</div>
    <div class="huvudtal"><b>90,0</b><span>kg</span></div>
    <div class="statusrad">${status('trending_down', '−0,6 kg senaste veckan', 'data')}</div>
    ${minigraf(trend14, { punkter: vag14, hojd: 52 })}
    <div class="ht-fot"><span class="bock">${ik('check', { storlek: 16 })}</span><span style="flex:1">I morse <b class="tal">89,6 kg</b> · steg i går <b class="tal">${tal(8280)}</b></span>${i20('chevron_right')}</div>
  </section>
  ${avsnitt('Att göra <small>2</small>', `<div class="lista">
    ${rad({ vanster: tumme('lasagne'), titel: 'Ta fram köttfärslasagne ur frysen', sub: 'Till lunch i morgon', pil: pil() })}
    <div class="rad block" style="padding-top:var(--s-2);padding-bottom:var(--s-2)">
      <div class="flex" style="gap:12px">${tumme('pasta')}<div style="flex:1">Hur smakade pastan i går?</div><span class="ikonknapp" style="margin-right:-12px;color:var(--text-svag)">${ik('close')}</span></div>
      <div style="padding-left:56px">${stjarnor()}</div></div></div>`)}
  ${avsnitt('Mat i dag', `
    <div class="bildkort">
      <div class="b">${bild('pasta', { b: 372, h: 196 })}<span class="overbild" style="left:12px;top:12px">${ik('dinner_dining', { storlek: 16 })}Dagens middag</span></div>
      <div class="text"><div class="mellan" style="align-items:flex-start"><div><div class="namn">Pasta med kalkonfärssås</div><div class="etikett svag mt1 tal">${mark('plan')} planerad · ≈ 560 kcal · 30 min</div></div><span class="pil svag" style="margin-top:4px">${pil()}</span></div></div>
    </div>
    <div class="lista kompakt mt3">
      ${maltid('Frukost', 'aten', 'Gröt med bär', '420', false, 'grot')}
      ${maltid('Lunch', 'plan', 'Matsal, normal', '≈ 720', true, 'matsal')}
      <div class="rad block" style="padding-top:var(--s-3)">
        ${matareRad(`≈ ${tal(420)}`, 'kcal ätet', `${tal(1850)}–${tal(2050)}`, { max: 2400, fyll: 420, plan: 1700, mal: [1850, 2050] }, true)}
        ${matareRad('≈ 28 g', 'protein ätet', '140–170 g', { max: 200, fyll: 28, plan: 114, mal: [140, 170] })}
      </div></div>
    <div class="mellan" style="align-items:flex-start"><div class="forklaring"><span>${mark('aten')}ätet</span><span>${mark('plan')}planerat</span><span>≈ uppskattat</span></div><span style="margin-top:4px">${sek('Lägg till')}</span></div>`, { hoger: lank('Vecka') })}
  ${avsnitt('Aktivitet', `<div class="lista">
    ${rad({ vanster: `<span class="ikonruta">${ik('sports_gymnastics')}</span>`, titel: 'Kroppsvikt A', sub: '25 min · 4 övningar', hoger: sek('Klar', 'check') })}
    <div class="rad block" style="padding-top:var(--s-2)"><div class="flex"><span class="ikonruta">${ik('steps')}</span><div style="flex:1"><div class="matare-text"><span>Steg i går <b>${tal(8280)}</b></span><span class="svag">mål ${tal(8000)}</span></div>${matare({ max: 10000, fyll: 8280, mal: 8000 })}</div></div></div>
  </div>`, { hoger: lank('Pass', 'add', true) })}
</main>${meny('idag')}`

/* ---------- Vecka ---------- */
const remsa = () => `<div style="display:grid;grid-template-columns:repeat(7,1fr);margin:0 -8px">${veckodagar.map(([d, n, m, kcal, l]) => `<div style="text-align:center;padding:8px 0 10px;border-radius:14px;${l === 'idag' ? 'box-shadow:inset 0 0 0 2px var(--accent)' : ''}">
  <div class="liten ${l === 'idag' ? 'halvfet' : 'svag'}" style="${l === 'idag' ? 'color:var(--accent)' : ''}">${d}</div><div class="serif" style="font-size:19px;font-weight:600">${n}</div>
  <div style="display:flex;flex-direction:column;align-items:center;gap:5px;margin-top:8px;height:46px;justify-content:center">${m.map((x) => mark(x)).join('')}</div>
  <div class="liten tal ${l === 'varit' ? 'halvfet' : 'plan-kcal'}" style="margin-top:6px;white-space:nowrap;letter-spacing:-0.02em">${kcal}</div></div>`).join('')}</div>`
const dagsrad = (d, kcal, prickar, bilder, sub = '') => `<div class="rad"><div class="huvud"><div class="halvfet">${d}</div>${sub ? `<div class="sub">${sub}</div>` : ''}</div><span class="flex" style="gap:6px">${prickar.map((x) => mark(x)).join('')}</span><div class="hoger etikett" style="width:68px">${kcal}</div><span class="pil">${nerpil()}</span></div>`
const dagHuvud = (t, extra = '', kcal = '') => `<div class="avsnitt-huvud"><div class="flex" style="gap:10px"><span class="avsnitt-titel">${t}</span>${extra}</div><span class="flex" style="gap:var(--s-3)">${kcal ? `<span class="plan-kcal etikett tal">${kcal}</span>` : ''}${sek('Lägg till')}</span></div>`
const laga = (b, n, sub) => `<div class="rad">${`<span class="tumme kvadrat">${bild(b, { b: 120, h: 120, rekvisita: false })}</span>`}<div class="huvud"><div class="halvfet">Laga: ${n}</div><div class="sub">${sub}</div></div><span class="pil">${pil()}</span></div>`
const pass = (n) => `<div class="rad"><span class="typ">Pass</span><span class="illruta" style="width:36px;height:36px">${ik('directions_walk', { storlek: 20 })}</span><div class="huvud">${n}</div>${mark('plan')}<div style="width:52px"></div></div>`

const vecka = () => `<main class="sida">
  ${topp('Vecka 50', '7–13 december', `<span class="knapp primar liten" style="margin-top:4px">${i20('add')}Planera</span>`)}
  <div class="mellan" style="margin:-4px -12px 4px">${lank('Förra', 'chevron_left', true)}${lank('Nästa')}</div>
  <section class="kort" style="padding:var(--s-3)">${remsa()}${veckaForklaring}
    ${kpi([[`≈ ${tal(1730)}`, 'kcal per dag'], ['≈ 118 g', 'protein per dag'], ['3 av 6', 'pass klara']], 'k3')}</section>
  <div class="pillrad">${`<span class="pill">${ik('kitchen', { storlek: 18 })}Kyl och frys <span class="antal">5</span></span><span class="pill">${ik('edit_note', { storlek: 18 })}Veckorapport</span>`}</div>
  ${avsnitt('Har varit', `<div class="lista delad">${dagsrad('Mån 7', tal(1730), ['aten', 'aten', 'aten'], ['grot', 'matsal', 'chili'])}${dagsrad('Tis 8', tal(1730), ['aten', 'aten', 'aten'], ['grot', 'chili', 'gratang'])}${dagsrad('Ons 9', `≈ ${tal(1900)}`, ['aten', 'aten', 'aten'], ['oats', 'gratang', 'matsal'], 'Restaurang till middag')}</div>`)}
  <section class="avsnitt">${dagHuvud('Torsdag 10', status('', 'I dag', 'accent'), `≈ ${tal(1700)}`)}
  <div class="lista kompakt" style="box-shadow:inset 0 0 0 2px var(--accent)">
    ${maltid('Frukost', 'aten', 'Gröt med bär', '420', false, 'grot')}
    ${maltid('Lunch', 'plan', 'Matsal, normal', '≈ 720', true, 'matsal')}
    ${maltid('Middag', 'plan', 'Pasta med kalkonfärssås', '≈ 560', true, 'pasta')}
    ${pass('Kroppsvikt A · 25 min')}
  </div></section>
  <section class="avsnitt">${dagHuvud('Fredag 11', '', `≈ ${tal(1620)}`)}
  <div class="lista kompakt">
    ${maltid('Frukost', 'plan', 'Gröt med bär', '≈ 420', true, 'grot')}
    ${maltid('Lunch', 'plan', 'Köttfärslasagne', '≈ 640', true, 'lasagne')}
    ${maltid('Middag', 'plan', 'Pasta med kalkonfärssås', '≈ 560', true, 'pasta')}
  </div></section>
  <section class="avsnitt">${dagHuvud('Lördag 12', '', `≈ ${tal(1730)}`)}
  <div class="lista kompakt">
    ${laga('tacos', 'Kycklingtacos i ugn', '2 portioner · 35 min')}
    ${maltid('Frukost', 'plan', 'Helgfrukost', '≈ 520', true, 'helgfrukost')}
    ${maltid('Lunch', 'plan', 'Pasta med kalkonfärssås', '≈ 560', true, 'pasta')}
    ${maltid('Middag', 'plan', 'Kycklingtacos i ugn', '≈ 650', true, 'tacos')}
    ${pass('Simning · 52 × 25 m')}
  </div></section>
</main>${meny('vecka')}`

/* ---------- Receptlistan ---------- */
const hjarta = (fylld) => `<span class="rundknapp" style="position:absolute;right:8px;top:8px;width:36px;height:36px;${fylld ? 'color:#1d6656' : ''}">${ik('favorite', { storlek: 20, fylld })}</span>`
const receptlista = () => {
  const fav = RECEPT.filter((r) => r.fav)
  return `<main class="sida">
  ${topp('Recept', '10 recept', `<span class="ikonknappar">${ikonknapp('add')}</span>`)}
  <div class="flex" style="height:52px;border-radius:999px;background:var(--yta);padding:0 16px;gap:12px;margin-top:8px;color:var(--text-svag)">${ik('search')}<span>Sök namn, ingrediens eller tagg</span></div>
  <div class="pillrad" style="overflow:hidden">${[['Filter', 'tune'], ['Favoriter', 'favorite'], ['Snabbt', 'timer'], ['Proteinrikt', 'egg_alt']].map(([t, i]) => `<span class="pill">${ik(i, { storlek: 18 })}${t}</span>`).join('')}</div>
  ${avsnitt('Favoriter <small>3</small>', `<div class="vagrat">${fav.map((r) => `<div class="kortet"><div class="b">${bild(r.bild, { b: 236, h: 150 })}${hjarta(true)}</div><div class="rnamn">${r.namn}</div><div class="etikett svag mt1 tal">≈ ${r.kcal} kcal · ${r.tid}${r.betyg ? ` · ★ ${r.betyg}` : ''}</div></div>`).join('')}</div>`)}
  ${avsnitt('Alla recept', `<div class="rutnat">${RECEPT.map((r) => `<div><div class="b">${bild(r.bild, { b: 180, h: 132, rekvisita: false })}${r.fav ? hjarta(true) : ''}</div><div class="rnamn">${r.namn}</div><div class="etikett svag mt1 tal">≈ ${r.kcal} kcal · ${r.tid}</div></div>`).join('')}</div>`, { hoger: lank('Namn A–Ö', 'swap_vert') })}
</main>${meny('recept')}`
}

/* ---------- Ett recept ---------- */
const recept = () => `<main class="sida" style="padding-bottom:0">
  <div class="hjalteBild">${bild('gratang', { b: 412, h: 290 })}
    <span class="rundknapp" style="position:absolute;left:16px;top:16px">${ik('arrow_back')}</span>
    <span class="rundknapp" style="position:absolute;right:64px;top:16px;color:#1d6656">${ik('favorite', { fylld: true })}</span>
    <span class="rundknapp" style="position:absolute;right:16px;top:16px">${ik('more_vert')}</span></div>
  <div class="ark-topp">
    <h1 class="serif" style="font-size:30px;line-height:1.15;margin:0;font-weight:600">Kycklinggratäng med potatis</h1>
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
const nr = (n) => `<span class="ikonruta">${ik(n)}</span>`
const insikter = () => `<main class="sida">
  ${topp('Utveckling', 'Hösten 2026 · vecka 9')}
  ${utvFlikar('Insikter')}
  <section class="kort hjalte">
    <div class="ht-etikett">Takt, senaste 3 veckorna</div>
    <div class="huvudtal"><b>−0,6</b><span>kg per vecka</span></div>
    <div class="statusrad" style="flex-direction:column;gap:4px">${status('check_circle', 'I linje med planen', 'data')}${status('', 'Troligen mellan −0,5 och −0,8 kg per vecka', 'svag')}</div>
    <div class="segment litet"><span class="vald">4 veckor</span><span>3 månader</span></div>
    ${viktgraf()}${grafForklaring}
  </section>
  <div class="kort mt3">${kpi([[`≈ ${tal(2590)}`, 'förbränning, kcal per dag'], ['92 %', 'följsamhet, 3 veckor'], ['88 kg', 'troligen vecka 2–4']], 'k3 kort')}</div>
  ${avsnitt('Förslag <small>1</small>', `<div class="forslag">
    <div class="mellan" style="margin:-12px 0 -8px"><div class="f-rubrik">${ik('lightbulb', { storlek: 20 })}Stegsnittet har minskat</div><span class="lank" style="color:inherit">Därför${i20('chevron_right')}</span></div>
    <div class="mt3"><div class="matare-text"><span>Nu <b>${tal(6200)}</b> steg per dag</span><span>mål ${tal(8000)}</span></div>${matare({ max: 10000, fyll: 6200, mal: 8000 })}</div>
    <div class="f-text">Förut ${tal(8300)}. Att komma tillbaka motsvarar ungefär 90 kcal per dag.</div>
    <div class="knapprad mt2"><span class="knapp primar liten">Uppfattat</span><span class="knapp text liten">Påminn nästa vecka</span></div>
  </div>`)}
  ${avsnitt('Förändringar', `<div class="lista">
    ${forandring(nr('wine_bar'), 'Alkohol', '4', '15', 'drycker', 4, 15, 16)}
    ${forandring(nr('cookie'), 'Extra', '4', '7', 'gånger', 4, 7, 16)}
    ${forandring(nr('monitor_weight'), 'Dagar med vikt', '14', '10', 'av 14', 14, 10, 14)}
    ${forandring(nr('exercise'), 'Träningspass', '8', '10', 'pass', 8, 10, 12)}
  </div>`, { under: 'Senaste 14 dagarna mot de 14 dagarna före' })}
  ${avsnitt('Mer', `<div class="lista">
    ${rad({ vanster: nr('history'), titel: 'Energimålet sänktes 150 kcal', sub: '9 nov · takten nu −0,6, före −0,3', pil: pil() })}
    ${rad({ vanster: nr('military_tech'), titel: 'Milstolpar', sub: 'Senast: 17 armhävningar, 3 dec', hoger: '<span class="svag">3</span>', pil: pil() })}
    ${rad({ vanster: nr('fact_check'), titel: 'Underlag', sub: '17 av 21 dagar med vikt, 16 kompletta', pil: pil() })}
  </div>`)}
</main>${meny('utveckling')}`

export const vyer = { idag, vecka, receptlista, recept, insikter }
