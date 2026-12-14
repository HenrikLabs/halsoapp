// Riktning B – Bento och karaktär. Idag som rutnät med rutor av olika storlek, ett rubriktypsnitt med personlighet
// (Bricolage Grotesque, SIL OFL 1.1, följer med appen), större och fetare rubriker och tal, fyllda ikoner för aktivt,
// större rundning och mjuka skuggor. Färgerna är desamma som i dag. En mörk ruta per vy för det man kan göra något åt.
import { B } from './paletter.mjs'
import {
  ik, i20, pil, nerpil, ikonknapp, status, lank, mark, sek, maltid, utvFlikar, stjarnor, matareRad, forandring, grafForklaring,
  veckodagar, veckaForklaring, stegHtml, portionsval, avsnitt, rad, matare, minigraf, viktgraf, meny, tal, trend14, vag14, RECEPT, KATIKON, ingredienser,
} from './gemensam.mjs'

export const id = 'b'
export const namn = 'B. Bento och karaktär'
export const palett = B

export const css = `
:root{--rubrik:'Bricolage Grotesque',var(--typsnitt);--r-grupp:28px;--r-ruta:28px}
.topp h1{font-family:var(--rubrik);font-size:32px;font-weight:800;letter-spacing:-0.025em;line-height:1.05}
.topp{padding-top:28px}
.ruta{background:var(--yta);border-radius:var(--r-ruta);box-shadow:var(--skugga);padding:18px 18px 16px;position:relative;overflow:hidden}
.lista,.kort{border-radius:var(--r-ruta);box-shadow:var(--skugga);background:var(--yta)}
.bento{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.bento .bred{grid-column:span 2}
.r-etikett{display:flex;align-items:center;justify-content:space-between;gap:6px;font-size:var(--t-etikett);font-weight:600;color:var(--text-svag)}
.r-etikett .flex{gap:6px}
.r-etikett .ikon{color:var(--text)}
.jattetal{font-family:var(--rubrik);font-weight:700;font-size:84px;line-height:.95;letter-spacing:-0.04em;font-variant-numeric:tabular-nums;margin-top:10px;display:flex;align-items:baseline;gap:6px}
.jattetal small{font-family:var(--typsnitt);font-size:20px;font-weight:600;color:var(--text-svag);letter-spacing:0}
.stortal{font-family:var(--rubrik);font-weight:700;font-size:40px;line-height:1;letter-spacing:-0.03em;font-variant-numeric:tabular-nums;margin-top:12px}
.stortal small{font-family:var(--typsnitt);font-size:14px;font-weight:600;color:var(--text-svag);letter-spacing:0;margin-left:4px}
.mellantal{font-family:var(--rubrik);font-weight:700;font-size:26px;line-height:1.05;letter-spacing:-0.02em;font-variant-numeric:tabular-nums}
.avsnitt-titel{font-family:var(--rubrik);font-size:21px;font-weight:700;letter-spacing:-0.01em}
.avsnitt{margin-top:28px}
.ruta.tonad{background:var(--accent-yta);color:var(--pa-accent-yta);box-shadow:none}
.ruta.tonad .r-etikett,.ruta.tonad .svag,.ruta.tonad .r-etikett .ikon{color:var(--pa-accent-yta)}
.ruta.mork{background:var(--ruta-fylld);color:var(--pa-ruta-fylld);box-shadow:none;--text:var(--pa-ruta-fylld);--text-svag:var(--pa-ruta-fylld-svag)}
.ruta.mork .knapp.ljus{background:var(--pa-ruta-fylld);color:var(--ruta-fylld)}
.ht-fot{border-top:1px solid var(--avdelare);margin:14px -18px -16px;padding:0 18px}
.ikonruta{width:44px;height:44px;border-radius:14px}
.ikonruta .ikon{width:24px;height:24px}
.meny .p{width:64px}
.knapp.primar,.knapp.sekundar{box-shadow:0 1px 0 rgb(255 255 255 / .2) inset}
.pill{height:40px;margin:4px 0;box-shadow:none;background:var(--yta);box-shadow:var(--skugga)}
.remsa{display:grid;grid-template-columns:repeat(7,1fr);gap:4px}
.remsa>div{text-align:center;padding:10px 0;border-radius:18px;background:var(--yta-hog)}
.remsa .idag{background:var(--accent);color:var(--accent-text);--mark:var(--accent-text);--mark-svag:var(--accent-text)}
.remsa .idag .svag,.remsa .idag .plan-kcal{color:var(--accent-text)}
.remsa .n{font-family:var(--rubrik);font-weight:700;font-size:22px;line-height:1.1}
.remsa .mk{display:flex;flex-direction:column;align-items:center;gap:5px;margin-top:8px;height:46px;justify-content:center}
.stegnr{width:36px;height:36px;border-radius:12px;background:var(--yta-hog);display:grid;place-items:center;font-family:var(--rubrik);font-weight:700;font-size:18px;flex:none}
.pv{width:36px;height:36px;border-radius:12px;display:grid;place-items:center;background:var(--yta-hog)}
.dag-titel{font-family:var(--rubrik);font-size:21px;font-weight:700}
.segment{background:var(--yta-hogst)}
.segment span.vald{box-shadow:var(--skugga)}
.forslag{border-radius:var(--r-ruta)}
.tonad-bar .matare{background:rgb(255 255 255 / .55)}
.ruta.mork .matare{background:rgb(255 255 255 / .16)}.ruta.mork .matare .fyll{background:var(--pa-ruta-fylld)}.ruta.mork .matare .streck{background:var(--pa-ruta-fylld)}
`

