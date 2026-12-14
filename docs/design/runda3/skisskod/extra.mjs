// Extra bilder i designrunda 3: det som är gemensamt för alla tre riktningarna (ikonvikt, tal som glider,
// tryckläge, avbockning med vibration), färger och typsnitt per riktning, och illustrationerna i riktning C.
import { ik, sida, tal } from './gemensam.mjs'
import { paletteCss, GRUND, PALETTER } from './paletter.mjs'
import { kontrollera } from './kontrast.mjs'
import { kategoriIll, tomtIll, KATEGORIER, KATEGORINAMN } from './illustrationer.mjs'

const ARK = `
body{width:auto;padding:28px 32px 36px}
h2{font-size:22px;margin:0 0 4px;font-weight:700;letter-spacing:-0.01em}
h3{font-size:16px;margin:28px 0 4px;font-weight:600}
.ingress{color:var(--text-svag);font-size:14px;margin:0 0 12px;max-width:760px}
.rad3{display:flex;gap:16px;align-items:flex-start;flex-wrap:wrap}
.ram{background:var(--yta);border-radius:20px;padding:16px}
.bildtext{font-size:13px;color:var(--text-svag);margin-top:8px;text-align:center}
code{font-size:12.5px;background:var(--yta-hog);padding:2px 6px;border-radius:6px}
pre{font-size:12.5px;background:var(--yta);padding:12px 14px;border-radius:12px;margin:8px 0 0;line-height:1.5}
`

/* ---------- Gemensamt ---------- */
function rulle(fran, till, andel) {
  // Varje siffra som ändras rullar uppåt till det nya värdet. andel 0–1.
  const a = fran.split(''), b = till.split('')
  return `<span style="display:inline-flex;font:600 52px/1 var(--typsnitt);letter-spacing:-0.03em;font-variant-numeric:tabular-nums">${b.map((t, i) => {
    const kol = 'display:inline-block;height:1.1em;line-height:1.1em;overflow:hidden;vertical-align:top'
    if (a[i] === t) return `<span style="${kol}">${t}</span>`
    const y = -andel * 1.1
    return `<span style="${kol}"><span style="display:flex;flex-direction:column;transform:translateY(${y}em)"><span style="height:1.1em;opacity:${1 - andel}">${a[i]}</span><span style="height:1.1em">${t}</span></span></span>`
  }).join('')}</span>`
}
function gemensamt() {
  const ikoner = ['today', 'calendar_view_week', 'shopping_basket', 'menu_book', 'monitoring', 'restaurant', 'directions_walk', 'monitor_weight']
  const frame = (t, ms, andel) => `<div class="ram" style="width:190px;text-align:center"><div class="liten svag">${ms} ms</div><div style="margin-top:6px">${rulle('89,8', t, andel)}<span style="font-size:18px;color:var(--text-svag);margin-left:4px">kg</span></div></div>`
  const knapp = (tryckt) => `<span class="knapp primar" style="${tryckt ? 'transform:scale(.97);box-shadow:inset 0 0 0 999px rgb(0 0 0 / .12)' : ''}">${ik('skillet', { storlek: 20 })}Börja laga</span>`
  const radT = (tryckt) => `<div style="display:flex;align-items:center;gap:12px;width:340px;white-space:nowrap;min-height:56px;padding:8px 16px;border-radius:16px;background:${tryckt ? 'color-mix(in srgb, var(--yta) 92%, var(--text))' : 'var(--yta)'}"><span class="ikonruta">${ik('ac_unit')}</span><span style="flex:1">Ta fram lasagne ur frysen</span>${ik('chevron_right')}</div>`
  const bock = (steg) => {
    const fylld = steg > 0
    return `<div style="display:flex;align-items:center;gap:12px;width:250px;min-height:56px;padding:8px 16px;border-radius:16px;background:var(--yta);opacity:${steg === 2 ? 0.6 : 1}"><span style="width:24px;height:24px;border-radius:50%;display:grid;place-items:center;${fylld ? 'background:var(--accent);color:var(--accent-text)' : 'box-shadow:inset 0 0 0 2px var(--kontur)'}">${fylld ? ik('check', { storlek: 18 }) : ''}</span><span style="flex:1;${steg === 2 ? 'text-decoration:line-through' : ''}">kvarg naturell</span><b>1 kg</b></div>`
  }
  const innehall = `
  <h2>Gemensamt för alla tre riktningarna</h2>
  <p class="ingress">Sparsam rörelse som bär information. Allt fungerar offline och följer telefonens inställning för att ta bort animationer (då byts nytt värde direkt, utan rullning eller glidning).</p>
  <h3>1. Konsekvent ikonvikt</h3>
  <p class="ingress">En uppsättning (Material Symbols Rounded, vikt 400, optisk storlek 24), alltid 24 px i rader och 20 px i knappar. Kontur när något är inaktivt, fylld när det är aktivt eller valt (vald flik, favorit, betyg, ikon i en ruta som visar ett område). Aldrig två vikter bredvid varandra.</p>
  <div class="ram" style="display:inline-flex;gap:26px;align-items:center">${ikoner.map((n) => `<div style="text-align:center">${`<div style="display:flex;gap:10px">${ik(n)}<span style="color:var(--accent)">${ik(n, { fylld: true })}</span></div>`}</div>`).join('')}</div>
  <div class="liten svag mt2">Vänster: inaktiv (kontur). Höger: aktiv (fylld).</div>
  <h3>2. Tal som glider till nytt värde</h3>
  <p class="ingress">När ett värde ändras efter en handling (morgonen sparas, något läggs till) rullar bara de siffror som ändras uppåt till det nya värdet, 240 ms. Mätare växer till sin nya längd på samma tid. Aldrig när vyn öppnas, aldrig räkning från 0.</p>
  <div class="rad3">${frame('90,0', 0, 0)}${frame('90,0', 80, 0.33)}${frame('90,0', 160, 0.7)}${frame('90,0', 240, 1)}</div>
  <h3>3. Tydliga trycklägen</h3>
  <p class="ingress">Allt som går att trycka på får direkt en mörkare ton (8–12 %). Knappar krymper till 97 % och fjädrar tillbaka (150 ms). Rader får en tonad yta över hela bredden. Träffytan är alltid minst 48 dp.</p>
  <div class="rad3" style="align-items:center"><div>${knapp(false)}<div class="bildtext">vila</div></div><div>${knapp(true)}<div class="bildtext">tryckt</div></div><div>${radT(false)}<div class="bildtext">rad, vila</div></div><div>${radT(true)}<div class="bildtext">rad, tryckt</div></div></div>
  <h3>4. Kort vibration vid avbockning och sparande</h3>
  <p class="ingress">En enda kort puls (10 ms) när något bockas av (Handla, Att göra, Klar på ett pass) och när något sparas (morgonen, ett blad). Inget annat vibrerar. Fungerar i Chrome på Android. Där det inte stöds händer inget. Ingen nätverksåtkomst behövs.</p>
  <div class="rad3" style="align-items:center"><div>${bock(0)}<div class="bildtext">före</div></div><div>${bock(1)}<div class="bildtext">bocken ritas · ${ik('mobile_vibrate', { storlek: 16 }).replace('<svg ', '<svg style="display:inline;vertical-align:-3px" ')} 10 ms</div></div><div>${bock(2)}<div class="bildtext">efter 1 s: glider ner till I korgen</div></div></div>
  <pre>// src/lib/vibration.ts (förslag)
export function kvittera(): void {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  navigator.vibrate?.(10)
}</pre>`
  return sida({ palett: paletteCss(GRUND), stil: ARK, innehall, kant: false })
}

