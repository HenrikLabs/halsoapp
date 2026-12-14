// Mat i C:s anda: receptbläddringen, filterarket, ett recept och kokläget.
// Bilder i fokus (4:3 överallt), varmare kort och större rundning. Samma typsnitt, bakgrund och accent som resten av appen.
// Foton är ritade platshållare från runda 3. Recept utan foto visar kategorins illustration.
import {
  ik, i20, pil, nerpil, status, lank, ikonknapp, avsnitt, rad, kpi, meny, tal, stegHtml, portionsval, ingredienser,
  topp4, RECEPT,
} from './grund.mjs'
import { receptbild, katIll, KATEGORIER, KATNAMN, KATBG } from './illustrationer.mjs'

const STIL = `<style>
.sok{flex:1;display:flex;align-items:center;gap:12px;height:56px;border-radius:999px;background:var(--yta);box-shadow:var(--skugga),inset 0 0 0 1px var(--linje);padding:0 18px;color:var(--text-svag);min-width:0}
.sok span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.vagrat{display:flex;gap:12px;overflow:hidden;margin:0 calc(-1 * var(--sidmarginal));padding:0 var(--sidmarginal) 4px}
.vagrat .kortet{flex:none;width:236px}
.knamn{font-weight:600;line-height:1.25;margin-top:10px}
.kat{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px 10px}
.kat .tile{aspect-ratio:1;border-radius:24px;display:grid;place-items:center;filter:var(--bild-filter)}
.kat .kn{font-size:var(--t-etikett);font-weight:600;margin-top:6px;line-height:1.2}
.kat .ka{font-size:var(--t-liten);color:var(--text-svag)}
.kat.cirklar{background:var(--varm-yta);border-radius:var(--r-kort);box-shadow:var(--skugga);padding:16px 10px 14px;gap:12px 4px}
.kat.cirklar>div{text-align:center}
.kat.cirklar .tile{width:72px;height:72px;aspect-ratio:auto;border-radius:50%;margin:0 auto}
.rrad .bildram{width:88px;border-radius:16px;flex:none}
.rrad{min-height:80px!important}
.rrad .illbild svg,.bildram.liten .illbild svg{height:80%}
.hero{margin:0 calc(-1 * var(--sidmarginal));position:relative;aspect-ratio:4 / 3;overflow:hidden}
.innehall{background:var(--bakgrund);border-radius:28px 28px 0 0;margin:-28px calc(-1 * var(--sidmarginal)) 0;padding:22px var(--sidmarginal) 0;position:relative}
.diskret{display:flex;align-items:center;gap:6px;font-size:var(--t-etikett);color:var(--text-svag);flex-wrap:wrap}
.diskret .ikon{width:18px;height:18px}
.stegnr{width:36px;height:36px;border-radius:12px;background:var(--varm-yta-hog);display:grid;place-items:center;font-family:var(--rubrik);font-weight:700;font-size:18px;flex:none}
.grupp{padding:16px 0 8px;border-top:1px solid var(--avdelare)}
.grupp:first-of-type{border-top:0}
.grupp .gt{font-weight:600;display:flex;justify-content:space-between;align-items:baseline;margin-bottom:6px}
</style>`

const hjarta = (stil) => `<span class="pabild hjarta" style="${stil}">${ik('favorite', { storlek: 20, fylld: true })}</span>`
const sokrad = (antal = 0) => `<div class="flex" style="gap:10px;margin-top:8px"><div class="sok">${ik('search')}<span>Sök recept eller ingrediens</span></div><span class="knapp sekundar" style="padding:0 18px 0 14px;height:56px">${ik('tune')}Filter${antal ? ` <span class="tal">${antal}</span>` : ''}</span></div>`
const meta = (x) => `≈ ${x.kcal} kcal · ${x.tid}${x.betyg ? ` · ★ ${x.betyg}` : ''}`
const receptrad = (x, foto) => rad({
  klass: 'rrad',
  vanster: `<span class="bildram">${receptbild(x, { foto, bredd: 176 })}</span>`,
  titel: `<span class="halvfet">${x.namn}</span>`,
  sub: `<span class="tal">${meta(x)}</span>`,
  hoger: x.fav ? `<span style="color:var(--accent)">${ik('favorite', { storlek: 20, fylld: true })}</span>` : '',
})
const antalPer = (k) => RECEPT.filter((x) => x.kat === k).length