const r = (innehall, klass = '', stil = '') => `<section class="ruta ${klass}" style="${stil}">${innehall}</section>`
const etikett = (ikon, text, hoger = '') => `<div class="r-etikett"><span class="flex">${ik(ikon, { storlek: 18, fylld: true })}${text}</span>${hoger}</div>`
const ruta = (namn, fylld = true) => `<span class="ikonruta">${ik(namn, { fylld })}</span>`
const topp = (titel, under, hoger = '') => `<header class="topp"><div><h1>${titel}</h1>${under ? `<div class="under">${under}</div>` : ''}</div>${hoger}</header>`

/** Rundmätare: samma regler som den vågräta (fylld = ätet, rand = planerat, streck = målintervallet), bara en annan form. */
function bage({ max, fyll, plan, mal, storlek = 128 }) {
  const R = storlek / 2 - 12, c = storlek / 2, start = 135, svep = 270
  const pkt = (v) => { const a = ((start + (svep * Math.min(v, max)) / max) * Math.PI) / 180; return [c + R * Math.cos(a), c + R * Math.sin(a)] }
  const bagen = (fran, till) => { const [x1, y1] = pkt(fran), [x2, y2] = pkt(till); const stor = ((till - fran) / max) * svep > 180 ? 1 : 0; return `M${x1.toFixed(1)} ${y1.toFixed(1)} A ${R} ${R} 0 ${stor} 1 ${x2.toFixed(1)} ${y2.toFixed(1)}` }
  const streck = (v) => { const a = ((start + (svep * v) / max) * Math.PI) / 180; return `<line x1="${(c + (R - 8) * Math.cos(a)).toFixed(1)}" y1="${(c + (R - 8) * Math.sin(a)).toFixed(1)}" x2="${(c + (R + 9) * Math.cos(a)).toFixed(1)}" y2="${(c + (R + 9) * Math.sin(a)).toFixed(1)}" stroke="var(--text)" stroke-width="2.5" stroke-linecap="round"/>` }
  return `<svg width="${storlek}" height="${storlek}" viewBox="0 0 ${storlek} ${storlek}" style="display:block;margin:4px auto -14px"><defs><pattern id="rand" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="3" height="6" fill="var(--data-svag)"/></pattern></defs>
    <path d="${bagen(0, max)}" fill="none" stroke="var(--spar)" stroke-width="14" stroke-linecap="round"/>
    <path d="${bagen(0, plan)}" fill="none" stroke="url(#rand)" stroke-width="14" stroke-linecap="round"/>
    <path d="${bagen(0, fyll)}" fill="none" stroke="var(--data)" stroke-width="14" stroke-linecap="round"/>
    ${streck(mal[0])}${streck(mal[1])}
    <text x="${c}" y="${c + 4}" text-anchor="middle" style="font:700 22px var(--rubrik);font-variant-numeric:tabular-nums;letter-spacing:-0.02em" fill="var(--text)">≈ 420</text>
    <text x="${c}" y="${c + 22}" text-anchor="middle" style="font:500 13px var(--typsnitt)" fill="var(--text-svag)">kcal ätet</text></svg>`
}

