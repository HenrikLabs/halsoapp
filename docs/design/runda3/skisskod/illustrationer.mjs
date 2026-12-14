// Platshållarbilder för riktning C (Matglädje): rätter ovanifrån, ritade som SVG i samma stil.
// De står i stället för användarens egna foton. Inga bilder hämtas från nätet.
// Allt är deterministiskt (samma frö ger samma bild).

function slump(fro) {
  let s = fro
  return () => ((s = (s * 16807) % 2147483647) / 2147483647)
}
const F = (v) => v.toFixed(1)

/* ---------- Bordsytor ---------- */
const BORD = {
  linne: ['#eadcc6', '#dfcfb6'],
  salvia: ['#cfd8c3', '#c2ccb5'],
  skiffer: ['#c9d1d6', '#bcc5cb'],
  rosa: ['#efd6c8', '#e5c8b8'],
  tra: ['#dbbd93', '#cfae82'],
  sand: ['#ece2cf', '#e1d4bd'],
}
function bord(typ, b, h, r) {
  const [bas, linje] = BORD[typ]
  let s = `<rect width="${b}" height="${h}" fill="${bas}"/>`
  if (typ === 'tra') {
    for (let y = 6; y < h; y += 18 + r() * 10) s += `<path d="M0 ${F(y)} C ${F(b * 0.3)} ${F(y + 6 * (r() - 0.5))}, ${F(b * 0.7)} ${F(y + 8 * (r() - 0.5))}, ${b} ${F(y + 4 * (r() - 0.5))}" stroke="${linje}" stroke-width="2" fill="none" opacity=".8"/>`
  } else {
    for (let x = -h; x < b; x += 9) s += `<line x1="${x}" y1="0" x2="${x + h}" y2="${h}" stroke="${linje}" stroke-width="1" opacity=".45"/>`
  }
  return s
}

/* ---------- Rekvisita ---------- */
const skugga = (cx, cy, rx, ry) => `<ellipse cx="${F(cx + rx * 0.05)}" cy="${F(cy + ry * 0.09)}" rx="${F(rx)}" ry="${F(ry)}" fill="rgb(70 45 20 / 0.16)"/>`
function servett(x, y, w, h, farg = '#f6f1e7', rand = '#b9573a', vrid = -8) {
  let s = `<g transform="rotate(${vrid} ${x + w / 2} ${y + h / 2})"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="${farg}"/>`
  for (let i = 0; i < 3; i++) s += `<rect x="${x}" y="${y + 10 + i * 7}" width="${w}" height="3" fill="${rand}" opacity=".75"/>`
  return s + '</g>'
}
function gaffel(x, y, l, vrid = 0, farg = '#b8b2a6') {
  return `<g transform="rotate(${vrid} ${x} ${y})" fill="${farg}"><rect x="${x - 3}" y="${y}" width="6" height="${l * 0.62}" rx="3"/><rect x="${x - 8}" y="${y - l * 0.08}" width="16" height="${l * 0.12}" rx="5"/>${[-7, -2.3, 2.3, 7].map((d) => `<rect x="${x + d - 1.4}" y="${y - l * 0.36}" width="2.8" height="${l * 0.32}" rx="1.4"/>`).join('')}</g>`
}
function blad(x, y, l, vrid, farg = '#5f8a3a') {
  return `<ellipse cx="${F(x)}" cy="${F(y)}" rx="${F(l)}" ry="${F(l * 0.48)}" fill="${farg}" transform="rotate(${F(vrid)} ${F(x)} ${F(y)})"/><line x1="${F(x - l * 0.8)}" y1="${F(y)}" x2="${F(x + l * 0.8)}" y2="${F(y)}" stroke="rgb(255 255 255 / .35)" stroke-width="1" transform="rotate(${F(vrid)} ${F(x)} ${F(y)})"/>`
}
function strossel(r, cx, cy, rad, antal, fn) {
  let s = ''
  for (let i = 0; i < antal; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * rad
    s += fn(cx + Math.cos(a) * d, cy + Math.sin(a) * d, r)
  }
  return s
}

