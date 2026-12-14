/**
 * Tal som glider (designrunda 3 avsnitt 6, runda 4): när ett värde ändras efter en handling rullar bara de
 * tecken som ändras. Ren funktion som jämför två texter tecken för tecken från höger, så att entalen står
 * mot entalen även när talet får fler siffror.
 */

export type Glidtecken = { tecken: string; fore: string | null; andrad: boolean }

const arSiffra = (t: string) => t >= '0' && t <= '9'

export function glidtecken(fore: string | null, nu: string): Glidtecken[] {
  if (fore === null || fore === nu) return [...nu].map((tecken) => ({ tecken, fore: null, andrad: false }))
  const a = [...fore]
  const b = [...nu]
  const ut: Glidtecken[] = []
  for (let i = 0; i < b.length; i++) {
    const tecken = b[b.length - 1 - i]!
    const gammal = a[a.length - 1 - i] ?? null
    // Bara siffror glider. Mellanrum, komma och tecken byts direkt.
    const andrad = arSiffra(tecken) && gammal !== tecken
    ut.unshift({ tecken, fore: andrad && gammal !== null && arSiffra(gammal) ? gammal : null, andrad })
  }
  return ut
}
