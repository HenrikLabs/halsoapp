import { useCallback, useMemo, useState } from 'react'
import { useFraga, useIdag } from '../app/hooks'
import { angra, type Andring } from '../plan/andringar'
import type { StadigDatabas } from '../db/databas'
import { aktivtHuvudprogram } from '../db/program'
import type { Dagslogg } from '../db/typer'
import { Kvitto } from '../komponenter/Kvitto'
import { Viktgraf } from '../komponenter/Viktgraf'
import { formateraDatum, isoVecka, laggTillDagar, veckansMandag, type Datum } from '../lib/datum'
import { formateraHeltal, formateraVikt } from '../lib/tal'
import {
  forandringstext,
  sjudagarsmedel,
  stegmedel,
  trendforandring,
  trendserie,
  trendVid,
  veckomedel,
  viktmatningar,
} from '../lib/vikt'
import { Matt } from './Matt'
import { ersattMed, undervagFranHash, useHash } from '../app/navigering'
import { Aktivitetsflik } from './traning/Aktivitetsflik'
import { Vanflik } from './traning/Vanflik'
import { Insiktsflik } from './insikter/Insiktsflik'
import { Registrering, type Registreringslage } from './Registrering'
import { useTaggar } from './Taggblad'

type Flik = 'insikter' | 'vikt' | 'aktivitet' | 'vanor' | 'matt'
const FLIKAR: readonly (readonly [Flik, string])[] = [
  ['insikter', 'Insikter'],
  ['vikt', 'Vikt'],
  ['aktivitet', 'Aktivitet'],
  ['vanor', 'Vanor'],
  ['matt', 'Mått'],
]
type Period = '4v' | '3m' | '1a' | 'allt'

const PERIODER: { varde: Period; text: string; dagar: number | null }[] = [
  { varde: '4v', text: '4 v', dagar: 28 },
  { varde: '3m', text: '3 mån', dagar: 91 },
  { varde: '1a', text: '1 år', dagar: 365 },
  { varde: 'allt', text: 'Allt', dagar: null },
]

export function Utveckling({ db }: { db: StadigDatabas }) {
  // Fliken står i adressen (#/utveckling/aktivitet), så att Idag kan länka direkt dit.
  const undervag = undervagFranHash(useHash())[0]
  const flik: Flik = FLIKAR.some(([f]) => f === undervag) ? (undervag as Flik) : 'insikter'
  return (
    <main className="sida">
      <header className="sidhuvud">
        <h1>Utveckling</h1>
      </header>
      <div className="segment" role="tablist" aria-label="Visa">
        {FLIKAR.map(([varde, text]) => (
          <button key={varde} type="button" role="tab" aria-selected={flik === varde} className="segment-knapp" onClick={() => ersattMed('utveckling', varde)}>
            {text}
          </button>
        ))}
      </div>
      {flik === 'insikter' && <Insiktsflik db={db} />}
      {flik === 'vikt' && <Viktflik db={db} />}
      {flik === 'aktivitet' && <Aktivitetsflik db={db} />}
      {flik === 'vanor' && <Vanflik db={db} />}
      {flik === 'matt' && <Matt db={db} />}
    </main>
  )
}