function kategorier(variant) {
  if (variant === 'cirklar') return `<div class="kat cirklar">${KATEGORIER.map((k) => `<div><div class="tile" style="background:var(--ill-bg-${KATBG[k]})">${katIll(k, 46)}</div><div class="kn">${KATNAMN[k]}</div><div class="ka tal">${antalPer(k)}</div></div>`).join('')}</div>`
  return `<div class="kat">${KATEGORIER.map((k) => `<div><div class="tile" style="background:var(--ill-bg-${KATBG[k]})">${katIll(k, 64)}</div><div class="kn">${KATNAMN[k]}</div><div class="ka tal">${antalPer(k)} recept</div></div>`).join('')}</div>`
}

export const receptlista = ({ foto = true, variant = 'rutor' } = {}) => {
  const fav = RECEPT.filter((x) => x.fav)
  return `${STIL}<main class="sida">
  ${topp4('Recept', `${RECEPT.length} recept`, `<span class="ikonknappar">${ikonknapp('add')}</span>`)}
  ${sokrad()}
  ${avsnitt(`Favoriter <small>${fav.length}</small>`, `<div class="vagrat">${fav.map((x) => `<div class="kortet"><div class="bildram">${receptbild(x, { foto, bredd: 472 })}${hjarta('right:10px;top:10px')}</div><div class="knamn">${x.namn}</div><div class="etikett svag mt1 tal">${meta(x)}</div></div>`).join('')}</div>`)}
  ${avsnitt('Kategorier', kategorier(variant))}
  ${avsnitt(`Alla recept <small>${RECEPT.length}</small>`, `<div class="lista delad">${RECEPT.map((x) => receptrad(x, foto)).join('')}</div>`, { hoger: lank('Namn A–Ö', 'swap_vert') })}
</main>${meny('recept')}`
}

/** Med aktiva filter: chips med × under sökfältet, bara träffarna. Favoriter och kategorier döljs tills filtren rensas. */
export const filtrerad = () => {
  const traffar = RECEPT.filter((x) => x.kat === 'gryta' || x.kat === 'soppa')
  return `${STIL}<main class="sida" style="min-height:835px">
  ${topp4('Recept', `${RECEPT.length} recept`, `<span class="ikonknappar">${ikonknapp('add')}</span>`)}
  ${sokrad(3)}
  <div class="chips mt2">${['Gryta', 'Soppa', 'Högst 50 min'].map((t) => `<span class="aktivchip">${t}<span class="x" aria-label="Ta bort ${t}">${ik('close', { storlek: 18 })}</span></span>`).join('')}<span class="knapp text liten">Rensa</span></div>
  ${avsnitt(`Träffar <small>${traffar.length} av ${RECEPT.length}</small>`, `<div class="lista delad">${traffar.map((x) => receptrad(x, true)).join('')}</div>`, { hoger: lank('Högst betyg', 'swap_vert') })}
</main>${meny('recept')}`
}

