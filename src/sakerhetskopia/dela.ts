/**
 * Delar en fil via Androids delningsmeny, eller laddar ner den.
 *
 * Chrome på Android delar bara vissa filtyper. `.json` / `application/json` finns inte
 * med, så säkerhetskopian delas som vanlig text (`.txt`, `text/plain`). Innehållet är
 * fortfarande JSON och återställningen läser innehållet, inte filnamnet.
 */

export type Delningsresultat =
  /** Delningsmenyn öppnades och användaren valde ett mål. */
  | 'delad'
  /** Användaren stängde delningsmenyn. */
  | 'avbruten'
  /** Webbläsaren nekade, oftast för att det gick för lång tid efter trycket. Försök igen med ett nytt tryck. */
  | 'nekad'
  /** Den här webbläsaren kan inte dela filer. */
  | 'ejStod'

export const TEXTTYP = 'text/plain'

/** CSV delas som text/csv, som Chrome på Android tillåter. */
export const CSVTYP = 'text/csv'

export function skapaTextfil(filnamn: string, text: string, typ: string = TEXTTYP): File {
  return new File([text], filnamn, { type: typ })
}

function resultatAvFel(e: unknown): Delningsresultat {
  const namn = (e as Error).name
  if (namn === 'AbortError') return 'avbruten'
  if (namn === 'NotAllowedError') return 'nekad'
  return 'ejStod'
}

/** Försöker öppna delningsmenyn med en eller flera filer. Laddar aldrig ner något själv. */
export async function delaFil(fil: File | File[], nav: Navigator = navigator): Promise<Delningsresultat> {
  const filer = Array.isArray(fil) ? fil : [fil]
  if (typeof nav.share !== 'function' || typeof nav.canShare !== 'function' || !nav.canShare({ files: filer })) {
    return 'ejStod'
  }
  try {
    await nav.share({ files: filer, title: filer[0]?.name ?? '' })
    return 'delad'
  } catch (e) {
    return resultatAvFel(e)
  }
}

/** Delar text (t.ex. veckorapporten) via delningsmenyn, så att den kan klistras in i en chatt. */
export async function delaText(text: string, titel: string, nav: Navigator = navigator): Promise<Delningsresultat> {
  if (typeof nav.share !== 'function') return 'ejStod'
  try {
    await nav.share({ text, title: titel })
    return 'delad'
  } catch (e) {
    return resultatAvFel(e)
  }
}

/** Kopierar text till urklipp. Sant om det lyckades. */
export async function kopieraText(text: string, nav: Navigator = navigator): Promise<boolean> {
  try {
    await nav.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}

export function laddaNer(fil: File): void {
  const url = URL.createObjectURL(fil)
  const lank = document.createElement('a')
  lank.href = url
  lank.download = fil.name
  document.body.append(lank)
  lank.click()
  lank.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}
