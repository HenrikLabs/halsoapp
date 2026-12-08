/**
 * Instruktionen till AI-coachen. Texten finns på ett enda ställe, docs/AI-INSTRUKTION.md,
 * och hämtas ur filens ````text-block när appen byggs.
 */

/** Plockar ut innehållet i det första ````text-blocket. null om det saknas. */
export function extraheraInstruktion(markdown: string): string | null {
  const start = markdown.match(/^````text[ \t]*\r?\n/m)
  if (!start || start.index === undefined) return null
  const fran = start.index + start[0].length
  const slut = markdown.slice(fran).search(/^````[ \t]*$/m)
  if (slut < 0) return null
  return markdown.slice(fran, fran + slut).replace(/\s+$/, '')
}