const idag = () => `<main class="sida">
  ${topp('Torsdag 10 december', 'Vecka 50 · Hösten 2026, vecka 9', `<span class="ikonknappar">${ikonknapp('settings')}</span>`)}
  <div class="bento mt2">
    ${r(`${etikett('monitor_weight', 'Trendvikt', i20('chevron_right'))}
      <div class="jattetal">90,0<small>kg</small></div>
      <div class="statusrad">${status('trending_down', '−0,6 kg senaste veckan', 'data')}</div>
      ${minigraf(trend14, { punkter: vag14, hojd: 48, bredd: 336 })}
      <div class="ht-fot"><span class="bock">${ik('check', { storlek: 16 })}</span><span style="flex:1">I morse <b class="tal">89,6 kg</b> · steg i går <b class="tal">${tal(8280)}</b></span>${i20('chevron_right')}</div>`, 'bred')}
    ${r(`${etikett('local_fire_department', 'Energi')}${bage({ max: 2400, fyll: 420, plan: 1700, mal: [1850, 2050] })}
      <div class="liten svag" style="text-align:center">mål ${tal(1850)}–${tal(2050)}</div>
      <div class="liten mt2" style="text-align:center">Protein <b class="tal">≈ 28 g</b></div>`)}
    ${r(`${etikett('steps', 'Steg i går')}<div class="stortal">${tal(8280)}</div><div class="liten svag mt1">mål ${tal(8000)}</div>
      <div style="margin-top:22px">${matare({ max: 10000, fyll: 8280, mal: 8000 })}</div>
      <div class="liten svag" style="margin-top:22px">Snitt 7 dagar</div><div class="mellantal" style="margin-top:2px">${tal(7140)}</div>`)}
    ${r(`${etikett('restaurant', 'Nästa måltid')}<div class="mellantal mt3" style="font-size:22px">Lunch</div><div class="mt1">Matsal, normal</div><div class="etikett mt2">≈ 720 kcal</div>`, 'tonad')}
    ${r(`${etikett('sports_gymnastics', 'Pass i dag')}<div class="mellantal mt3" style="font-size:22px">Kroppsvikt A</div><div class="svag mt1">25 min</div><span class="knapp ljus liten mt2" style="padding:0 16px">${i20('check')}Klar</span>`, 'mork')}
  </div>
  ${avsnitt('Att göra <small>2</small>', `<div class="lista">
    ${rad({ vanster: ruta('ac_unit'), titel: 'Ta fram köttfärslasagne ur frysen', sub: 'Till lunch i morgon', pil: pil() })}
    <div class="rad block" style="padding-top:var(--s-2);padding-bottom:var(--s-2)">
      <div class="flex">${ruta('star')}<div style="flex:1">Hur smakade pastan i går?</div><span class="ikonknapp" style="margin-right:-12px;color:var(--text-svag)">${ik('close')}</span></div>
      <div style="padding-left:56px">${stjarnor()}</div></div></div>`)}
  ${avsnitt('Mat i dag', `<div class="lista kompakt">
    ${maltid('Frukost', 'aten', 'Gröt med bär', '420')}
    ${maltid('Lunch', 'plan', 'Matsal, normal', '≈ 720', true)}
    ${maltid('Middag', 'plan', 'Pasta med kalkonfärssås', '≈ 560', true)}
  </div>
  <div class="mellan" style="align-items:flex-start"><div class="forklaring"><span>${mark('aten')}ätet</span><span>${mark('plan')}planerat</span><span>≈ uppskattat</span></div><span style="margin-top:4px">${sek('Lägg till')}</span></div>`, { hoger: lank('Vecka') })}
</main>${meny('idag')}`

/* ---------- Vecka ---------- */
const remsa = () => `<div class="remsa">${veckodagar.map(([d, n, m, kcal, l]) => `<div class="${l === 'idag' ? 'idag' : ''}">
  <div class="liten svag">${d}</div><div class="n tal">${n}</div>
  <div class="mk">${m.map((x) => mark(x)).join('')}</div>
  <div class="liten tal ${l === 'varit' ? 'halvfet' : 'plan-kcal'}" style="margin-top:6px;white-space:nowrap;letter-spacing:-0.03em;font-size:12.5px">${kcal}</div></div>`).join('')}</div>`