/* ---------- Kärl ---------- */
const tallrik = (cx, cy, R) => `${skugga(cx, cy, R, R)}<circle cx="${cx}" cy="${cy}" r="${R}" fill="#fbf8f2"/><circle cx="${cx}" cy="${cy}" r="${R * 0.74}" fill="#f3eee5"/><circle cx="${cx}" cy="${cy}" r="${R * 0.74}" fill="none" stroke="#e7e0d4" stroke-width="2"/>`
const skal = (cx, cy, R, farg) => `${skugga(cx, cy, R, R)}<circle cx="${cx}" cy="${cy}" r="${R}" fill="${farg}"/><circle cx="${cx}" cy="${cy}" r="${R * 0.86}" fill="rgb(0 0 0 / .12)"/>`
function form(cx, cy, w, h, farg = '#b65d3b') {
  const x = cx - w / 2, y = cy - h / 2
  return `${skugga(cx, cy, w / 2, h / 2)}<rect x="${x - 16}" y="${cy - 14}" width="${w + 32}" height="28" rx="10" fill="${farg}"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="22" fill="${farg}"/><rect x="${x + 9}" y="${y + 9}" width="${w - 18}" height="${h - 18}" rx="15" fill="rgb(0 0 0 / .18)"/>`
}

/* ---------- Mat ---------- */
function gratangYta(r, x, y, w, h, { bas = '#e8bd68', flack = '#c4843a', ljus = '#f4d78f' } = {}) {
  let s = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14" fill="${bas}"/>`
  for (let i = 0; i < 26; i++) s += `<ellipse cx="${F(x + 10 + r() * (w - 20))}" cy="${F(y + 10 + r() * (h - 20))}" rx="${F(4 + r() * 11)}" ry="${F(3 + r() * 7)}" fill="${flack}" opacity="${F(0.35 + r() * 0.5)}" transform="rotate(${F(r() * 180)} ${F(x + w / 2)} ${F(y + h / 2)})"/>`
  for (let i = 0; i < 14; i++) s += `<ellipse cx="${F(x + 10 + r() * (w - 20))}" cy="${F(y + 10 + r() * (h - 20))}" rx="${F(3 + r() * 7)}" ry="${F(2 + r() * 4)}" fill="${ljus}" opacity=".8"/>`
  return s
}
function broccoli(x, y, k = 1) {
  return `<g>${[[-6, -4, 8], [5, -6, 7.5], [0, 4, 8.5], [8, 5, 6.5], [-8, 6, 6]].map(([dx, dy, rr]) => `<circle cx="${F(x + dx * k)}" cy="${F(y + dy * k)}" r="${F(rr * k)}" fill="#557f31"/><circle cx="${F(x + dx * k - 2 * k)}" cy="${F(y + dy * k - 2 * k)}" r="${F(rr * 0.5 * k)}" fill="#76a246"/>`).join('')}</g>`
}
const bar = (x, y, rr, farg) => `<circle cx="${F(x)}" cy="${F(y)}" r="${F(rr)}" fill="${farg}"/><circle cx="${F(x - rr * 0.35)}" cy="${F(y - rr * 0.35)}" r="${F(rr * 0.3)}" fill="rgb(255 255 255 / .45)"/>`
function hallon(x, y, rr) {
  let s = ''
  for (const [dx, dy] of [[0, 0], [-0.5, -0.4], [0.5, -0.4], [-0.5, 0.4], [0.5, 0.4], [0, -0.75], [0, 0.75]]) s += `<circle cx="${F(x + dx * rr)}" cy="${F(y + dy * rr)}" r="${F(rr * 0.42)}" fill="#c43a4e"/>`
  return s + `<circle cx="${F(x - rr * 0.2)}" cy="${F(y - rr * 0.3)}" r="${F(rr * 0.15)}" fill="rgb(255 255 255 / .4)"/>`
}

