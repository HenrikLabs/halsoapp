import { useCallback, useMemo, useState, type ReactNode } from 'react'
import { useFraga, useIdag } from '../app/hooks'
import { gaTill, hashForVy } from '../app/navigering'
import { morgonDatum } from '../db/dagslogg'
import type { StadigDatabas } from '../db/databas'
import { aktivtHuvudprogram, programvecka } from '../db/program'
import type { Dagslogg } from '../db/typer'
import { IkonBock, IkonInstallningar, IkonPil } from '../komponenter/Ikoner'
import { Viktgraf } from '../komponenter/Viktgraf'
import { dagarMellan, formateraDatum, isoVecka, laggTillDagar } from '../lib/datum'
import { formateraHeltal, formateraVikt } from '../lib/tal'
import { forandringstext, trendforandring, trendserie, trendVid, viktmatningar } from '../lib/vikt'
import { Registrering, type Registreringslage } from './Registrering'
import { MatIdag, AttGora, Betygsrad, Gardagen } from './IdagPlan'
import { useAngra } from './vecka/stod'
import { useSenasteSakerhetskopia } from '../komponenter/SparaSakerhetskopia'
import { sedanText } from '../lib/text'
import { ANTAL_STEG, behoverSakerhetskopia, idagkort } from '../sondag/flode'
import { startaGenomgang, useSondagsflode } from './sondag/stod'
import { AktivitetIdag } from './traning/AktivitetIdag'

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

      <Sondagskort db={db} datum={datum} />
      {loggar && <Morgon loggar={loggar} datum={datum} onOppna={() => setRegistrering({ sort: 'morgon', idag: datum })} />}
      <AttGora db={db} idag={datum} />
      <Betygsrad db={db} idag={datum} />
      <MatIdag db={db} idag={datum} />
      <AktivitetIdag db={db} idag={datum} />
      {loggar && morgonvarden(loggar, datum).vikt === null && morgonvarden(loggar, datum).steg === null && (
        <section className="sektion">
          <Trendkort loggar={loggar} datum={datum} />
        </section>
      )}
      <Sakerhetskopiarad db={db} datum={datum} />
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
  const { vikt, steg, stegText } = morgonvarden(loggar, datum)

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

  const rad = (
    <button type="button" className="morgonrad" onClick={onOppna} aria-label="Ändra morgonens registrering">
      <span className="morgonrad-text siffror">
        {vikt !== null && steg !== null && (
          <span className="bockrund">
            <IkonBock />
          </span>
        )}
        <span>
          Vikt i morse {vikt === null ? '–' : formateraVikt(vikt)} · Steg i går {stegText}
        </span>
      </span>
      <IkonPil />
    </button>
  )

  return (
    <section className="sektion">
      <Trendkort loggar={loggar} datum={datum} rad={rad} />
    </section>
  )
}

/** Vikten i morse och stegen i går, som de visas på Idag. */
function morgonvarden(loggar: Dagslogg[], datum: string) {
  const { imorse, igar } = morgonDatum(datum)
  const idagLogg = loggar.find((l) => l.datum === imorse)
  const igarLogg = loggar.find((l) => l.datum === igar)
  const vikt = idagLogg?.vikt ?? null
  const steg = igarLogg?.steg ?? null
  const stegText = steg === null ? '–' : `${igarLogg?.stegStatus === 'uppskattat' ? '≈ ' : ''}${formateraHeltal(steg)}`
  return { vikt, steg, stegText }
}

/** Trendvikten som stort tal med graf. Med rad: kortet överst med morgonens värden längst ner. */
function Trendkort({ loggar, datum, rad }: { loggar: Dagslogg[]; datum: string; rad?: ReactNode }) {
  const matningar = useMemo(() => viktmatningar(loggar), [loggar])
  const serie = useMemo(() => trendserie(matningar), [matningar])
  const trend = trendVid(serie, datum)
  if (trend === null) return rad ? <div className="trendkort">{rad}</div> : null
  const veckoforandring = trendforandring(serie, laggTillDagar(datum, -7), datum)
  const fran = laggTillDagar(datum, -13)
  const sistaVagning = matningar.filter((m) => m.datum <= datum).at(-1)?.datum

  return (
    <div className="trendkort" role="group" aria-labelledby="rubrik-vikt">
      <a className="sektionslank" href={hashForVy('utveckling', 'vikt')}>
        <span id="rubrik-vikt">Trendvikt</span>
        <IkonPil />
      </a>
      <p className="stortal siffror">
        {formateraVikt(trend)}
        <span className="stortal-enhet">kg</span>
      </p>
      {veckoforandring !== null && <p className="trendforandring">{forandringstext(veckoforandring)} senaste veckan</p>}
      {sistaVagning && dagarMellan(sistaVagning, datum) > 3 && (
        <p className="trendforandring">Senaste vägning {formateraDatum(sistaVagning, 'kort')}</p>
      )}
      <Viktgraf matningar={matningar} serie={serie} fran={fran} till={datum} kompakt />
      <p className="graf-fot">Senaste 14 dagarna</p>
      {rad}
    </div>
  )
}

/** Söndagsgenomgången: Starta på söndagsdagen, Fortsätt när den är pausad. */
function Sondagskort({ db, datum }: { db: StadigDatabas; datum: string }) {
  const flode = useSondagsflode(db)
  const profil = useFraga(useCallback(() => db.profil.get('profil'), [db]))
  if (flode === undefined) return null
  const kort = idagkort(flode, datum, profil?.sondagsdag ?? 7)
  if (!kort) return null
  return (
    <section className="sektion">
      <div className="sondagskort">
        <span>
          <strong>Söndagsgenomgång</strong>
          <small className="svag siffror">
            {kort.sort === 'fortsatt' ? `Pausad vid steg ${kort.steg} av ${ANTAL_STEG}` : 'Veckan, rapporten, planen, inköpen och säkerhetskopian – ca 10 minuter'}
          </small>
        </span>
        <button
          type="button"
          className="knapp knapp-primar"
          onClick={() => (kort.sort === 'fortsatt' ? gaTill('sondag') : void startaGenomgang(db, datum))}
        >
          {kort.sort === 'fortsatt' ? 'Fortsätt' : 'Starta'}
        </button>
      </div>
    </section>
  )
}

/** En lugn påminnelse när senaste säkerhetskopian är äldre än en vecka. Visas inte annars. */
function Sakerhetskopiarad({ db, datum }: { db: StadigDatabas; datum: string }) {
  const senaste = useSenasteSakerhetskopia(db)
  if (senaste === undefined || !behoverSakerhetskopia(senaste, datum)) return null
  return (
    <section className="sektion">
      <a className="sektionslank" href={hashForVy('installningar')}>
        <span>
          Senaste säkerhetskopia: {sedanText(senaste, datum)}
          <span className="svag"> · Spara nu</span>
        </span>
        <IkonPil />
      </a>
    </section>
  )
}
