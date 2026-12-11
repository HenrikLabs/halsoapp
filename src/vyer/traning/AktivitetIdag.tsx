/**
 * Idag → Aktivitet: dagens pass med Klar (ett tryck), + Pass för ett oplanerat pass, gårdagens steg mot målet
 * och – ibland – ett lugnt förslag om ett högre stegmål som bara sparas om användaren godkänner det.
 */
import { useCallback, useState } from 'react'
import { useFraga } from '../../app/hooks'
import type { StadigDatabas } from '../../db/databas'
import { aktivtHuvudprogram } from '../../db/program'
import { avbojStegforslag, lasStegforslagAvbojt, markeraPass, sparaStegmal } from '../../db/traning'
import type { Pass } from '../../db/typer'
import { Ikon, IkonBock } from '../../komponenter/Ikoner'
import { Avsnitt, Ikonruta, Lank, Matarblock } from '../../komponenter/Byggstenar'
import { laggTillDagar, type Datum } from '../../lib/datum'
import { formateraHeltal } from '../../lib/tal'
import { sorteraPass } from '../../traning/pass'
import { stegforslag, stegmalVid, type Stegforslag } from '../../traning/stegmal'
import { useAngra } from '../vecka/stod'
import { Passblad } from './Passblad'
import { Passinnehall, usePassutlaggning } from './stod'

type Bladlage = { sort: 'nytt' } | { sort: 'befintligt'; pass: Pass }

export function AktivitetIdag({ db, idag }: { db: StadigDatabas; idag: Datum }) {
  usePassutlaggning(db, idag)
  const pass = useFraga(useCallback(() => db.pass.where('datum').equals(idag).toArray(), [db, idag]))
  const program = useFraga(useCallback(() => db.program.toArray(), [db]))
  const igar = laggTillDagar(idag, -1)
  const igarLogg = useFraga(useCallback(() => db.dagslogg.get(igar).then((l) => l ?? null), [db, igar]))
  const { visa, kvitto } = useAngra(db)
  const [blad, setBlad] = useState<Bladlage | null>(null)
  if (!pass || !program || igarLogg === undefined) return null

  const aktivt = aktivtHuvudprogram(program, idag)
  const stegmal = stegmalVid(aktivt, idag)
  const dagens = sorteraPass(pass)
  const steg = igarLogg?.steg ?? null

  return (
    <Avsnitt
      id="aktivitet"
      titel="Aktivitet"
      hoger={
        <Lank ikon="plus" ikonForst onClick={() => setBlad({ sort: 'nytt' })}>
          Pass
        </Lank>
      }
    >
      <Stegforslag db={db} idag={idag} programId={aktivt?.id ?? null} />
      {dagens.length > 0 || stegmal !== null || steg !== null ? (
        <ul className="lista kort">
          {dagens.map((p) => (
            <li key={p.id} className="passrad">
              <button type="button" className="listrad" onClick={() => setBlad({ sort: 'befintligt', pass: p })}>
                <Passinnehall pass={p} />
              </button>
              {p.status === 'planerad' && (
                <button type="button" className="knapp knapp-tonal knapp-liten" onClick={() => void markeraPass(db, p.id, 'genomford').then((a) => visa('Passet är klart', a))}>
                  <IkonBock /> Klar
                </button>
              )}
            </li>
          ))}
          {(steg !== null || stegmal !== null) && (
            <li className="stegrad-idag">
              <Ikonruta namn="steg" />
              <Matarblock
                vanster={
                  steg !== null ? (
                    <>
                      Steg i går <b>{igarLogg?.stegStatus === 'uppskattat' ? '≈ ' : ''}{formateraHeltal(steg)}</b>
                    </>
                  ) : (
                    'Steg i går –'
                  )
                }
                hoger={stegmal !== null ? `mål ${formateraHeltal(stegmal)}` : undefined}
                fyll={steg}
                mal={stegmal}
                etikett={`Steg i går ${steg === null ? 'okänt' : formateraHeltal(steg)}${stegmal !== null ? `, mål ${formateraHeltal(stegmal)}` : ''}`}
              />
            </li>
          )}
        </ul>
      ) : (
        <p className="fotnot">Inget pass i dag. Tryck + Pass för att lägga till ett.</p>
      )}
      {blad && (
        <Passblad
          db={db}
          lage={blad.sort === 'nytt' ? { sort: 'nytt', datum: idag, idag } : blad}
          onStang={() => setBlad(null)}
          onSparad={(text, andringar) => {
            setBlad(null)
            visa(text, andringar)
          }}
        />
      )}
      {kvitto}
    </Avsnitt>
  )
}

/** Förslaget visas bara när villkoren är uppfyllda. Höj sparar målet från i dag; Inte nu pausar i 14 dagar. */
export function Stegforslag({ db, idag, programId }: { db: StadigDatabas; idag: Datum; programId: string | null }) {
  const data = useFraga(
    useCallback(async () => {
      const [program, loggar, avbojt] = await Promise.all([
        programId ? db.program.get(programId) : undefined,
        db.dagslogg.where('datum').between(laggTillDagar(idag, -14), idag, true, false).toArray(),
        lasStegforslagAvbojt(db),
      ])
      return stegforslag(program ?? null, loggar, idag, avbojt)
    }, [db, idag, programId]),
  )
  if (!data || !programId) return null
  return <Stegforslagskort db={db} idag={idag} programId={programId} forslag={data} />
}

/** Kortet för ett förslag om högre stegmål. Sparas bara om användaren trycker Höj. */
export function Stegforslagskort({ db, idag, programId, forslag: data }: { db: StadigDatabas; idag: Datum; programId: string; forslag: Stegforslag }) {
  return (
    <div className="forslag" role="group" aria-label="Förslag på stegmål">
      <div className="forslag-huvud">
        <Ikon namn="forslag" />
        <p className="forslag-rubrik">Höj stegmålet?</p>
      </div>
      <p className="forslag-text">
        Du har nått stegmålet <span className="siffror">{data.nadda} av 14</span> dagar. Förslag:{' '}
        <strong className="siffror">{formateraHeltal(data.nytt)}</strong> steg per dag.
      </p>
      <div className="knapprad">
        <button type="button" className="knapp knapp-primar knapp-liten" onClick={() => void sparaStegmal(db, programId, data.nytt, idag, 'förslag godkänt')}>
          Höj
        </button>
        <button type="button" className="knapp knapp-text knapp-liten" onClick={() => void avbojStegforslag(db, idag)}>
          Inte nu
        </button>
      </div>
    </div>
  )
}