const RATTER = {
  gratang: { bord: 'linne', rita: (r, cx, cy, R) => {
    const w = R * 2.1, h = R * 1.5
    let s = form(cx, cy, w, h, '#b65d3b') + gratangYta(r, cx - w / 2 + 14, cy - h / 2 + 14, w - 28, h - 28)
    for (const [dx, dy] of [[-0.55, -0.2], [0.1, 0.3], [0.5, -0.3], [-0.15, -0.45], [0.7, 0.35], [-0.6, 0.4]]) s += broccoli(cx + dx * w * 0.5, cy + dy * h * 0.5, R / 95)
    return s
  } },
  lasagne: { bord: 'tra', rita: (r, cx, cy, R) => {
    const w = R * 2, h = R * 1.55
    let s = form(cx, cy, w, h, '#efe6d6') + `<rect x="${cx - w / 2 + 6}" y="${cy - h / 2 + 6}" width="${w - 12}" height="${h - 12}" rx="17" fill="none" stroke="#3f6286" stroke-width="5"/>`
    s += gratangYta(r, cx - w / 2 + 14, cy - h / 2 + 14, w - 28, h - 28, { bas: '#e6b35e', flack: '#b0582f', ljus: '#f2d38a' })
    s += strossel(r, cx, cy, R * 0.6, 9, (x, y, rr) => `<ellipse cx="${F(x)}" cy="${F(y)}" rx="${F(6 + rr() * 6)}" ry="${F(4 + rr() * 3)}" fill="#b8402b" opacity=".85"/>`)
    s += blad(cx + R * 0.3, cy - R * 0.2, 9, 30) + blad(cx + R * 0.42, cy - R * 0.12, 8, -40) + blad(cx - R * 0.4, cy + R * 0.25, 9, 70)
    return s
  } },
  kebab: { bord: 'skiffer', rita: (r, cx, cy, R) => {
    const w = R * 2.1, h = R * 1.5
    let s = form(cx, cy, w, h, '#a8553a') + gratangYta(r, cx - w / 2 + 14, cy - h / 2 + 14, w - 28, h - 28, { bas: '#e3b468', flack: '#b36c34', ljus: '#f0cf87' })
    for (let i = 0; i < 16; i++) s += `<rect x="${F(cx - w * 0.38 + r() * w * 0.72)}" y="${F(cy - h * 0.32 + r() * h * 0.6)}" width="${F(14 + r() * 10)}" height="7" rx="3.5" fill="#7f4329" transform="rotate(${F(r() * 180)} ${F(cx)} ${F(cy)})"/>`
    s += `<path d="M${cx - w * 0.36} ${cy - h * 0.1} q 18 -16 36 0 t 36 0 t 36 0 t 36 0 t 36 0" stroke="#fbf6ea" stroke-width="5" fill="none" stroke-linecap="round"/>`
    s += strossel(r, cx, cy, R * 0.6, 7, (x, y) => `<circle cx="${F(x)}" cy="${F(y)}" r="5" fill="none" stroke="#6c9a3a" stroke-width="3"/>`)
    return s
  } },
  chili: { bord: 'rosa', rita: (r, cx, cy, R) => {
    let s = skal(cx, cy, R, '#2f4a63') + `<circle cx="${cx}" cy="${cy}" r="${R * 0.82}" fill="#94301f"/>`
    s += strossel(r, cx, cy, R * 0.72, 40, (x, y, rr) => `<ellipse cx="${F(x)}" cy="${F(y)}" rx="6" ry="4" fill="#5a1d14" transform="rotate(${F(rr() * 180)} ${F(x)} ${F(y)})"/>`)
    s += strossel(r, cx, cy, R * 0.72, 30, (x, y) => `<circle cx="${F(x)}" cy="${F(y)}" r="3" fill="#b9472e"/>`)
    s += strossel(r, cx, cy, R * 0.6, 12, (x, y) => `<rect x="${F(x)}" y="${F(y)}" width="5" height="5" rx="1.5" fill="#f0bf4c"/>`)
    s += `<path d="M${cx - 18} ${cy - 6} q 6 -18 24 -12 q 16 2 12 16 q -4 14 -20 10 q -18 0 -16 -14z" fill="#fffaf1"/>`
    s += blad(cx + 16, cy + 14, 8, 20, '#4f8a3a') + blad(cx + 26, cy + 4, 7, -30, '#4f8a3a') + blad(cx - 30, cy + 22, 7, 60, '#4f8a3a')
    return s
  } },
  kycklinggryta: { bord: 'salvia', rita: (r, cx, cy, R) => {
    let s = tallrik(cx, cy, R)
    s += `<path d="M${cx - R * 0.66} ${cy} a ${R * 0.66} ${R * 0.66} 0 0 1 ${R * 0.7} ${-R * 0.64} q -10 ${R * 0.64} 0 ${R * 1.28} a ${R * 0.66} ${R * 0.66} 0 0 1 ${-R * 0.7} ${-R * 0.64}z" fill="#fbf7ec"/>`
    s += strossel(r, cx - R * 0.33, cy, R * 0.42, 60, (x, y, rr) => `<ellipse cx="${F(x)}" cy="${F(y)}" rx="3.4" ry="1.4" fill="#e9dfc8" transform="rotate(${F(rr() * 180)} ${F(x)} ${F(y)})"/>`)
    s += `<path d="M${cx + 2} ${cy - R * 0.66} a ${R * 0.68} ${R * 0.68} 0 0 1 0 ${R * 1.32} q -14 ${-R * 0.66} 0 ${-R * 1.32}z" fill="#e6c48a"/>`
    s += strossel(r, cx + R * 0.32, cy, R * 0.34, 9, (x, y, rr) => `<rect x="${F(x - 9)}" y="${F(y - 7)}" width="18" height="14" rx="6" fill="#d9a466" transform="rotate(${F(rr() * 90)} ${F(x)} ${F(y)})"/>`)
    s += strossel(r, cx + R * 0.3, cy, R * 0.36, 14, (x, y) => `<circle cx="${F(x)}" cy="${F(y)}" r="2.6" fill="#4e8a3c"/>`)
    return s
  } },
  pasta: { bord: 'sand', rita: (r, cx, cy, R) => {
    let s = tallrik(cx, cy, R)
    for (let i = 0; i < 70; i++) {
      const a = r() * Math.PI * 2, d = Math.sqrt(r()) * R * 0.56, x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d
      s += `<path d="M${F(x - 22)} ${F(y)} q 11 ${F(-12 - r() * 6)} 22 0 t 22 0" stroke="#d9b252" stroke-width="5" fill="none" stroke-linecap="round" transform="rotate(${F(r() * 180)} ${F(x)} ${F(y)})"/><path d="M${F(x - 22)} ${F(y)} q 11 -14 22 0 t 22 0" stroke="#f1d27c" stroke-width="3" fill="none" stroke-linecap="round" transform="rotate(${F(r() * 180)} ${F(x)} ${F(y)})"/>`
    }
    s += `<g transform="translate(${cx} ${cy}) scale(${R / 80}) translate(${-cx} ${-cy})"><path d="M${cx - 30} ${cy - 8} q 10 -26 38 -18 q 26 10 16 32 q -10 22 -34 14 q -26 -6 -20 -28z" fill="#b2402a"/></g>`
    s += strossel(r, cx, cy - 2, R * 0.2, 22, (x, y) => `<circle cx="${F(x)}" cy="${F(y)}" r="3.2" fill="#7e2d1d"/>`)
    s += strossel(r, cx, cy, R * 0.45, 18, (x, y) => `<rect x="${F(x)}" y="${F(y)}" width="3" height="3" fill="#fffaf0"/>`)
    s += blad(cx + 14, cy - 18, 10, 25, '#3f7a34') + blad(cx + 26, cy - 10, 9, -35, '#3f7a34')
    return s
  } },
  tacos: { bord: 'tra', rita: (r, cx, cy, R) => {
    let s = tallrik(cx, cy, R)
    const taco = (x, y, vrid) => {
      let t = `<g transform="rotate(${vrid} ${x} ${y})"><path d="M${x - R * 0.52} ${y} a ${R * 0.52} ${R * 0.42} 0 0 0 ${R * 1.04} 0z" fill="#e7b96b"/>`
      t += `<path d="M${x - R * 0.48} ${y} h ${R * 0.96}" stroke="#c88f45" stroke-width="5" stroke-linecap="round"/>`
      for (let i = 0; i < 7; i++) t += `<rect x="${F(x - R * 0.42 + i * R * 0.13)}" y="${y - 7}" width="${F(R * 0.1)}" height="8" rx="3" fill="${['#7fb055', '#d24f36', '#f0cf6a', '#7fb055', '#8b4a2a', '#d24f36', '#fffaf0'][i]}"/>`
      return t + '</g>'
    }
    s += taco(cx - R * 0.05, cy - R * 0.22, -12) + taco(cx + R * 0.05, cy + R * 0.18, 8)
    s += `<path d="M${cx + R * 0.45} ${cy + R * 0.32} l 22 -6 a 14 14 0 0 1 -22 6z" fill="#9cc24f"/>`
    return s
  } },
  pizza: { bord: 'skiffer', rita: (r, cx, cy, R) => {
    let s = `${skugga(cx, cy, R, R)}<circle cx="${cx}" cy="${cy}" r="${R}" fill="#c99a62"/><circle cx="${cx}" cy="${cy}" r="${R * 0.9}" fill="#e9c58a"/><circle cx="${cx}" cy="${cy}" r="${R * 0.78}" fill="#c4472f"/>`
    s += strossel(r, cx, cy, R * 0.66, 26, (x, y, rr) => `<ellipse cx="${F(x)}" cy="${F(y)}" rx="${F(9 + rr() * 8)}" ry="${F(6 + rr() * 5)}" fill="#f5dd9a" opacity=".95"/>`)
    s += strossel(r, cx, cy, R * 0.62, 9, (x, y) => `<circle cx="${F(x)}" cy="${F(y)}" r="8" fill="#9b3224"/><circle cx="${F(x - 2)}" cy="${F(y - 2)}" r="2" fill="#c45a44"/>`)
    s += strossel(r, cx, cy, R * 0.62, 8, (x, y, rr) => `<rect x="${F(x)}" y="${F(y)}" width="14" height="4" rx="2" fill="#5a8f35" transform="rotate(${F(rr() * 180)} ${F(x)} ${F(y)})"/>`)
    s += strossel(r, cx, cy, R * 0.6, 7, (x, y) => `<circle cx="${F(x)}" cy="${F(y)}" r="4" fill="none" stroke="#2d2a26" stroke-width="2.6"/>`)
    for (let i = 0; i < 6; i++) s += `<line x1="${cx}" y1="${cy}" x2="${F(cx + Math.cos((i * Math.PI) / 3) * R * 0.9)}" y2="${F(cy + Math.sin((i * Math.PI) / 3) * R * 0.9)}" stroke="rgb(90 50 20 / .25)" stroke-width="2"/>`
    return s
  } },
  oats: { bord: 'sand', rita: (r, cx, cy, R) => {
    let s = skal(cx, cy, R, '#e9e2d4') + `<circle cx="${cx}" cy="${cy}" r="${R * 0.84}" fill="#efe4cd"/>`
    s += strossel(r, cx, cy, R * 0.74, 50, (x, y, rr) => `<ellipse cx="${F(x)}" cy="${F(y)}" rx="5" ry="3.2" fill="#dac79f" transform="rotate(${F(rr() * 180)} ${F(x)} ${F(y)})"/>`)
    s += `<path d="M${cx - 30} ${cy - 2} q 4 -30 32 -26 q 30 6 24 30 q -6 26 -30 20 q -30 -4 -26 -24z" fill="#fffdf7"/>`
    s += strossel(r, cx + R * 0.1, cy + R * 0.05, R * 0.55, 14, (x, y) => bar(x, y, 6.5, '#3b3f78'))
    s += strossel(r, cx - R * 0.2, cy + R * 0.1, R * 0.45, 5, (x, y) => hallon(x, y, 11))
    s += blad(cx + 10, cy - 20, 9, -20, '#5b9a52') + blad(cx + 22, cy - 26, 8, 30, '#5b9a52')
    return s
  } },
  grot: { bord: 'linne', rita: (r, cx, cy, R) => {
    let s = skal(cx, cy, R, '#3e6187') + `<circle cx="${cx}" cy="${cy}" r="${R * 0.84}" fill="#eadbbb"/>`
    s += strossel(r, cx, cy, R * 0.72, 40, (x, y, rr) => `<ellipse cx="${F(x)}" cy="${F(y)}" rx="5" ry="3" fill="#d8c49a" transform="rotate(${F(rr() * 180)} ${F(x)} ${F(y)})"/>`)
    s += strossel(r, cx, cy, R * 0.4, 16, (x, y) => bar(x, y, 6.5, '#3b3f78'))
    s += strossel(r, cx + R * 0.2, cy - R * 0.1, R * 0.3, 4, (x, y) => hallon(x, y, 10))
    return s
  } },
  flaskfile: { bord: 'tra', rita: (r, cx, cy, R) => {
    let s = tallrik(cx, cy, R)
    for (const [dx, dy] of [[-0.3, -0.25], [0.05, -0.38], [-0.38, 0.12], [-0.05, 0.05]]) {
      const x = cx + dx * R, y = cy + dy * R
      s += `<circle cx="${F(x)}" cy="${F(y)}" r="${R * 0.17}" fill="#8b4f35"/><circle cx="${F(x)}" cy="${F(y)}" r="${R * 0.13}" fill="#e2b29d"/><circle cx="${F(x - 3)}" cy="${F(y - 3)}" r="${R * 0.06}" fill="#ecc6b5"/>`
    }
    s += strossel(r, cx + R * 0.32, cy + R * 0.2, R * 0.3, 14, (x, y, rr) => `<rect x="${F(x - 8)}" y="${F(y - 8)}" width="16" height="16" rx="5" fill="${['#e2873a', '#e8c05a', '#8e3550', '#e2873a'][Math.floor(rr() * 4)]}" transform="rotate(${F(rr() * 90)} ${F(x)} ${F(y)})"/>`)
    s += `<path d="M${cx - R * 0.55} ${cy + R * 0.42} q ${R * 0.4} ${-R * 0.12} ${R * 0.7} ${-R * 0.02}" stroke="#4e6b33" stroke-width="3" fill="none"/>`
    for (let i = 0; i < 9; i++) s += blad(cx - R * 0.5 + i * R * 0.08, cy + R * 0.4 - i * R * 0.005 + (i % 2 ? -5 : 5), 5, i % 2 ? -50 : 50, '#5a7b3a')
    return s
  } },
  helgfrukost: { bord: 'salvia', rita: (r, cx, cy, R) => {
    let s = tallrik(cx, cy, R)
    s += `<path d="M${cx - R * 0.15} ${cy - R * 0.5} q ${R * 0.4} -12 ${R * 0.55} ${R * 0.15} q 10 ${R * 0.4} -${R * 0.15} ${R * 0.45} q -${R * 0.45} 8 -${R * 0.45} -${R * 0.3} q 0 -${R * 0.25} ${R * 0.05} -${R * 0.3}z" fill="#fffef9"/><circle cx="${cx + R * 0.08}" cy="${cy - R * 0.25}" r="${R * 0.13}" fill="#f2b33d"/>`
    s += `<rect x="${cx - R * 0.62}" y="${cy - R * 0.05}" width="${R * 0.52}" height="${R * 0.48}" rx="14" fill="#c98f52"/><rect x="${cx - R * 0.56}" y="${cy + R * 0.01}" width="${R * 0.4}" height="${R * 0.36}" rx="10" fill="#efd3a2"/>`
    for (const [dx, dy] of [[0.25, 0.3], [0.42, 0.12], [0.1, 0.45]]) s += `<circle cx="${cx + dx * R}" cy="${cy + dy * R}" r="${R * 0.12}" fill="#d64a36"/><circle cx="${cx + dx * R}" cy="${cy + dy * R}" r="${R * 0.07}" fill="#ec7b5e"/>`
    return s
  } },
  matsal: { bord: 'skiffer', rita: (r, cx, cy, R) => {
    let s = tallrik(cx, cy, R)
    s += strossel(r, cx - R * 0.2, cy - R * 0.15, R * 0.3, 40, (x, y, rr) => `<ellipse cx="${F(x)}" cy="${F(y)}" rx="3.4" ry="1.4" fill="#e9dfc8" transform="rotate(${F(rr() * 180)} ${F(x)} ${F(y)})"/>`)
    s += strossel(r, cx + R * 0.25, cy - R * 0.1, R * 0.25, 8, (x, y, rr) => `<rect x="${F(x - 9)}" y="${F(y - 7)}" width="18" height="14" rx="6" fill="#b87a4b" transform="rotate(${F(rr() * 90)} ${F(x)} ${F(y)})"/>`)
    s += strossel(r, cx, cy + R * 0.35, R * 0.22, 16, (x, y) => `<circle cx="${F(x)}" cy="${F(y)}" r="5" fill="${r() > 0.5 ? '#7fb055' : '#d65a3e'}"/>`)
    return s
  } },
}