/* ---------- Färger och typsnitt per riktning ---------- */
const PROVER = {
  a: [['Mat', 'mat', 'mat-yta'], ['Aktivitet', 'akt', 'akt-yta'], ['Kropp och vikt', 'kropp', 'kropp-yta'], ['Plan och handlingar', 'plan', 'plan-yta'], ['Huvudkort', 'kropp-fylld', 'pa-kropp-fylld'], ['Bakgrund', 'bakgrund', 'yta'], ['Text', 'text', 'text-svag']],
  b: [['Bakgrund', 'bakgrund', 'yta'], ['Mörk ruta', 'ruta-fylld', 'pa-ruta-fylld'], ['Handling', 'accent', 'accent-yta'], ['Data', 'data', 'data-svag'], ['Text', 'text', 'text-svag']],
  c: [['Bakgrund', 'bakgrund', 'yta'], ['Tonad yta', 'yta-hog', 'yta-hogst'], ['Handling', 'accent', 'accent-yta'], ['Data', 'data', 'data-svag'], ['Text', 'text', 'text-svag'], ['Illustration', 'ill-1', 'ill-2']],
}
const TYPPROV = {
  a: { rubrik: 'Inter', stil: "font-family:var(--typsnitt);font-weight:700", tal: "font-family:var(--typsnitt);font-weight:600", text: 'Inter (som i dag). Identiteten bärs av färgen.' },
  b: { rubrik: 'Bricolage Grotesque', stil: "font-family:'Bricolage Grotesque';font-weight:800;letter-spacing:-0.025em", tal: "font-family:'Bricolage Grotesque';font-weight:700;letter-spacing:-0.04em", text: 'Bricolage Grotesque för rubriker och stora tal (SIL OFL 1.1, cirka 75 kB som WOFF2), Inter för all annan text.' },
  c: { rubrik: 'Fraunces', stil: "font-family:'Fraunces';font-variation-settings:'SOFT' 100;font-weight:600", tal: "font-family:var(--typsnitt);font-weight:600", text: 'Fraunces (mjuk variant) för rubriker och receptnamn (SIL OFL 1.1, cirka 60 kB som WOFF2), Inter för tal och all annan text.' },
}
function palett(id) {
  const p = PALETTER[id]
  const prov = (lage) => `<div style="display:grid;grid-template-columns:repeat(${PROVER[id].length},1fr);gap:10px">${PROVER[id].map(([n, a, b]) => `<div><div style="height:64px;border-radius:14px;display:flex;overflow:hidden;box-shadow:inset 0 0 0 1px rgb(0 0 0 / .08)"><span style="flex:1.4;background:${p[lage][a]}"></span><span style="flex:1;background:${p[lage][b]}"></span></div><div class="liten" style="margin-top:6px;font-weight:600">${n}</div><div class="liten svag tal">${p[lage][a]} · ${p[lage][b]}</div></div>`).join('')}</div>`
  const k = kontrollera(id)
  const t = TYPPROV[id]
  const innehall = `<h2>Färger och typsnitt</h2>
  <p class="ingress">Vänster del av varje prov är huvudfärgen, höger del den ljusare eller tonade varianten. Alla ${k.length} kontrollerade par klarar avsnitt 8 (text 4,5:1, grafik 3:1) i båda lägena. Svagast: ${(() => { const m = k.reduce((x, y) => (Math.min(y.ljust, y.morkt) / y.krav < Math.min(x.ljust, x.morkt) / x.krav ? y : x)); return `${m.vad.toLowerCase()} ${Math.min(m.ljust, m.morkt).toFixed(1).replace('.', ',')}:1 (krav ${String(m.krav).replace('.', ',')})` })()}.</p>
  <h3>Ljust läge</h3>${prov('ljust')}
  <h3>Mörkt läge</h3><div style="background:${p.morkt.bakgrund};padding:14px;border-radius:16px;color:${p.morkt.text}">${prov('morkt').replaceAll('class="liten svag tal"', `class="liten tal" style="color:${p.morkt['text-svag']}"`)}</div>
  <h3>Typsnitt</h3><p class="ingress">${t.text}</p>
  <div class="ram" style="display:flex;gap:40px;align-items:flex-end"><div><div style="${t.stil};font-size:32px;line-height:1.1">Torsdag 10 december</div><div style="${t.stil};font-size:20px;margin-top:10px">Kycklinggratäng med potatis</div><div style="margin-top:10px;font-size:16px">Brödtext i Inter, 16 px. Åäö och ≈ 1 730 kcal.</div></div><div style="${t.tal};font-size:84px;line-height:.9;font-variant-numeric:tabular-nums">90,0</div></div>`
  return sida({ palett: paletteCss(p), stil: ARK, innehall, kant: false })
}

