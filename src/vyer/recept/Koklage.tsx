/**
 * Kokläget (designrunda 4): en liten bild och receptets namn överst, steget i stor text, stegets ingredienser
 * i ett varmt kort och stora knappar längst ner. Skärmen hålls tänd. Inget annat tar plats.
 */
import { useCallback, useEffect, useState } from 'react'
import { useFraga } from '../../app/hooks'
import { gaTill, tillbaka } from '../../app/navigering'
import { useHallSkarmenTand } from '../../app/skarmlas'
import type { StadigDatabas } from '../../db/databas'
import type { Recept } from '../../db/typer'
import { Ikon, IkonStang } from '../../komponenter/Ikoner'
import { Receptbild } from '../../komponenter/Illustration'
import { Status } from '../../komponenter/Byggstenar'
import { formateraDecimal } from '../../lib/tal'
import { formateraMangd, skalaIngredienser } from '../../recept/skalning'
import { tidpunkt } from '../../lib/datum'
import { korPlanandring } from '../../plan/andringar'
import { markeraLagad } from '../../plan/tillagning'
import { useIdag } from '../../app/hooks'
import type { Tillagning } from '../../db/typer'
import { ingredienserISteg } from '../../recept/steg'
import { BetygBlad } from './BetygBlad'

export function Koklage({ db, id, portioner, tillagningId }: { db: StadigDatabas; id: string; portioner: number | null; tillagningId: string | null }) {
  const recept = useFraga(useCallback(() => db.recept.get(id).then((r) => r ?? null), [db, id]))
  const miniatyr = useFraga(useCallback(() => db.receptminiatyr.get(id).then((m) => m?.bild ?? null), [db, id]))
  const tillagning = useFraga(useCallback(() => (tillagningId ? db.tillagning.get(tillagningId).then((t) => t ?? null) : Promise.resolve(null)), [db, tillagningId]))
  const idag = useIdag()
  if (recept === undefined || tillagning === undefined || miniatyr === undefined) return null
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
  const lagad =
    tillagning && tillagning.status === 'planerad'
      ? async () => {
          await korPlanandring(db, tidpunkt(), (k) => markeraLagad(k, tillagning.id, idag, recept))
        }
      : null
  return <Steg db={db} recept={recept} bild={miniatyr} portioner={tillagning ? tillagning.portioner : giltiga} tillagning={tillagning} onLagad={lagad} />
}

function Steg({
  db,
  recept: r,
  bild,
  portioner,
  tillagning,
  onLagad,
}: {
  db: StadigDatabas
  recept: Recept
  bild: string | null
  portioner: number
  tillagning: Tillagning | null
  onLagad: (() => Promise<void>) | null
}) {
  // Steg 0 visar alla ingredienser, sedan ett steg per instruktion.
  const [steg, setSteg] = useState(0)
  const [fragaBetyg, setFragaBetyg] = useState(false)
  const skarm = useHallSkarmenTand()
  const ingredienser = skalaIngredienser(r.ingredienser, r.portioner, portioner)
  const antal = r.instruktioner.length
  const stang = useCallback(() => (tillagning ? tillbaka('vecka', 'tillagning', tillagning.id) : tillbaka('recept', r.id)), [r.id, tillagning])

  useEffect(() => {
    const tangent = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') setSteg((s) => Math.min(antal, s + 1))
      if (e.key === 'ArrowLeft') setSteg((s) => Math.max(0, s - 1))
      if (e.key === 'Escape') stang()
    }
    document.addEventListener('keydown', tangent)
    return () => document.removeEventListener('keydown', tangent)
  }, [antal, stang])

  const nasta = () => {
    if (steg < antal) setSteg(steg + 1)
    else if (onLagad) void onLagad().then(() => setFragaBetyg(true))
    else stang()
  }
  const forra = () => setSteg(Math.max(0, steg - 1))
  const visade = steg === 0 ? ingredienser : ingredienserISteg(r.instruktioner[steg - 1] ?? '', ingredienser)

  return (
    <div className="koklage" role="dialog" aria-modal="true" aria-label={`Kokläge: ${r.namn}`}>
      <div className="koklage-huvud">
        <button type="button" className="ikonknapp" onClick={stang}>
          <IkonStang etikett="Stäng kokläget" />
        </button>
        <span className="koklage-lage">{steg === 0 ? 'Ingredienser' : `Steg ${steg} av ${antal}`}</span>
        <Status ikon="mat" ton="svag">
          {formateraDecimal(portioner, portioner % 1 === 0 ? 0 : 1)} port.
        </Status>
      </div>
      <div className="koklage-forlopp" aria-hidden="true">
        {Array.from({ length: antal + 1 }, (_, i) => (
          <span key={i} data-klar={i <= steg} />
        ))}
      </div>

      <div className="koklage-recept">
        <Receptbild recept={r} bild={bild} className="koklage-bild" />
        <h1 className="koklage-namn">{r.namn}</h1>
      </div>

      <div className="koklage-innehall" onClick={(e) => (e.clientX > window.innerWidth / 2 ? steg < antal && nasta() : forra())}>
        {steg > 0 && <p className="koklage-steg">{r.instruktioner[steg - 1]}</p>}
        {visade.length > 0 && (
          <>
            <h2 className="koklage-rubrik">
              {steg === 0 ? 'Ingredienser' : 'I det här steget'}
              <span className="antal">{visade.length}</span>
            </h2>
            <ul className="ingredienslista koklage-ingredienser">
              {visade.map((i, index) => (
                <li key={index}>
                  <span className="mangd">{formateraMangd(i.mangd, i.enhet)}</span>
                  <span>
                    {i.namn}
                    {steg === 0 && i.anteckning ? <span className="svag">, {i.anteckning}</span> : null}
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>

      <div className="koklage-skarm">
        <Status ikon={skarm === 'tand' ? 'klar' : 'info'} ton="svag">
          {skarm === 'tand' ? 'Skärmen hålls tänd' : 'Skärmen kan släckas'} · tryck till höger för nästa steg
        </Status>
      </div>
      <div className="koklage-fot">
        <button type="button" className="knapp knapp-tonal" disabled={steg === 0} onClick={forra}>
          <Ikon namn="vanster" /> Föregående
        </button>
        <button type="button" className="knapp knapp-primar" onClick={nasta}>
          {steg === 0 ? 'Börja' : steg >= antal ? (onLagad ? 'Klar – lagad' : 'Klar') : 'Nästa'}
          {steg < antal && <Ikon namn="pil" />}
          {steg >= antal && <Ikon namn="bock" />}
        </button>
      </div>
      {fragaBetyg && tillagning && <BetygBlad db={db} tillagningId={tillagning.id} receptNamn={r.namn} onKlar={stang} />}
    </div>
  )
}