/**
 * En platshållarbild: rätten ovanifrån på en bordsyta, med lite rekvisita.
 * b × h är bildens proportioner. Bilden fyller sin ruta (slice).
 */
export function bild(namn, { b = 400, h = 300, rekvisita = true, klass = '', stil = '' } = {}) {
  const ratt = RATTER[namn] ?? RATTER.matsal
  const r = slump(namn.split('').reduce((a, c) => a + c.charCodeAt(0) * 31, 11))
  const R = Math.min(b, h) * 0.36
  const cx = b / 2 + (b > h * 1.3 ? b * 0.06 : 0), cy = h / 2
  let s = bord(ratt.bord, b, h, r)
  if (rekvisita && b > h * 1.2) s += servett(b * 0.04, h * 0.18, b * 0.2, h * 0.66, '#f6f1e7', '#b9573a', -6) + gaffel(b * 0.14, h * 0.3, h * 0.6, -6)
  s += ratt.rita(r, cx, cy, R)
  if (rekvisita) s += strossel(r, b * 0.85, h * 0.2, Math.min(b, h) * 0.1, 5, (x, y) => `<circle cx="${F(x)}" cy="${F(y)}" r="2.6" fill="#3a2a22"/>`)
  return `<svg class="bild ${klass}" style="${stil}" viewBox="0 0 ${b} ${h}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${s}</svg>`
}

