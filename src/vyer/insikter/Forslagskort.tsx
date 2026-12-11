/**
 * Ett förslag från insikterna. Ändringsförslag: Godkänn / Avböj / Påminn nästa vecka.
 * Tips som inte ändrar något: Uppfattat / Påminn nästa vecka. Allt kan ångras.
 * Neutralt kort med ikon (designrunda 2): accentfärg bara på knapparna.
 */
import { useState } from 'react'
import type { StadigDatabas } from '../../db/databas'
import { avbojForslag, godkannForslag, paminnForslag } from '../../db/forslag'
import type { Forslag } from '../../db/typer'
import { arAndringsforslag } from '../../insikter/forslag'
import type { Andring } from '../../plan/andringar'
import type { Datum } from '../../lib/datum'
import { Ikon } from '../../komponenter/Ikoner'

export function Forslagskort({
  db,
  forslag,
  idag,
  onKvitto,
}: {
  db: StadigDatabas
  forslag: Forslag
  idag: Datum
  onKvitto: (text: string, andringar: Andring[]) => void
}) {
  const [darfor, setDarfor] = useState(false)
  const andring = arAndringsforslag(forslag.sort)
  const godkann = async () => {
    const g = await godkannForslag(db, forslag.id, idag)
    if (g) onKvitto(andring ? g.text : 'Uppfattat.', g.andringar)
  }
  const avboj = async () => onKvitto('Förslaget avböjdes.', await avbojForslag(db, forslag.id, idag))
  const paminn = async () => onKvitto('Förslaget visas igen om en vecka.', await paminnForslag(db, forslag.id, idag))
  const underlagId = `underlag-${forslag.id}`
  return (
    <div className="forslag" role="group" aria-label={`Förslag: ${forslag.rubrik}`}>
      <div className="forslag-huvud">
        <Ikon namn="forslag" />
        <p className="forslag-rubrik">{forslag.rubrik}</p>
        {forslag.underlag.length > 0 && (
          <button type="button" className="lank" aria-expanded={darfor} aria-controls={underlagId} onClick={() => setDarfor((d) => !d)}>
            Därför
            <Ikon namn={darfor ? 'uppat_pil' : 'nerat'} />
          </button>
        )}
      </div>
      <p className="forslag-text">{forslag.text}</p>
      {darfor && (
        <ul id={underlagId} className="forslagslista">
          {forslag.underlag.map((u) => (
            <li key={u} className="siffror">
              {u}
            </li>
          ))}
        </ul>
      )}
      <div className="knapprad">
        {andring ? (
          <>
            <button type="button" className="knapp knapp-primar knapp-liten" onClick={() => void godkann()}>
              Godkänn
            </button>
            <button type="button" className="knapp knapp-text knapp-liten" onClick={() => void avboj()}>
              Avböj
            </button>
          </>
        ) : (
          <button type="button" className="knapp knapp-primar knapp-liten" onClick={() => void godkann()}>
            Uppfattat
          </button>
        )}
        <button type="button" className="knapp knapp-text knapp-liten" onClick={() => void paminn()}>
          Påminn nästa vecka
        </button>
      </div>
    </div>
  )
}
