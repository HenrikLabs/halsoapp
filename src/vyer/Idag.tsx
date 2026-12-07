import { useEffect, useState } from 'react'
import { useIdag } from '../app/hooks'
import { hashForVy } from '../app/navigering'
import type { StadigDatabas } from '../db/databas'
import { aktivtHuvudprogram, programvecka } from '../db/program'
import type { Program } from '../db/typer'
import { IkonInstallningar } from '../komponenter/Ikoner'
import { Tomt } from '../komponenter/Tomt'
import { formateraDatum, isoVecka } from '../lib/datum'

export function Idag({ db }: { db: StadigDatabas }) {
  const datum = useIdag()
  const [program, setProgram] = useState<Program | null>(null)

  useEffect(() => {
    let aktiv = true
    void db.program.toArray().then((alla) => aktiv && setProgram(aktivtHuvudprogram(alla, datum)))
    return () => {
      aktiv = false
    }
  }, [db, datum])

  const vecka = isoVecka(datum).vecka
  const pv = program ? programvecka(program, datum) : null

  return (
    <main className="sida">
      <header className="sidhuvud">
        <div>
          <h1>{formateraDatum(datum, 'lang')}</h1>
          <p className="underrubrik siffror">
            Vecka {vecka}
            {program && (
              <>
                {' · '}
                {program.namn}
                {pv !== null && `, v ${pv}`}
              </>
            )}
          </p>
        </div>
        <a className="ikonknapp" href={hashForVy('installningar')}>
          <IkonInstallningar etikett="Inställningar" />
        </a>
      </header>
      <Tomt rubrik="Här börjar dagen">
        Snart registrerar du vikt och gårdagens steg här, och ser dagens mat och aktivitet.
      </Tomt>
    </main>
  )
}
