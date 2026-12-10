/** Förhandsgranskning av träningsprogram i importen. Inget sparas förrän du trycker Importera. */
import { useCallback, useMemo, useState } from 'react'
import { useFraga } from '../../app/hooks'
import type { StadigDatabas } from '../../db/databas'
import { importeraTraningsprogram } from '../../db/traning'
import { IkonPasstyp } from '../../komponenter/Ikoner'
import { formateraDatum, laggTillDagar, tidpunkt, veckansMandag, type Datum } from '../../lib/datum'
import { hittaDubblett, valideraTraningsprogram } from '../../traning/import'
import { PASSTYP_TEXT } from '../../traning/pass'
import { ovningstext } from './Passblad'

const VECKODAGAR = ['mån', 'tis', 'ons', 'tor', 'fre', 'lör', 'sön']
type Val = 'hoppaOver' | 'ersatt'

export function TraningsprogramGranskning({ db, data, idag, onKlar }: { db: StadigDatabas; data: readonly unknown[]; idag: Datum; onKlar: (antal: number) => void }) {
  const befintliga = useFraga(useCallback(() => db.traningsprogram.toArray(), [db]))
  const valideringar = useMemo(() => {
    const nu = tidpunkt()
    return data.map((d, i) => valideraTraningsprogram(d, i + 1, nu, () => crypto.randomUUID()))
  }, [data])
  const [val, setVal] = useState<Record<number, Val>>({})
  const [arbetar, setArbetar] = useState(false)
  const [fel, setFel] = useState<string | null>(null)
  if (!befintliga) return null

  const poster = valideringar.map((v) => ({ v, dubblett: v.program ? hittaDubblett(befintliga, v.program.namn) : null }))
  const sparas = poster.filter((p) => p.v.program && (!p.dubblett || val[p.v.nummer] === 'ersatt'))

  async function importera() {
    setArbetar(true)
    setFel(null)
    try {
      const mandag = veckansMandag(idag)
      for (const p of sparas) if (p.v.program) await importeraTraningsprogram(db, p.v.program, p.dubblett, idag, [mandag, laggTillDagar(mandag, 7)])
      onKlar(sparas.length)
    } catch (e) {
      setFel(`Importen misslyckades. (${(e as Error).message})`)
      setArbetar(false)
    }
  }

  return (
    <section className="sektion" aria-labelledby="rubrik-traningsimport">
      <h3 id="rubrik-traningsimport" className="sektionsrubrik">
        Träningsprogram ({valideringar.length})
      </h3>
      {poster.map(({ v, dubblett }) => (
        <div key={v.nummer} className="programgranskning">
          <p className="brodtext">
            <strong>{v.namn}</strong>
            {v.program && (
              <span className="svag siffror">
                {' · '}
                {v.program.startdatum ? `från ${formateraDatum(v.program.startdatum, 'kort')}` : 'från i dag'}
                {v.program.slutdatum ? ` till ${formateraDatum(v.program.slutdatum, 'kort')}` : ', tills vidare'}
              </span>
            )}
          </p>
          {v.fel.map((f) => (
            <p key={f} className="felmeddelande">
              {f} Programmet hoppas över.
            </p>
          ))}
          {v.program && (
            <ul className="lista">
              {v.program.pass.map((m) => (
                <li key={m.id} className="listrad">
                  <span className="radikon">
                    <IkonPasstyp typ={m.typ} />
                  </span>
                  <span className="radtext">
                    {m.namn}
                    <small className="siffror">
                      {PASSTYP_TEXT[m.typ]} · {m.veckodagar.map((d) => VECKODAGAR[d - 1]).join(', ') || 'ingen dag'}
                      {m.varaktighetMin !== null && ` · ${m.varaktighetMin} min`}
                    </small>
                    {m.ovningar.length > 0 && <small className="siffror">{m.ovningar.map((o) => `${o.namn} ${ovningstext(o)}`.trim()).join(' · ')}</small>}
                  </span>
                </li>
              ))}
            </ul>
          )}
          {v.varningar.map((w) => (
            <p key={w} className="varning" style={{ margin: '4px 0' }}>
              {w}
            </p>
          ))}
          {dubblett && v.program && (
            <fieldset className="val">
              <legend className="falt-etikett">Det finns redan ett program med samma namn</legend>
              <div className="val-knappar">
                {(
                  [
                    ['hoppaOver', 'Hoppa över'],
                    ['ersatt', 'Ersätt'],
                  ] as const
                ).map(([varde, text]) => (
                  <button key={varde} type="button" className="val-knapp" aria-pressed={(val[v.nummer] ?? 'hoppaOver') === varde} onClick={() => setVal((x) => ({ ...x, [v.nummer]: varde }))}>
                    {text}
                  </button>
                ))}
              </div>
              <span className="falt-hjalp">Ersätt: kommande planerade pass byts ut. Genomförda pass finns kvar.</span>
            </fieldset>
          )}
        </div>
      ))}
      <p className="brodtext svag">Passen läggs ut i Vecka från i dag. Passerade dagar får inga planerade pass.</p>
      {fel && (
        <p className="felmeddelande" role="alert">
          {fel}
        </p>
      )}
      <div className="knapprad">
        <button type="button" className="knapp knapp-primar knapp-stor" disabled={sparas.length === 0 || arbetar} onClick={() => void importera()}>
          {sparas.length === 0 ? 'Inget att importera' : sparas.length === 1 ? 'Importera programmet' : `Importera ${sparas.length} program`}
        </button>
      </div>
    </section>
  )
}
