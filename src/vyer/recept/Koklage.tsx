/** Kokläget: stor text, ett steg i taget, stegets ingredienser ovanför och skärmen tänd. */
import { useCallback, useEffect, useState } from 'react'
import { useFraga } from '../../app/hooks'
import { gaTill, tillbaka } from '../../app/navigering'
import { useHallSkarmenTand } from '../../app/skarmlas'
import type { StadigDatabas } from '../../db/databas'
import type { Recept } from '../../db/typer'
import { IkonStang } from '../../komponenter/Ikoner'
import { formateraDecimal } from '../../lib/tal'
import { formateraMangd, skalaIngredienser } from '../../recept/skalning'
import { ingredienserISteg } from '../../recept/steg'

export function Koklage({ db, id, portioner }: { db: StadigDatabas; id: string; portioner: number | null }) {
  const recept = useFraga(useCallback(() => db.recept.get(id).then((r) => r ?? null), [db, id]))
  if (recept === undefined) return null
  if (recept === null) {
    return (
      <main className="sida">
        <div className="tomt">
          <h2>Receptet finns inte</h2>
          <p>
            <button type="button" className="knapp knapp-text" onClick={() => gaTill('recept')}>
              Till recepten
            </button>
          </p>
        </div>
      </main>
    )
  }
  const giltiga = portioner !== null && portioner >= 1 && portioner <= 50 ? portioner : recept.portioner
  return <Steg recept={recept} portioner={giltiga} />
}

function Steg({ recept: r, portioner }: { recept: Recept; portioner: number }) {
  // Steg 0 visar alla ingredienser, sedan ett steg per instruktion.
  const [steg, setSteg] = useState(0)
  const skarm = useHallSkarmenTand()
  const ingredienser = skalaIngredienser(r.ingredienser, r.portioner, portioner)
  const antal = r.instruktioner.length
  const stang = useCallback(() => tillbaka('recept', r.id), [r.id])

  useEffect(() => {
    const tangent = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') setSteg((s) => Math.min(antal, s + 1))
      if (e.key === 'ArrowLeft') setSteg((s) => Math.max(0, s - 1))
      if (e.key === 'Escape') stang()
    }
    document.addEventListener('keydown', tangent)
    return () => document.removeEventListener('keydown', tangent)
  }, [antal, stang])

  const nasta = () => (steg >= antal ? stang() : setSteg(steg + 1))
  const forra = () => setSteg(Math.max(0, steg - 1))
  const visade = steg === 0 ? ingredienser : ingredienserISteg(r.instruktioner[steg - 1] ?? '', ingredienser)

  return (
    <div className="koklage" role="dialog" aria-modal="true" aria-label={`Kokläge: ${r.namn}`}>
      <div className="koklage-huvud">
        <span className="sektionsrubrik" style={{ margin: 0 }}>
          {steg === 0 ? 'Ingredienser' : `Steg ${steg} av ${antal}`} · {formateraDecimal(portioner, portioner % 1 === 0 ? 0 : 1)} port.
        </span>
        <button type="button" className="ikonknapp" onClick={stang}>
          <IkonStang etikett="Stäng kokläget" />
        </button>
      </div>
      <div className="koklage-forlopp" aria-hidden="true">
        {Array.from({ length: antal + 1 }, (_, i) => (
          <span key={i} data-klar={i <= steg} />
        ))}
      </div>

      <div className="koklage-innehall" onClick={(e) => (e.clientX > window.innerWidth / 2 ? nasta() : forra())}>
        {steg === 0 && <p className="koklage-steg" style={{ marginBottom: 16 }}>{r.namn}</p>}
        {visade.length > 0 && (
          <ul className="koklage-ingredienser">
            {visade.map((i, index) => (
              <li key={index}>
                <strong>{formateraMangd(i.mangd, i.enhet)}</strong> {i.namn}
                {steg === 0 && i.anteckning ? `, ${i.anteckning}` : ''}
              </li>
            ))}
          </ul>
        )}
        {steg > 0 && <p className="koklage-steg">{r.instruktioner[steg - 1]}</p>}
      </div>

      <p className="koklage-skarm">
        {skarm === 'tand' ? 'Skärmen hålls tänd.' : 'Skärmen kan släckas – telefonen tillåter inte att den hålls tänd.'} Tryck till höger för nästa steg.
      </p>
      <div className="koklage-fot">
        <button type="button" className="knapp" disabled={steg === 0} onClick={forra}>
          Föregående
        </button>
        <button type="button" className="knapp knapp-primar" onClick={nasta}>
          {steg === 0 ? 'Börja' : steg >= antal ? 'Klar' : 'Nästa'}
        </button>
      </div>
    </div>
  )
}
