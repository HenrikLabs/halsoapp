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

export function skapaTextfil(filnamn: string, text: string): File {
  return new File([text], filnamn, { type: TEXTTYP })
}

/** Försöker öppna delningsmenyn. Laddar aldrig ner något själv. */
export async function delaFil(fil: File, nav: Navigator = navigator): Promise<Delningsresultat> {
  if (typeof nav.share !== 'function' || typeof nav.canShare !== 'function' || !nav.canShare({ files: [fil] })) {
    return 'ejStod'
  }
  try {
    await nav.share({ files: [fil], title: fil.name })
    return 'delad'
  } catch (e) {
    const namn = (e as Error).name
    if (namn === 'AbortError') return 'avbruten'
    if (namn === 'NotAllowedError') return 'nekad'
    return 'ejStod'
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
