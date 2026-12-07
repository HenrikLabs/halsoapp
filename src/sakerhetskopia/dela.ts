/** Delar en fil via Androids delningsmeny, eller laddar ner den om delning inte går. */

export type Delningsresultat = 'delad' | 'nedladdad' | 'avbruten'

export async function delaEllerLaddaNer(filnamn: string, text: string): Promise<Delningsresultat> {
  const fil = new File([text], filnamn, { type: 'application/json' })
  if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [fil] })) {
    try {
      await navigator.share({ files: [fil], title: filnamn })
      return 'delad'
    } catch (e) {
      if ((e as Error).name === 'AbortError') return 'avbruten'
      // Annat fel: fall tillbaka på nedladdning.
    }
  }
  laddaNer(fil)
  return 'nedladdad'
}

function laddaNer(fil: File): void {
  const url = URL.createObjectURL(fil)
  const lank = document.createElement('a')
  lank.href = url
  lank.download = fil.name
  document.body.append(lank)
  lank.click()
  lank.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}
