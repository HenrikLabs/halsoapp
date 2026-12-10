/**
 * Ett förslag från insikterna. Ändringsförslag: Godkänn / Avböj / Påminn nästa vecka.
 * Tips som inte ändrar något: Uppfattat / Påminn nästa vecka. Allt kan ångras.
 */
import type { StadigDatabas } from '../../db/databas'
import { avbojForslag, godkannForslag, paminnForslag } from '../../db/forslag'
import type { Forslag } from '../../db/typer'
import { arAndringsforslag } from '../../insikter/forslag'
import type { Andring } from '../../plan/andringar'
import type { Datum } from '../../lib/datum'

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
  const andring = arAndringsforslag(forslag.sort)
  const godkann = async () => {
    const g = await godkannForslag(db, forslag.id, idag)
    if (g) onKvitto(andring ? g.text : 'Uppfattat.', g.andringar)
  }
  const avboj = async () => onKvitto('Förslaget avböjdes.', await avbojForslag(db, forslag.id, idag))
  const paminn = async () => onKvitto('Förslaget visas igen om en vecka.', await paminnForslag(db, forslag.id, idag))
  return (
    <div className="forslag" role="group" aria-label={`Förslag: ${forslag.rubrik}`}>
      <p>
        <strong>{forslag.rubrik}</strong>
      </p>
      <p className="forslag-text">{forslag.text}</p>
      {forslag.underlag.length > 0 && (
        <details className="utfallbar">
          <summary>Därför föreslås detta</summary>
          <ul className="forslagslista">
            {forslag.underlag.map((u) => (
              <li key={u} className="siffror">
                {u}
              </li>
            ))}
          </ul>
        </details>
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

/** Hur ett förslag besvarades, för historiken. */
export function svarstext(f: Forslag): string {
  switch (f.status) {
    case 'aktivt':
      return 'Väntar på svar'
    case 'paminn':
      return 'Påminner nästa vecka'
    case 'godkant':
      return f.andring ? 'Godkänt' : 'Uppfattat'
    case 'avbojt':
      return 'Avböjt'
    case 'inaktuellt':
      return 'Inte längre aktuellt'
  }
}
