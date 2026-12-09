/** Ett blad som glider upp nerifrån. Stängs med krysset, Esc eller tryck utanför. */
import { useEffect, useId, type ReactNode } from 'react'
import { IkonStang } from './Ikoner'

export function Blad({ rubrik, onStang, children }: { rubrik: string; onStang: () => void; children: ReactNode }) {
  const rubrikId = useId()

  useEffect(() => {
    const tangent = (e: KeyboardEvent) => e.key === 'Escape' && onStang()
    document.addEventListener('keydown', tangent)
    const tidigare = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', tangent)
      document.body.style.overflow = tidigare
    }
  }, [onStang])

  return (
    <div className="blad-bakgrund" onClick={(e) => e.target === e.currentTarget && onStang()}>
      <div className="blad" role="dialog" aria-modal="true" aria-labelledby={rubrikId}>
        <div className="blad-handtag" aria-hidden="true" />
        <div className="blad-huvud">
          <h2 id={rubrikId} className="sektionsrubrik">
            {rubrik}
          </h2>
          <button type="button" className="ikonknapp" onClick={onStang}>
            <IkonStang etikett="Stäng" />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}
