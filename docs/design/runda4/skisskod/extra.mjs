// Översiktsbilden för grunden: typsnitt, färger, form och kategoriillustrationerna, i ljust och mörkt läge.
import { sida, ik, r, etikett, rundmatare, matare, tal } from './grund.mjs'
import { PALETT } from './palett.mjs'
import { katIll, KATEGORIER, KATNAMN, KATBG, receptbild } from './illustrationer.mjs'
import { RECEPT } from './grund.mjs'

const ruta = (namn, farg) => `<div style="display:flex;align-items:center;gap:10px;font-size:13px"><span style="width:36px;height:36px;border-radius:12px;background:var(--${namn});box-shadow:inset 0 0 0 1px var(--linje)"></span><span><b>${farg}</b><br><span class="svag">${namn}</span></span></div>`

function grund(lage) {
  const p = PALETT[lage]
  const grupp = (titel, namn) => `<div><div class="etikett halvfet" style="margin-bottom:8px">${titel}</div><div style="display:grid;gap:8px">${namn.map((n) => ruta(n, p[n])).join('')}</div></div>`
  return `<main style="padding:28px;width:900px">
  <div style="display:grid;grid-template-columns:1.1fr 1fr;gap:28px">
    <div>
      <div class="etikett svag">Bricolage Grotesque · sidrubriker, avsnittsrubriker, stora tal</div>
      <div class="jattetal" style="margin-top:4px">90,0<small>kg</small></div>
      <div style="font-family:var(--rubrik);font-size:32px;font-weight:800;letter-spacing:-0.025em;margin-top:8px">Torsdag 10 december</div>
      <div class="rtal" style="margin-top:8px">8 280 <span class="avsnitt-titel" style="font-size:20px;margin-left:16px">Att göra</span></div>
      <div class="etikett svag" style="margin-top:20px">Inter · allt annat</div>
      <div style="margin-top:4px">Brödtext 16 · Kycklinggratäng med potatis</div>
      <div class="etikett">Etikett 14 · ≈ 520 kcal · 1 tim</div>
      <div class="liten svag">Liten 13 · Per portion · beräknat</div>
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;align-items:start">
      ${r(`${etikett('local_fire_department', 'Energi')}${rundmatare({ max: 2400, fyll: 420, plan: 1700, mal: [1850, 2050], storlek: 120 })}`)}
      ${r(`${etikett('steps', 'Steg i går')}<div class="rtal">${tal(8280)}</div><div style="margin-top:18px">${matare({ max: 10000, fyll: 8280, mal: 8000 })}</div><span class="knapp sekundar liten mt3">${ik('check', { storlek: 20 })}Klar</span>`)}
    </div>
  </div>
  <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:20px;margin-top:28px">
    ${grupp('Neutral grund', ['bakgrund', 'yta', 'yta-hog', 'text', 'text-svag'])}
    ${grupp('Handling (gran)', ['accent', 'accent-yta', 'pa-accent-yta'])}
    ${grupp('Data', ['data', 'data-svag', 'kontur'])}
    ${grupp('Matläget', ['varm-yta', 'varm-yta-hog', 'ill-1', 'ill-2', 'ill-3'])}
  </div>
  <div class="etikett halvfet" style="margin-top:28px">Kategoriillustrationer (recept utan foto, kategorirutnätet och filtret)</div>
  <div style="display:grid;grid-template-columns:repeat(9,1fr);gap:10px;margin-top:10px">${KATEGORIER.map((k) => `<div><div style="aspect-ratio:1;border-radius:22px;display:grid;place-items:center;background:var(--ill-bg-${KATBG[k]});filter:var(--bild-filter)">${katIll(k, 56)}</div><div class="liten halvfet" style="margin-top:6px">${KATNAMN[k]}</div></div>`).join('')}</div>
  <div class="etikett halvfet" style="margin-top:28px">Samma format (4:3) och beskärning överallt: foto eller illustration</div>
  <div class="mat" style="display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-top:10px">${['Kycklinggratäng med potatis', 'Linssoppa med tomat', 'Chili con carne', 'Pizza med skinka och svamp'].map((n) => { const x = RECEPT.find((y) => y.namn === n); return `<div><div class="bildram">${receptbild(x, { bredd: 400 })}</div><div class="liten halvfet" style="margin-top:6px">${x.bild ? 'Foto (platshållare)' : 'Utan foto'}</div></div>` }).join('')}</div>
  </main>`
}

export function extraVyer() {
  return [
    { namn: 'grund-ljust', html: sida({ innehall: grund('ljust'), kant: false }), lage: 'ljust' },
    { namn: 'grund-morkt', html: sida({ innehall: grund('morkt'), kant: false }), lage: 'morkt' },
  ]
}