/* ---------- Filterarket ---------- */
const chip = (t, vald = false, fore = '') => `<span class="chip ${vald ? 'vald' : ''}">${vald ? ik('check', { storlek: 18 }) : fore}${t}</span>`
const grupp = (titel, chips, hoger = '') => `<div class="grupp"><div class="gt"><span>${titel}</span>${hoger}</div><div class="chips">${chips}</div></div>`
export const filterark = () => `${STIL}<div style="position:relative">
  <div style="height:48px;overflow:hidden">${receptlista().replace(/<nav[\s\S]*<\/nav>/, '')}</div>
  <div class="sloja" style="position:absolute;height:48px;bottom:auto"></div>
  <div style="background:var(--bakgrund);border-radius:28px 28px 0 0;padding:8px var(--sidmarginal) 0;margin-top:-8px;position:relative">
    <div class="handtag" style="width:32px;height:4px;border-radius:2px;background:var(--kontur);margin:8px auto"></div>
    <div class="ark-titel" style="display:flex;justify-content:space-between;align-items:center;margin-right:-12px"><b>Filter och sortering</b>${ikonknapp('close')}</div>
    ${grupp('Sortera', ['Namn A–Ö', 'Högst betyg', 'Mest protein', 'Mest protein per kcal', 'Kortast tid', 'Minst kcal', 'Senast tillagda'].map((t) => chip(t, t === 'Högst betyg')).join(''))}
    ${grupp('Kategori', KATEGORIER.filter((k) => k !== 'ovrigt').map((k) => chip(KATNAMN[k], k === 'gryta' || k === 'soppa', `<span style="margin-left:-6px;display:grid">${katIll(k, 26)}</span>`)).join(''), '<span class="etikett svag">flera går att välja</span>')}
    ${grupp('Tid', ['Högst 20 min', 'Högst 30 min', 'Högst 50 min', 'Högst 1 tim 30 min'].map((t) => chip(t, t === 'Högst 50 min')).join(''))}
    ${grupp('Protein per portion', ['Minst 25 g', 'Minst 35 g', 'Minst 45 g'].map((t) => chip(t)).join(''))}
    ${grupp('Kcal per portion', ['Högst 400', 'Högst 500', 'Högst 600', 'Högst 700'].map((t) => chip(t)).join(''))}
    ${grupp('Betyg', ['Minst 3 ★', 'Minst 4 ★', '5 ★'].map((t) => chip(t)).join(''))}
    ${grupp('Näringsstatus', ['Uppskattat', 'Beräknat', 'Kontrollerat'].map((t) => chip(t)).join(''))}
    ${grupp('Mer', ['Kolhydrater högst 50 g', 'Med bild', 'Utan bild', 'Visa arkiverade'].map((t) => chip(t)).join(''))}
    <div class="lista" style="margin-top:4px">${rad({ titel: 'Taggar', sub: 'Vardag, Meal prep, Kyckling och 9 till', pil: pil() })}</div>
    <div style="display:flex;gap:8px;align-items:center;padding:12px var(--sidmarginal) 20px;margin:20px calc(-1 * var(--sidmarginal)) 0;box-shadow:0 -1px 0 var(--avdelare)"><span class="knapp text">Rensa</span><span class="knapp primar" style="flex:1;height:56px">Visa 2 recept</span></div>
  </div></div>`

