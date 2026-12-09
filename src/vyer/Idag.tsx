import { useCallback, useMemo, useState } from 'react'
import { useFraga, useIdag } from '../app/hooks'
import { hashForVy } from '../app/navigering'
import { morgonDatum } from '../db/dagslogg'
import type { StadigDatabas } from '../db/databas'
import { aktivtHuvudprogram, programvecka } from '../db/program'
import type { Dagslogg } from '../db/typer'
import { IkonInstallningar, IkonPil } from '../komponenter/Ikoner'
import { Viktgraf } from '../komponenter/Viktgraf'
import { dagarMellan, formateraDatum, isoVecka, laggTillDagar } from '../lib/datum'
import { formateraHeltal, formateraVikt } from '../lib/tal'
import { forandringstext, trendforandring, trendserie, trendVid, viktmatningar } from '../lib/vikt'
import { Registrering, type Registreringslage } from './Registrering'
import { MatIdag, AttGora, Gardagen } from './IdagPlan'
import { useAngra } from './vecka/stod'

export function Idag({ db }: { db: StadigDatabas }) {
  const datum = useIdag()
  const program = useFraga(useCallback(() => db.program.toArray(), [db]))
  const loggar = useFraga(useCallback(() => db.dagslogg.toArray(), [db]))
  const [registrering, setRegistrering] = useState<Registreringslage | null>(null)
  const { kor, visa, kvitto } = useAngra(db)
  const [gardagen, setGardagen] = useState<string | null>(null)

  const aktivt = program ? aktivtHuvudprogram(program, datum) : null
  const vecka = isoVecka(datum).vecka
  const pv = aktivt ? programvecka(aktivt, datum) : null

  const stang = useCallback(() => setRegistrering(null), [])

  return (
    <main className="sida">
      <header className="sidhuvud">
        <div>
          <h1>{formateraDatum(datum, 'lang')}</h1>
          <p className="underrubrik siffror">
            Vecka {vecka}
            {aktivt && (
              <>
                {' · '}
                {aktivt.namn}
                {pv !== null && `, v ${pv}`}
              </>
            )}
          </p>
        </div>
        <a className="ikonknapp" href={hashForVy('installningar')}>
          <IkonInstallningar etikett="Inställningar" />
        </a>
      </header>

      {loggar && (
        <>
          <Morgon loggar={loggar} datum={datum} onOppna={() => setRegistrering({ sort: 'morgon', idag: datum })} />
        </>
      )}
      <AttGora db={db} idag={datum} />
      <MatIdag db={db} idag={datum} />
      {loggar && <Vikt loggar={loggar} datum={datum} />}
      {gardagen && <Gardagen db={db} idag={datum} datum={gardagen} kor={kor} onStang={() => setGardagen(null)} />}

      {registrering && (
        <Registrering
          db={db}
          lage={registrering}
          onStang={stang}
          onSparad={(andringar, foljsamhet) => {
            setRegistrering(null)
            if (andringar.length > 0) visa('Sparat', andringar)
            if (foljsamhet.varde === 'delvis' || foljsamhet.varde === 'nej') setGardagen(foljsamhet.datum)
          }}
        />
      )}
      {kvitto}
    </main>
  )
}

function Morgon({ loggar, datum, onOppna }: { loggar: Dagslogg[]; datum: string; onOppna: () => void }) {
  const { imorse, igar } = morgonDatum(datum)
  const idagLogg = loggar.find((l) => l.datum === imorse)
  const igarLogg = loggar.find((l) => l.datum === igar)
  const vikt = idagLogg?.vikt ?? null
  const steg = igarLogg?.steg ?? null
  const stegText = steg === null ? '–' : `${igarLogg?.stegStatus === 'uppskattat' ? '≈ ' : ''}${formateraHeltal(steg)}`

  if (vikt === null && steg === null) {
    return (
      <section className="sektion">
        <button type="button" className="knapp knapp-primar knapp-bred knapp-stor" onClick={onOppna}>
          Registrera morgonen
        </button>
        <p className="morgonrad-varden siffror">
          <span>Vikt –</span>
          <span>Steg i går –</span>
        </p>
      </section>
    )
  }

  return (
    <section className="sektion">
      <button type="button" className="morgonrad" onClick={onOppna} aria-label="Ändra morgonens registrering">
        <span className="siffror">
          Vikt {vikt === null ? '–' : formateraVikt(vikt)} · Steg i går {stegText}
          {vikt !== null && steg !== null && <span className="bock"> ✓</span>}
        </span>
        <IkonPil />
      </button>
    </section>
  )
}

function Vikt({ loggar, datum }: { loggar: Dagslogg[]; datum: string }) {
  const matningar = useMemo(() => viktmatningar(loggar), [loggar])
  const serie = useMemo(() => trendserie(matningar), [matningar])
  const trend = trendVid(serie, datum)
  if (trend === null) return null
  const veckoforandring = trendforandring(serie, laggTillDagar(datum, -7), datum)
  const fran = laggTillDagar(datum, -13)
  const sistaVagning = matningar.filter((m) => m.datum <= datum).at(-1)?.datum

  return (
    <section className="sektion" aria-labelledby="rubrik-vikt">
      <a className="sektionslank" href={hashForVy('utveckling')}>
        <h2 id="rubrik-vikt" className="sektionsrubrik">
          Vikt
        </h2>
        <IkonPil />
      </a>
      <p className="stortal siffror">
        {formateraVikt(trend)} <span className="stortal-enhet">kg trend</span>
      </p>
      {veckoforandring !== null && (
        <p className="underrubrik siffror">{forandringstext(veckoforandring)} senaste veckan</p>
      )}
      {sistaVagning && dagarMellan(sistaVagning, datum) > 3 && (
        <p className="underrubrik">Senaste vägning {formateraDatum(sistaVagning, 'kort')}</p>
      )}
      <Viktgraf matningar={matningar} serie={serie} fran={fran} till={datum} kompakt />
      <p className="graf-fot">14 dagar</p>
    </section>
  )
}
