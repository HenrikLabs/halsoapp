// Räknar kontrasten för de nya färgerna i designrunda 3 och skriver en tabell i Markdown.
// Samma formel som src/lib/kontrast.ts (WCAG 2.x). Kör: node docs/design/runda3/skisskod/kontrast.mjs
import { PALETTER, KONTROLLER } from './paletter.mjs'

function luminans(hex) {
  const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex.trim())
  if (!m) throw new Error(`Inte en färg i formen #rrggbb: ${hex}`)
  const [r, g, b] = m.slice(1).map((h) => {
    const c = parseInt(h, 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
export function kontrast(a, b) {
  const [l, m] = [luminans(a), luminans(b)].sort((x, y) => y - x)
  return (l + 0.05) / (m + 0.05)
}
const f = (v) => v.toFixed(1).replace('.', ',')

/** Alla kontroller för en riktning: [{ vad, krav, ljust, morkt, ok }] */
export function kontrollera(id) {
  const p = PALETTER[id]
  return KONTROLLER[id].map(([fg, bg, krav, vad]) => {
    const ljust = kontrast(p.ljust[fg], p.ljust[bg])
    const morkt = kontrast(p.morkt[fg], p.morkt[bg])
    return { fg, bg, vad, krav, ljust, morkt, ok: ljust >= krav && morkt >= krav }
  })
}

if (import.meta.url === `file://${process.argv[1]}`) {
  let fel = 0
  for (const id of Object.keys(KONTROLLER)) {
    console.log(`\n**Riktning ${id.toUpperCase()}**\n`)
    console.log('| Används till | Par | Krav | Ljust | Mörkt |')
    console.log('|---|---|---|---|---|')
    for (const r of kontrollera(id)) {
      if (!r.ok) fel++
      const mark = (v) => (v >= r.krav ? f(v) : `**${f(v)} ✗**`)
      console.log(`| ${r.vad} | \`${r.fg}\` på \`${r.bg}\` | ${f(r.krav)} | ${mark(r.ljust)} | ${mark(r.morkt)} |`)
    }
  }
  console.log(fel ? `\n${fel} par klarar inte kravet.` : '\nAlla par klarar kravet i båda lägena.')
  process.exitCode = fel ? 1 : 0
}
