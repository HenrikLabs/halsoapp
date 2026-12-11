/** Knappen ”Kopiera instruktion till AI-coach”. Texten kommer från docs/AI-INSTRUKTION.md. */
import { useState } from 'react'
import instruktionMd from '../../../docs/AI-INSTRUKTION.md?raw'
import { IkonRecept } from '../../komponenter/Ikoner'
import { extraheraInstruktion } from '../../recept/aiInstruktion'
import { Radlank } from '../../komponenter/Byggstenar'

const INSTRUKTION = extraheraInstruktion(instruktionMd) ?? ''

type Status = 'vila' | 'kopierad' | 'fel'

export function KopieraInstruktion({ variant = 'knapp' }: { variant?: 'knapp' | 'meny' | 'rad' }) {
  const [status, setStatus] = useState<Status>('vila')

  async function kopiera() {
    try {
      await navigator.clipboard.writeText(INSTRUKTION)
      setStatus('kopierad')
    } catch {
      setStatus('fel')
    }
  }

  const text =
    status === 'kopierad'
      ? 'Kopierad. Klistra in den hos din AI-coach.'
      : status === 'fel'
        ? 'Det gick inte att kopiera. Försök igen.'
        : 'Fyll i dina preferenser längst ner innan du skickar den.'

  if (variant === 'rad') {
    return <Radlank ikon="ai" titel="Kopiera instruktion till AI-coach" sub={<span role="status">{text}</span>} pil="ingen" onClick={() => void kopiera()} />
  }
  if (variant === 'meny') {
    return (
      <button type="button" onClick={() => void kopiera()}>
        <IkonRecept />
        <span>
          Kopiera instruktion till AI-coach
          <small role="status">{text}</small>
        </span>
      </button>
    )
  }
  return (
    <>
      <button type="button" className="knapp" onClick={() => void kopiera()}>
        Kopiera instruktion till AI-coach
      </button>
      <p className="falt-hjalp" role="status" style={{ marginTop: -4 }}>
        {text}
      </p>
    </>
  )
}