const dagsrad = (d, kcal, prickar, sub = '') => `<div class="rad"><div class="huvud"><div class="halvfet">${d}</div>${sub ? `<div class="sub">${sub}</div>` : ''}</div><span class="flex" style="gap:6px">${prickar.map((x) => mark(x)).join('')}</span><div class="hoger etikett" style="width:76px">${kcal}</div><span class="pil">${nerpil()}</span></div>`
const dagHuvud = (t, extra = '', kcal = '') => `<div class="avsnitt-huvud"><div class="flex" style="gap:10px"><span class="dag-titel">${t}</span>${extra}</div><span class="flex" style="gap:var(--s-3)">${kcal ? `<span class="plan-kcal etikett tal">${kcal}</span>` : ''}${sek('Lägg till')}</span></div>`
const kpiRuta = (v, e, ikon) => r(`<div class="r-etikett"><span class="flex">${ik(ikon, { storlek: 16, fylld: true })}</span></div><div class="mellantal mt2">${v}</div><div class="liten svag mt1">${e}</div>`, '', 'padding:14px 14px 12px')

const vecka = () => `<main class="sida">
  ${topp('Vecka 50', '7–13 december', `<span class="knapp primar liten" style="margin-top:4px">${i20('add')}Planera</span>`)}
  <div class="mellan" style="margin:-4px -12px 4px">${lank('Förra', 'chevron_left', true)}${lank('Nästa')}</div>
  ${r(`${remsa()}${veckaForklaring}`, '', 'padding:12px')}
  <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-top:12px">${kpiRuta(`≈ ${tal(1730)}`, 'kcal per dag', 'local_fire_department')}${kpiRuta('≈ 118 g', 'protein per dag', 'egg_alt')}${kpiRuta('3 av 6', 'pass klara', 'directions_walk')}</div>
  <div class="pillrad">${`<span class="pill">${ik('kitchen', { storlek: 18, fylld: true })}Kyl och frys <span class="antal">5</span></span><span class="pill">${ik('edit_note', { storlek: 18, fylld: true })}Veckorapport</span>`}</div>
  ${avsnitt('Har varit', `<div class="lista delad">${dagsrad('Mån 7', tal(1730), ['aten', 'aten', 'aten'])}${dagsrad('Tis 8', tal(1730), ['aten', 'aten', 'aten'])}${dagsrad('Ons 9', `≈ ${tal(1900)}`, ['aten', 'aten', 'aten'], 'Restaurang till middag')}</div>`)}
  <section class="avsnitt">${dagHuvud('Torsdag 10', status('', 'I dag', 'accent'), `≈ ${tal(1700)}`)}
  <div class="lista kompakt" style="box-shadow:inset 0 0 0 2px var(--accent),var(--skugga)">
    ${maltid('Frukost', 'aten', 'Gröt med bär', '420')}
    ${maltid('Lunch', 'plan', 'Matsal, normal', '≈ 720', true)}
    ${maltid('Middag', 'plan', 'Pasta med kalkonfärssås', '≈ 560', true)}
    ${maltid('Pass', 'plan', 'Kroppsvikt A · 25 min')}
  </div></section>
  <section class="avsnitt">${dagHuvud('Fredag 11', '', `≈ ${tal(1620)}`)}
  <div class="lista kompakt">
    ${maltid('Frukost', 'plan', 'Gröt med bär', '≈ 420', true)}
    ${maltid('Lunch', 'plan', 'Köttfärslasagne', '≈ 640', true)}
    ${maltid('Middag', 'plan', 'Pasta med kalkonfärssås', '≈ 560', true)}
  </div></section>
  <section class="avsnitt">${dagHuvud('Lördag 12', '', `≈ ${tal(1730)}`)}
  <div class="lista kompakt">
    ${rad({ vanster: `<span class="ikonruta" style="background:var(--accent-yta);color:var(--pa-accent-yta)">${ik('skillet', { fylld: true })}</span>`, titel: '<span class="halvfet">Laga: Kycklingtacos i ugn</span>', sub: '2 portioner · 35 min', pil: pil() })}
    ${maltid('Frukost', 'plan', 'Helgfrukost', '≈ 520', true)}
    ${maltid('Lunch', 'plan', 'Pasta med kalkonfärssås', '≈ 560', true)}
    ${maltid('Middag', 'plan', 'Kycklingtacos i ugn', '≈ 650', true)}
    ${maltid('Pass', 'plan', 'Simning · 52 × 25 m')}
  </div></section>
</main>${meny('vecka')}`

