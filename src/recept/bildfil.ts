/**
 * Standard för receptets bildfil (docs/BILDER.md): bara a–z, 0–9 och bindestreck, och en ändelse
 * som motsvarar formatet (jpg, png eller webp). En avvikelse ger en varning, aldrig ett stopp.
 * Rena funktioner.
 */
import { sokform } from './sok'

export const BILDFORMAT = ['jpg', 'png', 'webp'] as const
export type Bildformat = (typeof BILDFORMAT)[number]

export const BILDFIL_MONSTER = /^[a-z0-9]+(?:-[a-z0-9]+)*\.(?:jpg|png|webp)$/

/** Filens ändelse som motsvarar en MIME-typ. null om typen inte är jpg, png eller webp. */
export function formatForTyp(mimetyp: string): Bildformat | null {
  const t = mimetyp.toLowerCase()
  if (t === 'image/jpeg' || t === 'image/jpg' || t === 'image/pjpeg') return 'jpg'
  if (t === 'image/png') return 'png'
  if (t === 'image/webp') return 'webp'
  return null
}

/** Filnamnet utan mapp. */
export function utanMapp(filnamn: string): string {
  return filnamn.replace(/^.*[\\/]/, '')
}

/** Ändelsen med gemener (”JPEG” → ”jpeg”), eller null. */
export function andelse(filnamn: string): string | null {
  const m = utanMapp(filnamn).match(/\.([a-z0-9]{2,5})$/i)
  return m ? (m[1] ?? '').toLowerCase() : null
}

/** Filnamnet utan mapp och ändelse. */
export function stam(filnamn: string): string {
  return utanMapp(filnamn).replace(/\.[a-z0-9]{2,5}$/i, '')
}

/**
 * Ett filnamn enligt standarden: ”Kycklinggratäng med potatis” → ”kycklinggratang-med-potatis.jpg”.
 * Å och ä blir a, ö blir o, allt som inte är a–z eller 0–9 blir bindestreck. ”jpeg” blir ”jpg”.
 */
export function foreslaBildfil(namn: string, format: string = 'jpg'): string {
  const del = sokform(namn).replace(/ /g, '-') || 'bild'
  const f = format.toLowerCase() === 'jpeg' ? 'jpg' : format.toLowerCase()
  return `${del}.${(BILDFORMAT as readonly string[]).includes(f) ? f : 'jpg'}`
}

/** Följer filnamnet standarden? */
export function arGiltigBildfil(filnamn: string): boolean {
  return BILDFIL_MONSTER.test(filnamn)
}

/**
 * Varning för ett filnamn som avviker från standarden, med ett förslag. null = filnamnet följer standarden.
 * Förslaget bygger på filnamnets egen stam, så att ”Kycklinggratäng.JPEG” blir ”kycklinggratang.jpg”.
 */
export function bildfilVarning(filnamn: string): string | null {
  if (arGiltigBildfil(filnamn)) return null
  const forslag = foreslaBildfil(stam(filnamn), andelse(filnamn) ?? 'jpg')
  const and = andelse(filnamn)
  const orsak =
    and === null
      ? 'saknar filändelse'
      : and === 'jpeg' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(stam(filnamn))
        ? 'ska sluta på .jpg, inte .jpeg'
        : !['jpg', 'jpeg', 'png', 'webp'].includes(and)
          ? `har ändelsen .${and} (tillåtna: jpg, png, webp)`
          : 'får bara innehålla a–z, 0–9 och bindestreck, med gemener'
  return `Bildfilen ”${filnamn}” ${orsak}. Förslag: ${forslag}.`
}

/**
 * Varningar för en bild som väljs i appen: filnamnet följer inte standarden, eller filändelsen
 * stämmer inte med bildens format. Stoppar aldrig – bilden komprimeras ändå till WebP eller JPEG.
 */
export function bildvarningar(filnamn: string, mimetyp: string): string[] {
  const namn = utanMapp(filnamn)
  const varningar: string[] = []
  const format = formatForTyp(mimetyp)
  const and = andelse(namn)
  const andFormat = and === 'jpeg' ? 'jpg' : and
  if (format !== null && andFormat !== null && andFormat !== format) varningar.push(`Filen är ${format.toUpperCase()} men slutar på .${and}.`)
  const standard = bildfilVarning(namn)
  if (standard) varningar.push(standard)
  return varningar
}
