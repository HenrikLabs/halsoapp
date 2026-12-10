/** Inställningar → Morgonregistrering: vilka frivilliga fält som visas direkt. */
import { useEffect, useState } from 'react'
import type { StadigDatabas } from '../db/databas'
import { MORGONFALT, MORGONFALT_NAMN, lasMorgonfalt, sparaMorgonfalt, type Morgonfalt } from '../db/morgonfalt'

const BESKRIVNING: Record<Morgonfalt, string> = {
  sovn: 'timmar och hur du sov',
  foljsamhet: 'följde du kostplanen i går',
  energi: 'skala 1–5',
  hunger: 'skala 1–5',
  mattnad: 'skala 1–5',
  kommentar: 'fritext',
  taggar: 'sjuk, resa, fest m.m. i går',
}

export function MorgonInstallning({ db }: { db: StadigDatabas }) {
  const [valda, setValda] = useState<Morgonfalt[] | null>(null)

  useEffect(() => {
    void lasMorgonfalt(db).then(setValda)
  }, [db])

  if (!valda) return null

  async function vaxla(falt: Morgonfalt, pa: boolean) {
    const nya = pa ? [...(valda ?? []), falt] : (valda ?? []).filter((f) => f !== falt)
    const sorterade = MORGONFALT.filter((f) => nya.includes(f))
    setValda(sorterade)
    await sparaMorgonfalt(db, sorterade)
  }

  return (
    <>
      <p className="brodtext">Välj vad som visas direkt när du registrerar morgonen. Resten finns ett tryck bort.</p>
      <div style={{ marginTop: 12 }}>
        {MORGONFALT.map((falt) => (
          <label key={falt} className="kryss" style={{ margin: 0 }}>
            <input type="checkbox" checked={valda.includes(falt)} onChange={(e) => void vaxla(falt, e.target.checked)} />
            <span>
              <span style={{ color: 'var(--text)' }}>{MORGONFALT_NAMN[falt]}</span> · {BESKRIVNING[falt]}
            </span>
          </label>
        ))}
      </div>
    </>
  )
}