/* ---------- Ett recept ---------- */
export const recept = ({ foto = true } = {}) => {
  const x = RECEPT.find((y) => y.namn === 'Kycklinggratäng med potatis')
  return `${STIL}<main class="sida" style="padding-bottom:0">
  <div class="hero">${receptbild(x, { foto, bredd: 824 })}
    <span class="pabild" style="left:12px;top:12px;width:48px;height:48px">${ik('arrow_back')}</span>
    ${hjarta('right:68px;top:12px;width:48px;height:48px')}
    <span class="pabild" style="right:12px;top:12px;width:48px;height:48px">${ik('more_vert')}</span></div>
  <div class="innehall">
    <h1 style="font-family:var(--rubrik);font-size:var(--t-sidrubrik);font-weight:800;letter-spacing:-0.025em;line-height:1.08;margin:0">Kycklinggratäng med potatis</h1>
    <div class="diskret mt2">Efter Kim Exempel · Påhittade köket<span class="lank" style="margin:-12px -12px -12px -6px;font-weight:600">Originalet${ik('open_in_new', { storlek: 18 })}</span></div>
    <div class="statusrad" style="margin-top:var(--s-3)">${status('star', '5 av 5', '', { fylld: true })}${status('ac_unit', 'Frysvänlig', 'svag')}${status('schedule', '60 min', 'svag')}</div>
    <div class="statusrad">${status('skillet', 'Provlagat 3 gånger', 'svag')}${status('edit_note', 'Anpassat efter originalet', 'svag')}</div>
    <div class="diskret mt2">${ik('sell', { storlek: 18 })}Vardag, Gratäng, Meal prep, Kyckling, Ugn</div>
    <div class="kort mt4">${kpi([['≈ 520', 'kcal'], ['≈ 48 g', 'protein'], ['60 min', '20 aktiv'], ['4', 'portioner']], 'k4 kort')}</div>
    <div class="fotnot flex" style="gap:6px">${ik('calculate', { storlek: 16 })}Per portion · näringen är beräknad från ingredienserna</div>
    <div class="klister"><span class="avsnitt-titel">Ingredienser <small>8</small></span>${portionsval}</div>
    <div class="lista">${ingredienser.map(([m, n]) => `<div class="rad" style="min-height:48px"><b class="tal" style="width:64px">${m}</b><div class="huvud">${n}</div></div>`).join('')}
    <div class="rad" style="min-height:48px"><span class="svag etikett" style="width:64px">Hemma</span><div class="huvud svag">salt 1 tsk · svartpeppar</div></div></div>
    <div class="klister"><span class="avsnitt-titel">Gör så här <small>5 steg</small></span></div>
    ${stegHtml()}
    <div class="lista mt4">${rad({ titel: '<span class="halvfet">Bra att veta</span>', sub: 'Näring, förvaring, anpassning, källa och anteckningar', pil: nerpil() })}</div>
    <div class="fast-botten"><span class="knapp sekundar" style="flex:1">${ik('add')}Planera</span><span class="knapp primar" style="flex:1.4">${ik('skillet', { fylld: true })}Börja laga</span></div>
  </div>
</main>${meny('recept')}`
}

/* ---------- Kokläget ---------- */
export const koklage = () => {
  const x = RECEPT.find((y) => y.namn === 'Kycklinggratäng med potatis')
  return `${STIL}<main class="sida" style="height:915px;display:flex;flex-direction:column;padding-bottom:20px">
  <div class="flex" style="height:56px;margin:0 -12px;gap:4px">${ikonknapp('close')}<b style="flex:1">Steg 2 av 5</b><span class="flex etikett svag" style="padding-right:12px">${ik('restaurant', { storlek: 18 })}4 port.</span></div>
  <div style="display:flex;gap:6px;margin-top:4px">${[1, 1, 0, 0, 0].map((k, i) => `<i style="flex:1;height:6px;border-radius:3px;background:${i < 2 ? 'var(--accent)' : 'var(--yta-hogst)'}"></i>`).join('')}</div>
  <div class="flex mt4" style="gap:12px"><span class="bildram" style="width:56px;border-radius:12px;flex:none">${receptbild(x, { bredd: 160 })}</span><span class="etikett svag">Kycklinggratäng med potatis</span></div>
  <p style="font-size:var(--t-sidrubrik);font-weight:500;line-height:1.25;letter-spacing:-0.01em;margin:20px 0 0">Skiva potatisen tunt och lägg den i en smord form med lök och broccoli.</p>
  <div class="avsnitt-titel" style="font-size:var(--t-brod);font-family:var(--typsnitt);font-weight:600;margin-top:28px">I det här steget <small>3</small></div>
  <div class="lista mt2">${[['800 g', 'potatis'], ['1 st', 'gul lök'], ['250 g', 'broccoli']].map(([m, n]) => `<div class="rad" style="min-height:56px;font-size:1.125rem"><b class="tal" style="width:84px">${m}</b><div class="huvud">${n}</div></div>`).join('')}</div>
  <div style="flex:1"></div>
  <div class="diskret" style="justify-content:center">${ik('light_mode', { storlek: 18 })}Skärmen hålls tänd · tryck till höger för nästa steg</div>
  <div class="flex mt3" style="gap:8px"><span class="knapp sekundar" style="flex:1;height:64px">${ik('chevron_left')}Föregående</span><span class="knapp primar" style="flex:1.3;height:64px">Nästa${ik('chevron_right')}</span></div>
</main>`
}
