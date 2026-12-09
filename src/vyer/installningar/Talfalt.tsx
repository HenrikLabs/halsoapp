/** Ett talfält som sparar när fältet lämnas. Tomt = okänt (null), aldrig 0. */
import { useState } from 'react'
import { formateraDecimal, tolkaDecimal } from '../../lib/tal'

export function Talfalt({
  etikett,
  varde,
  enhet,
  decimaler = 0,
  onSpara,
}: {
  etikett: string
  varde: number | null
  enhet?: string
  decimaler?: number
  onSpara: (varde: number | null) => void
}) {
  const visa = (v: number | null) => (v === null ? '' : formateraDecimal(v, decimaler).replace(/\s/g, ''))
  const [text, setText] = useState(visa(varde))
  const [fel, setFel] = useState(false)
  // Värdet kan ändras utifrån (t.ex. från en annan flik): visa då det nya.
  const [forra, setForra] = useState(varde)
  if (forra !== varde) {
    setForra(varde)
    setText(visa(varde))
  }

  return (
    <label className="falt">
      <span className="falt-etikett">
        {etikett}
        {enhet && ` (${enhet})`}
      </span>
      <input
        className="inmatning siffror"
        inputMode="decimal"
        value={text}
        aria-invalid={fel}
        onChange={(e) => setText(e.target.value)}
        onBlur={() => {
          const t = tolkaDecimal(text)
          setFel(!t.ok || (t.varde !== null && t.varde < 0))
          if (t.ok && (t.varde === null || t.varde >= 0) && t.varde !== varde) onSpara(t.varde)
        }}
      />
      {fel && <span className="felmeddelande">Skriv ett tal, eller lämna tomt.</span>}
    </label>
  )
}
