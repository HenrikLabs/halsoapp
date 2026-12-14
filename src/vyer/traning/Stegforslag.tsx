/**
 * Förslag om ett högre stegmål: visas på Idag och i Aktivitet, och sparas bara om användaren trycker Höj.
 */
import { useCallback } from 'react'
import { useFraga } from '../../app/hooks'
import type { StadigDatabas } from '../../db/databas'
import { avbojStegforslag, lasStegforslagAvbojt, sparaStegmal } from '../../db/traning'
import { Ikon } from '../../komponenter/Ikoner'
import { laggTillDagar, type Datum } from '../../lib/datum'
import { formateraHeltal } from '../../lib/tal'
import { stegforslag, type Stegforslag } from '../../traning/stegmal'

/** Förslaget visas bara när villkoren är uppfyllda. Höj sparar målet från i dag; Inte nu pausar i 14 dagar. */
export function Stegforslag({ db, idag, programId, sekundar = false }: { db: StadigDatabas; idag: Datum; programId: string | null; sekundar?: boolean }) {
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
  return (
    <section className="sektion" aria-label="Förslag">
      <Stegforslagskort db={db} idag={idag} programId={programId} forslag={data} sekundar={sekundar} />
    </section>
  )
}

/** Kortet för ett förslag om högre stegmål. Sparas bara om användaren trycker Höj. */
export function Stegforslagskort({
  db,
  idag,
  programId,
  forslag: data,
  sekundar = false,
}: {
  db: StadigDatabas
  idag: Datum
  programId: string
  forslag: Stegforslag
  /** På Idag är förslaget inte vyns viktigaste handling: Höj blir en sekundär knapp. */
  sekundar?: boolean
}) {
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
        <button type="button" className={`knapp ${sekundar ? 'knapp-tonal' : 'knapp-primar'} knapp-liten`} onClick={() => void sparaStegmal(db, programId, data.nytt, idag, 'förslag godkänt')}>
          Höj
        </button>
        <button type="button" className="knapp knapp-text knapp-liten" onClick={() => void avbojStegforslag(db, idag)}>
          Inte nu
        </button>
      </div>
    </div>
  )
}
