import { useCallback, useMemo, useState, type ReactNode } from 'react'
import { useFraga, useIdag } from '../app/hooks'
import { gaTill, hashForVy } from '../app/navigering'
import { morgonDatum } from '../db/dagslogg'
import type { StadigDatabas } from '../db/databas'
import { aktivtHuvudprogram, programvecka } from '../db/program'
import type { Dagslogg } from '../db/typer'
import { Ikon, IkonBock, IkonInstallningar, IkonPil } from '../komponenter/Ikoner'
import { Huvudbudskap, Radlank, Status, Statusrad } from '../komponenter/Byggstenar'
import { Viktgraf } from '../komponenter/Viktgraf'
import { dagarMellan, formateraDatum, isoVecka, laggTillDagar } from '../lib/datum'
import { formateraHeltal, formateraVikt } from '../lib/tal'
import { forandringstext, trendforandring, trendserie, trendVid, viktmatningar } from '../lib/vikt'
import { Registrering, type Registreringslage } from './Registrering'
import { MatIdag, AttGora, AttGoraTid, Gardagen } from './IdagPlan'
import { Idagrutor } from './IdagRutor'
import { vibrera } from '../lib/vibration'
import { useAngra } from './vecka/stod'
import { useSenasteSakerhetskopia } from '../komponenter/SparaSakerhetskopia'
import { sedanText } from '../lib/text'
import { ANTAL_STEG, behoverSakerhetskopia, idagkort } from '../sondag/flode'
import { startaGenomgang, useSondagsflode } from './sondag/stod'
import { Stegforslag } from './traning/Stegforslag'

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
      <AttGoraTid db={db} idag={datum} />
      {loggar && <Idagrutor db={db} idag={datum} loggar={loggar} />}
      <AttGora db={db} idag={datum} />
      {aktivt && <Stegforslag db={db} idag={datum} programId={aktivt.id} sekundar />}
      <MatIdag db={db} idag={datum} />
      <Sakerhetskopiarad db={db} datum={datum} />
      {gardagen && <Gardagen db={db} idag={datum} datum={gardagen} kor={kor} onStang={() => setGardagen(null)} />}

      {registrering && (
        <Registrering
          db={db}
          lage={registrering}
          onStang={stang}
          onSparad={(andringar, foljsamhet) => {
            setRegistrering(null)
            vibrera()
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

  // Så länge dagens vikt saknas visas den stora knappen, även om gårdagens steg redan finns.
  if (vikt === null) {
    return (
      <Huvudbudskap etikett="I morse" ikon="morgon" rubrik="God morgon" className="hb-godmorgon">
        <Statusrad lodrat>
          <Status ikon="ring" ton="svag">
            Vikt i dag saknas
          </Status>
          {steg === null ? (
            <Status ikon="ring" ton="svag">
              Steg i går saknas
            </Status>
          ) : (
            <Status ikon="klar">
              <span className="siffror">Steg i går {stegText}</span>
            </Status>
          )}
        </Statusrad>
        <SenasteTrend loggar={loggar} datum={datum} />
        <button type="button" className="knapp knapp-primar knapp-bred knapp-stor hb-knapp" onClick={onOppna}>
          <Ikon namn="rapport" fylld />
          Registrera morgonen
        </button>
      </Huvudbudskap>
    )
  }

  const rad = (
    <button type="button" className="hb-fot" onClick={onOppna} aria-label="Ändra morgonens registrering">
      {steg !== null ? (
        <span className="bockrund">
          <IkonBock />
        </span>
      ) : (
        <Ikon namn="morgon" />
      )}
      <span className="hb-fot-text siffror">
        I morse <b>{formateraVikt(vikt)} kg</b> · steg i går <b>{stegText}</b>
      </span>
      <IkonPil />
    </button>
  )

  return <Trendkort loggar={loggar} datum={datum} rad={rad} />
}

/** Före registreringen: gårdagens (eller senaste) trendvikt som en dämpad rad. Inget stort tal förrän vikten finns. */
function SenasteTrend({ loggar, datum }: { loggar: Dagslogg[]; datum: string }) {
  const matningar = useMemo(() => viktmatningar(loggar), [loggar])
  const serie = useMemo(() => trendserie(matningar), [matningar])
  const igar = laggTillDagar(datum, -1)
  const senaste = serie.filter((p) => p.datum <= igar).at(-1)
  if (!senaste) return null
  const nar = senaste.datum === igar ? 'i går' : formateraDatum(senaste.datum, 'kort')
  return (
    <p className="hb-dampad siffror">
      Senaste trendvikt {formateraVikt(senaste.trend)} kg {nar}
    </p>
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
  if (trend === null) return rad ? <div className="huvudbudskap huvudbudskap-bara-fot">{rad}</div> : null
  const veckoforandring = trendforandring(serie, laggTillDagar(datum, -7), datum)
  const fran = laggTillDagar(datum, -13)
  const sistaVagning = matningar.filter((m) => m.datum <= datum).at(-1)?.datum

  return (
    <Huvudbudskap etikett="Trendvikt" ikon="vag" storlek="idag" href={hashForVy('utveckling', 'vikt')} tal={formateraVikt(trend)} enhet="kg">
      <Statusrad lodrat>
        {veckoforandring !== null && (
          <Status ikon={veckoforandring < 0 ? 'nedat' : 'uppat'} ton="data">
            {forandringstext(veckoforandring)} senaste veckan
          </Status>
        )}
        {sistaVagning && dagarMellan(sistaVagning, datum) > 3 && <Status ton="svag">Senaste vägning {formateraDatum(sistaVagning, 'kort')}</Status>}
      </Statusrad>
      <Viktgraf matningar={matningar} serie={serie} fran={fran} till={datum} kompakt />
      {rad}
    </Huvudbudskap>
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
          className="knapp knapp-tonal"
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
      <div className="kort radlista-kort">
        <Radlank ikon="sakerhet" titel="Spara en säkerhetskopia" sub={`Senaste: ${sedanText(senaste, datum)}`} href={hashForVy('installningar', 'kopia')} />
      </div>
    </section>
  )
}
