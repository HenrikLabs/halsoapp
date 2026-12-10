/** Kontrast enligt WCAG 2.x mellan två färger i formen #rrggbb. Ren funktion. */

function relativLuminans(hex: string): number {
  const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex.trim())
  if (!m) throw new Error(`Inte en färg i formen #rrggbb: ${hex}`)
  const [r, g, b] = m.slice(1).map((h) => {
    const c = parseInt(h, 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }) as [number, number, number]
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** Kontrastförhållandet, från 1 (ingen kontrast) till 21 (svart mot vitt). */
export function kontrast(a: string, b: string): number {
  const [ljus, mork] = [relativLuminans(a), relativLuminans(b)].sort((x, y) => y - x) as [number, number]
  return (ljus + 0.05) / (mork + 0.05)
}