function Viktflik({ db }: { db: StadigDatabas }) {
  const datum = useIdag()
  const loggar = useFraga(useCallback(() => db.dagslogg.toArray(), [db]))
  const program = useFraga(useCallback(() => db.program.toArray(), [db]))
  const taggar = useTaggar(db)
  const [period, setPeriod] = useState<Period>('4v')
  const [redigera, setRedigera] = useState<Registreringslage | null>(null)
  const [oppenVecka, setOppenVecka] = useState<Datum | null>(null)
  const [senaste, setSenaste] = useState<Andring[] | null>(null)
  const stang = useCallback(() => setRedigera(null), [])
  const kvittoKlart = useCallback(() => setSenaste(null), [])

  const matningar = useMemo(() => viktmatningar(loggar ?? []), [loggar])
  const serie = useMemo(() => trendserie(matningar), [matningar])
  if (!loggar) return null

  const valdPeriod = PERIODER.find((p) => p.varde === period)!
  const forsta = matningar[0]?.datum ?? loggar.map((l) => l.datum).sort()[0] ?? datum
  const fran = valdPeriod.dagar === null ? (forsta < datum ? forsta : laggTillDagar(datum, -27)) : laggTillDagar(datum, 1 - valdPeriod.dagar)

  const trend = trendVid(serie, datum)
  const sju = sjudagarsmedel(matningar, datum)
  const veckoforandring = trendforandring(serie, laggTillDagar(datum, -7), datum)
  const aktivt = program ? aktivtHuvudprogram(program, datum) : null
  const programforandring = aktivt?.startdatum ? trendforandring(serie, aktivt.startdatum, datum) : null

  const loggPerDatum = new Map(loggar.map((l) => [l.datum, l]))
  const veckor: Datum[] = []
  for (let m = veckansMandag(datum); m >= veckansMandag(fran); m = laggTillDagar(m, -7)) veckor.push(m)

  return (
    <>
      <div className="segment segment-litet" role="group" aria-label="Period">
        {PERIODER.map((p) => (
          <button key={p.varde} type="button" aria-pressed={period === p.varde} className="segment-knapp" onClick={() => setPeriod(p.varde)}>
            {p.text}
          </button>
        ))}
      </div>

      {matningar.length === 0 ? (
        <p className="brodtext">Inga vägningar än. Registrera vikten på Idag-sidan, eller importera en dagslogg i inställningarna.</p>
      ) : (
        <Viktgraf matningar={matningar} serie={serie} fran={fran} till={datum} markeringar={taggar ?? []} />
      )}
      <p className="graf-fot">
        <span className="teckenforklaring-punkt" /> vägning <span className="teckenforklaring-linje" /> trend
        {taggar?.some((t) => t.till >= fran && t.fran <= datum) && (
          <>
            <span className="teckenforklaring-markering" /> markerad dag
          </>
        )}
      </p>

      <section className="sektion">
        <div className="grupp">
          <div className="rad siffror">
            <span className="etikett">Trend</span>
            <span>{trend === null ? '–' : `${formateraVikt(trend)} kg`}</span>
          </div>
          <div className="rad siffror">
            <span className="etikett">7-dagarsmedel</span>
            <span>{sju.medel === null ? 'saknas' : `${formateraVikt(sju.medel)} kg, ${matningstext(sju.antal)}`}</span>
          </div>
          <div className="rad siffror">
            <span className="etikett">Senaste veckan</span>
            <span>{veckoforandring === null ? '–' : forandringstext(veckoforandring)}</span>
          </div>
          {aktivt?.startdatum && (
            <div className="rad siffror">
              <span className="etikett">Sedan {aktivt.namn} startade</span>
              <span>{programforandring === null ? '–' : forandringstext(programforandring)}</span>
            </div>
          )}
        </div>
      </section>

      <section className="sektion" aria-labelledby="rubrik-veckor">
        <h2 id="rubrik-veckor" className="sektionsrubrik">
          Vecka för vecka
        </h2>
        <p className="brodtext">Tryck på en vecka för att se och ändra dagarna.</p>
        <ul className="lista">
          {veckor.map((mandag) => {
            const v = veckomedel(matningar, mandag)
            const s = stegmedel(loggar, mandag, laggTillDagar(mandag, 6))
            const oppen = oppenVecka === mandag
            return (
              <li key={mandag}>
                <button type="button" className="listrad" aria-expanded={oppen} onClick={() => setOppenVecka(oppen ? null : mandag)}>
                  <span>Vecka {isoVecka(mandag).vecka}</span>
                  <span className="siffror listrad-varden">
                    <span>{v.medel === null ? 'vikt saknas' : `${formateraVikt(v.medel)} kg (${v.antal})`}</span>
                    <span className="svag">{s.medel === null ? 'steg saknas' : `${formateraHeltal(Math.round(s.medel / 10) * 10)} steg/dag (${s.antal})`}</span>
                  </span>
                </button>
                {oppen && (
                  <ul className="lista dagar">
                    {Array.from({ length: 7 }, (_, i) => laggTillDagar(mandag, i))
                      .filter((d) => d <= datum)
                      .reverse()
                      .map((d) => (
                        <Dagrad key={d} datum={d} logg={loggPerDatum.get(d)} onTryck={() => setRedigera({ sort: 'dag', datum: d })} />
                      ))}
                  </ul>
                )}
              </li>
            )
          })}
        </ul>
        <p className="brodtext">Inom parentes: antal dagar med värde.</p>
      </section>

      {redigera && (
        <Registrering
          db={db}
          lage={redigera}
          onStang={stang}
          onSparad={(a) => {
            setRedigera(null)
            setSenaste(a.length > 0 ? a : null)
          }}
        />
      )}
      {senaste && (
        <Kvitto
          text="Sparat"
          atgard="Ångra"
          onAtgard={() => {
            void angra(db, senaste)
            setSenaste(null)
          }}
          onKlar={kvittoKlart}
        />
      )}
    </>
  )
}

function matningstext(antal: number): string {
  return antal === 1 ? '1 mätning' : `${antal} mätningar`
}

function Dagrad({ datum, logg, onTryck }: { datum: Datum; logg: Dagslogg | undefined; onTryck: () => void }) {
  const steg = logg?.steg ?? null
  return (
    <li>
      <button type="button" className="listrad dagrad" onClick={onTryck}>
        <span>{formateraDatum(datum, 'kort')}</span>
        <span className="siffror listrad-varden-rad">
          <span>{logg?.vikt == null ? '–' : `${formateraVikt(logg.vikt)} kg`}</span>
          <span className="svag">
            {steg === null ? '– steg' : `${logg?.stegStatus === 'uppskattat' ? '≈ ' : ''}${formateraHeltal(steg)} steg`}
          </span>
        </span>
      </button>
    </li>
  )
}
