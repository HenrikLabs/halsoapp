/**
 * Tal som glider (designrunda 4): när värdet ändras efter en handling glider bara de siffror som ändras in
 * (240 ms). Aldrig när vyn öppnas. Med Ta bort animationer byts värdet direkt. Skärmläsare får hela talet.
 */
import { useState } from 'react'
import { glidtecken, type Glidtecken } from '../lib/glidandetal'

export function GlidandeTal({ text }: { text: string }) {
  const [senast, setSenast] = useState(text)
  const [tecken, setTecken] = useState<Glidtecken[]>(() => glidtecken(null, text))
  const [varv, setVarv] = useState(0)
  if (text !== senast) {
    setSenast(text)
    setTecken(glidtecken(senast, text))
    setVarv(varv + 1)
  }
  return (
    <span className="glidtal">
      <span aria-hidden="true">
        {tecken.map((t, i) =>
          t.andrad ? (
            <span key={`${varv}-${i}`} className="glidtal-siffra">
              {t.tecken}
            </span>
          ) : (
            <span key={`s-${i}`}>{t.tecken}</span>
          ),
        )}
      </span>
      <span className="dold">{text}</span>
    </span>
  )
}