/* ---------- Kategorisymboler och tomma lägen: små illustrationer i två toner, samma linje överallt ---------- */
const L = 'stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"'
const KATEGORI = {
  ugn: `<rect x="10" y="22" width="44" height="22" rx="7" fill="var(--ill-1)" ${L}/><rect x="4" y="27" width="8" height="8" rx="3" fill="none" ${L}/><rect x="52" y="27" width="8" height="8" rx="3" fill="none" ${L}/><path d="M16 29c4-3 8 3 12 0s8 3 12 0 6 2 8 0" fill="none" ${L}/>`,
  gryta: `<path d="M10 28h44v10a14 14 0 0 1-14 14H24a14 14 0 0 1-14-14z" fill="var(--ill-1)" ${L}/><path d="M6 28h52" ${L}/><path d="M24 22c0-4 4-4 4-8M34 22c0-4 4-4 4-8" fill="none" ${L}/>`,
  pasta: `<circle cx="32" cy="36" r="20" fill="var(--ill-2)" ${L}/><path d="M18 34c6-6 10 6 16 0s10 6 12 0M20 42c6-6 10 6 16 0s8 4 10 0" fill="none" ${L}/><path d="M44 10l-8 22" ${L}/>`,
  tortilla: `<path d="M8 40a24 18 0 0 1 48 0z" fill="var(--ill-2)" ${L}/><path d="M14 40c4-6 8-2 12-6s8 2 12-4 8 4 12 2" fill="none" ${L}/><path d="M6 44h52" ${L}/>`,
  frukost: `<path d="M8 30h48a24 22 0 0 1-48 0z" fill="var(--ill-2)" ${L}/><circle cx="24" cy="26" r="4" fill="var(--ill-1)" ${L}/><circle cx="34" cy="24" r="4" fill="var(--ill-1)" ${L}/><circle cx="43" cy="27" r="3.5" fill="var(--ill-1)" ${L}/>`,
  sallad: `<path d="M8 32h48a24 20 0 0 1-48 0z" fill="var(--ill-2)" ${L}/><path d="M18 30c0-10 10-12 14-6 2-8 14-8 14 6" fill="var(--ill-3)" ${L}/>`,
}
const TOMT = {
  recept: `<circle cx="48" cy="50" r="30" fill="var(--ill-2)" ${L}/><circle cx="48" cy="50" r="20" fill="none" ${L} stroke-dasharray="3 5"/><path d="M10 28v16a5 5 0 0 0 10 0V28M15 28v40M86 28c-6 4-8 12-8 20h8v20" fill="none" ${L}/>`,
  plan: `<rect x="14" y="20" width="68" height="58" rx="10" fill="var(--ill-2)" ${L}/><path d="M14 36h68M30 14v12M66 14v12" ${L}/><circle cx="34" cy="52" r="4" fill="none" ${L} stroke-dasharray="2 3"/><circle cx="48" cy="52" r="4" fill="none" ${L} stroke-dasharray="2 3"/><circle cx="62" cy="52" r="4" fill="none" ${L} stroke-dasharray="2 3"/><path d="M34 66h28" ${L}/>`,
  handla: `<path d="M16 40h64l-7 34a6 6 0 0 1-6 5H29a6 6 0 0 1-6-5z" fill="var(--ill-2)" ${L}/><path d="M30 40l10-20M66 40L56 20M12 40h72" fill="none" ${L}/><path d="M38 54v12M48 54v12M58 54v12" ${L}/>`,
}
export const KATEGORINAMN = { ugn: 'Ugnsrätt', gryta: 'Gryta och soppa', pasta: 'Pasta', tortilla: 'Tortilla och bröd', frukost: 'Frukost', sallad: 'Sallad' }
export const kategoriIll = (namn, storlek = 40) => `<svg class="ill" width="${storlek}" height="${storlek}" viewBox="0 0 64 64" aria-hidden="true">${KATEGORI[namn] ?? KATEGORI.ugn}</svg>`
export const tomtIll = (namn, storlek = 96) => `<svg class="ill" width="${storlek}" height="${storlek}" viewBox="0 0 96 96" aria-hidden="true">${TOMT[namn]}</svg>`
export const KATEGORIER = Object.keys(KATEGORI)
export const TOMMA = Object.keys(TOMT)
export const RATTNAMN = Object.keys(RATTER)
