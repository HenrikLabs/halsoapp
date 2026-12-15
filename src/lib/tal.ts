/**
 * Tal i gränssnittet: decimalkomma vid visning, både komma och punkt vid inmatning.
 * Ett saknat värde (null) visas som ”–”, aldrig som 0.
 */

export const SAKNAS = '–'

/** Hårt mellanslag mellan tusental, som i svensk text: 6 500. */
const TUSENTAL = ' '

export type Tolkning = { ok: true; varde: number | null } | { ok: false }

/**
 * Tolkar inmatad text som ett tal.
 * - Tom text ger `{ ok: true, varde: null }` (okänt).
 * - Komma och punkt fungerar som decimaltecken, mellanslag ignoreras (”6 500”).
 * - Allt annat ger `{ ok: false }` – det ska aldrig tyst bli 0 eller okänt.
 */
export function tolkaDecimal(text: string): Tolkning {
  const rensad = text.replace(/[\s\u00a0\u202f]/g, '').replace('\u2212', '-')
  if (rensad === '') return { ok: true, varde: null }
  if (!/^-?\d+([.,]\d+)?$/.test(rensad)) return { ok: false }
  const varde = Number(rensad.replace(',', '.'))
  return Number.isFinite(varde) ? { ok: true, varde } : { ok: false }
}

function grupperaTusental(heltal: string): string {
  return heltal.replace(/\B(?=(\d{3})+(?!\d))/g, TUSENTAL)
}

/** Formaterar ett tal med decimalkomma och tusentalsavgränsning. */
export function formateraDecimal(varde: number | null | undefined, decimaler = 1): string {
  if (varde === null || varde === undefined || !Number.isFinite(varde)) return SAKNAS
  const avrundat = varde.toFixed(decimaler)
  const negativt = avrundat.startsWith('-') && Number(avrundat) !== 0
  const [heltal = '0', decimal] = avrundat.replace('-', '').split('.')
  const text = grupperaTusental(heltal) + (decimal ? `,${decimal}` : '')
  return negativt ? `−${text}` : text
}

export function formateraHeltal(varde: number | null | undefined): string {
  return formateraDecimal(varde, 0)
}

/** Vikt med en decimal. */
export function formateraVikt(kg: number | null | undefined): string {
  return formateraDecimal(kg, 1)
}

/** ”≈ 450” för en uppskattning (S3). Ett saknat värde (”–”) får inget ≈. */
export function ungefar(text: string): string {
  return text === SAKNAS ? text : `≈ ${text}`
}

/** Energi avrundad till tiotal (ingen falsk precision). */
export function formateraKcal(kcal: number | null | undefined): string {
  if (kcal === null || kcal === undefined || !Number.isFinite(kcal)) return SAKNAS
  return formateraDecimal(Math.round(kcal / 10) * 10, 0)
}

/** Förbränningen avrundad till närmaste 50 kcal: en uppskattning, inte ett exakt tal (designrunda 4). */
export function avrundaKcal50(kcal: number): number {
  return Math.round(kcal / 50) * 50
}

export function formateraForbranning(kcal: number | null | undefined): string {
  if (kcal === null || kcal === undefined || !Number.isFinite(kcal)) return SAKNAS
  return formateraDecimal(avrundaKcal50(kcal), 0)
}

/** Protein i hela gram. */
export function formateraProtein(gram: number | null | undefined): string {
  return formateraDecimal(gram, 0)
}

/** Lagringsutrymme i läsbar form: ”820 kB”, ”3,4 MB”. */
export function formateraBytes(bytes: number | null | undefined): string {
  if (bytes === null || bytes === undefined || !Number.isFinite(bytes)) return SAKNAS
  if (bytes < 1000) return `${formateraHeltal(bytes)} byte`
  if (bytes < 1_000_000) return `${formateraHeltal(bytes / 1000)} kB`
  if (bytes < 1_000_000_000) return `${formateraDecimal(bytes / 1_000_000, 1)} MB`
  return `${formateraDecimal(bytes / 1_000_000_000, 1)} GB`
}