/* ---------- Receptlistan ---------- */
const filter = (t, ikon, vald = false) => `<span class="pill" style="${vald ? 'background:var(--text);color:var(--bakgrund)' : ''}">${ikon ? ik(ikon, { storlek: 18, fylld: vald }) : ''}${t}</span>`
const receptlista = () => `<main class="sida">
  ${topp('Recept', '10 recept', `<span class="ikonknappar">${ikonknapp('add')}</span>`)}
  <div class="flex" style="height:56px;border-radius:20px;background:var(--yta);box-shadow:var(--skugga);padding:0 18px;gap:12px;margin-top:8px;color:var(--text-svag)">${ik('search')}<span>Sök namn, ingrediens eller tagg</span></div>
  <div class="pillrad" style="overflow:hidden;margin-top:12px">${filter('Alla', '', true)}${filter('Favoriter', 'favorite')}${filter('Snabbt', 'bolt')}${filter('Proteinrikt', 'egg_alt')}${filter('Filter', 'tune')}</div>
  <div class="mellan" style="margin-top:4px"><span class="etikett svag">Sorterat efter namn</span>${lank('Namn A–Ö', 'swap_vert')}</div>
  <div class="lista delad indrag">${RECEPT.map((x) => rad({
    vanster: ruta(KATIKON[x.kat]),
    titel: `<span class="halvfet">${x.namn}</span>`,
    sub: `≈ ${x.kcal} kcal · ${x.tid}`,
    hoger: `<div class="flex" style="gap:6px;justify-content:flex-end">${x.fav ? `<span style="color:var(--accent)">${ik('favorite', { storlek: 20, fylld: true })}</span>` : ''}${x.betyg ? `<span class="flex etikett" style="gap:2px">${ik('star', { storlek: 16, fylld: true })}${x.betyg}</span>` : ''}</div>`,
  })).join('')}</div>
</main>${meny('recept')}`

/* ---------- Ett recept ---------- */
const kpi4 = (v, e) => r(`<div class="mellantal" style="font-size:20px;white-space:nowrap">${v}</div><div class="liten svag mt1">${e}</div>`, '', 'padding:14px 10px 12px;text-align:center;border-radius:22px')
const recept = () => `<main class="sida" style="padding-bottom:0">
  <div class="appbar"><span class="tillbaka">${ik('arrow_back')}Recept</span><span style="flex:1"></span><span class="ikonknapp" style="color:var(--accent)">${ik('favorite', { fylld: true })}</span>${ikonknapp('more_vert')}</div>
  <span class="ikonruta" style="width:72px;height:72px;border-radius:24px;margin-top:8px;background:var(--yta);box-shadow:var(--skugga)">${ik('oven_gen', { storlek: 40, fylld: true }).replace('<svg ', '<svg style="width:40px;height:40px" ')}</span>
  <h1 style="font-family:var(--rubrik);font-size:36px;font-weight:800;letter-spacing:-0.025em;line-height:1.05;margin:16px 0 0">Kycklinggratäng med potatis</h1>
  <div class="statusrad" style="margin-top:var(--s-3)">${status('star', '5 av 5', '', { fylld: true })}${status('ac_unit', 'Frysvänlig', 'svag')}${status('schedule', '60 min', 'svag')}</div>
  <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:16px">${kpi4('≈ 520', 'kcal')}${kpi4('≈ 48 g', 'protein')}${kpi4('60 min', '20 aktiv')}${kpi4('4', 'portioner')}</div>
  <div class="fotnot">Per portion · uppskattat</div>
  <div class="klister"><span class="avsnitt-titel">Ingredienser <small>8</small></span>${portionsval}</div>
  <div class="lista">${ingredienser.map(([m, n]) => `<div class="rad" style="min-height:48px"><b class="tal" style="width:64px">${m}</b><div class="huvud">${n}</div></div>`).join('')}
  <div class="rad" style="min-height:48px"><span class="svag etikett" style="width:64px">Hemma</span><div class="huvud svag">salt 1 tsk · svartpeppar</div></div></div>
  <div class="klister"><span class="avsnitt-titel">Gör så här <small>5 steg</small></span></div>
  ${stegHtml()}
  <div class="fast-botten"><span class="knapp sekundar" style="flex:1">${ik('add')}Planera</span><span class="knapp primar" style="flex:1.4">${ik('skillet', { fylld: true })}Börja laga</span></div>
</main>${meny('recept')}`