/* ---------- Illustrationer i C ---------- */
function illustrationer(lage) {
  const innehall = `<h2>C: Kategorisymboler och tomma lägen</h2>
  <p class="ingress">Samma linje (2,4 px), samma rundade former och två varma toner. Används i receptlistan för recept utan egen bild, i filter och i tomma vyer. Ritade för Stadig, inget hämtas från nätet.</p>
  <div class="rad3">${KATEGORIER.map((k) => `<div style="text-align:center;width:96px"><div style="width:72px;height:72px;border-radius:50%;background:var(--yta);display:grid;place-items:center;margin:0 auto">${kategoriIll(k, 48)}</div><div class="liten mt2">${KATEGORINAMN[k]}</div></div>`).join('')}</div>
  <h3>Tomma lägen: en bild, en mening, en handling</h3>
  <div class="rad3">${[['recept', 'Inga recept än', 'Klistra in recept från coachen eller skriv ett eget.', 'Lägg till recept'], ['plan', 'Inget planerat i veckan', 'Kopiera förra veckan eller planera en tillagning.', 'Planera'], ['handla', 'Inköpslistan är tom', 'Den fylls när du planerar en tillagning.', 'Lägg till vara']].map(([n, r, t, k]) => `<div class="ram" style="width:260px;text-align:center;padding:24px 18px">${tomtIll(n, 96).replace('<svg ', '<svg style="margin:0 auto" ')}<div style="font-family:Fraunces;font-variation-settings:'SOFT' 100;font-weight:600;font-size:19px;margin-top:10px">${r}</div><div class="etikett svag mt1">${t}</div><span class="knapp sekundar liten mt3">${k}</span></div>`).join('')}</div>`
  return sida({ palett: paletteCss(PALETTER.c), stil: ARK, innehall, kant: false })
}

export const extraVyer = () => [
  { namn: 'gemensamt', html: gemensamt(), bredd: 900 },
  { namn: 'a/palett', html: palett('a'), bredd: 900 },
  { namn: 'b/palett', html: palett('b'), bredd: 900 },
  { namn: 'c/palett', html: palett('c'), bredd: 900 },
  { namn: 'c/illustrationer-ljust', html: illustrationer('ljust'), bredd: 900 },
  { namn: 'c/illustrationer-morkt', html: illustrationer('morkt'), lage: 'morkt', bredd: 900 },
]
