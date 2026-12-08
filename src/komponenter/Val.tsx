/** Knappar för att välja ett av några värden. Ett nytt tryck på valt värde tar bort valet (okänt). */
export function Val<T extends string | number>({
  etikett,
  alternativ,
  varde,
  onAndra,
  beskrivning,
}: {
  etikett: string
  alternativ: readonly { varde: T; text: string }[]
  varde: T | null
  onAndra: (varde: T | null) => void
  beskrivning?: string
}) {
  return (
    <fieldset className="val">
      <legend className="falt-etikett">{etikett}</legend>
      <div className="val-knappar">
        {alternativ.map((a) => (
          <button
            key={a.varde}
            type="button"
            className="val-knapp"
            aria-pressed={varde === a.varde}
            onClick={() => onAndra(varde === a.varde ? null : a.varde)}
          >
            {a.text}
          </button>
        ))}
      </div>
      {beskrivning && <span className="falt-hjalp">{beskrivning}</span>}
    </fieldset>
  )
}

export const SKALA = [1, 2, 3, 4, 5].map((v) => ({ varde: v as 1 | 2 | 3 | 4 | 5, text: String(v) }))