/* ---------- Insikter ---------- */
const insikter = () => `<main class="sida">
  ${topp('Utveckling', 'Hösten 2026 · vecka 9')}
  ${utvFlikar('Insikter')}
  ${r(`${etikett('speed', 'Takt, senaste 3 veckorna')}
    <div class="jattetal">−0,6<small>kg per vecka</small></div>
    <div class="statusrad" style="flex-direction:column;gap:4px">${status('check_circle', 'I linje med planen', 'data')}${status('', 'Troligen mellan −0,5 och −0,8 kg per vecka', 'svag')}</div>
    <div class="segment litet"><span class="vald">4 veckor</span><span>3 månader</span></div>
    ${viktgraf({ bredd: 336 })}${grafForklaring}`)}
  <div class="bento mt3">
    ${r(`${etikett('local_fire_department', 'Förbränning')}<div class="stortal" style="font-size:32px">≈ ${tal(2590)}</div><div class="liten svag mt1">kcal per dag</div>`)}
    ${r(`${etikett('task_alt', 'Följsamhet')}<div class="stortal" style="font-size:32px">92<small>%</small></div><div class="liten svag mt1">senaste 3 veckorna</div>`)}
    ${r(`${etikett('event', 'Prognos')}<div class="flex" style="align-items:baseline;gap:10px"><div class="stortal" style="font-size:32px">88<small>kg</small></div><div class="etikett">troligen vecka 2–4</div></div>`, 'bred')}
    ${r(`${etikett('lightbulb', 'Förslag', `<span class="lank" style="color:inherit;margin:-12px -12px -12px 0">Därför${i20('chevron_right')}</span>`)}
      <div class="mellantal mt2">Stegsnittet har minskat</div>
      <div class="mt3"><div class="matare-text"><span>Nu <b>${tal(6200)}</b> steg per dag</span><span>mål ${tal(8000)}</span></div>${matare({ max: 10000, fyll: 6200, mal: 8000, klass: 'pa-mork' })}</div>
      <div class="etikett mt2" style="color:var(--text-svag)">Förut ${tal(8300)}. Att komma tillbaka motsvarar ungefär 90 kcal per dag.</div>
      <div class="knapprad mt3"><span class="knapp ljus liten" style="padding:0 18px">Uppfattat</span><span class="knapp text liten" style="color:var(--text)">Påminn nästa vecka</span></div>`, 'mork bred')}
  </div>
  ${avsnitt('Förändringar', `<div class="lista">
    ${forandring(ruta('wine_bar', false), 'Alkohol', '4', '15', 'drycker', 4, 15, 16)}
    ${forandring(ruta('cookie', false), 'Extra', '4', '7', 'gånger', 4, 7, 16)}
    ${forandring(ruta('monitor_weight', false), 'Dagar med vikt', '14', '10', 'av 14', 14, 10, 14)}
    ${forandring(ruta('exercise', false), 'Träningspass', '8', '10', 'pass', 8, 10, 12)}
  </div>`, { under: 'Senaste 14 dagarna mot de 14 dagarna före' })}
  ${avsnitt('Mer', `<div class="lista">
    ${rad({ vanster: ruta('history', false), titel: 'Energimålet sänktes 150 kcal', sub: '9 nov · takten nu −0,6, före −0,3', pil: pil() })}
    ${rad({ vanster: ruta('military_tech', false), titel: 'Milstolpar', sub: 'Senast: 17 armhävningar, 3 dec', hoger: '<span class="svag">3</span>', pil: pil() })}
  </div>`)}
</main>${meny('utveckling')}`

export const vyer = { idag, vecka, receptlista, recept, insikter }
