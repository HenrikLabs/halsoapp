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
import { forandringstext, sjudagarsmedel, trendforandring, trendserie, trendVid, veckotabell, viktmatningar } from '../lib/vikt'
import { malviktVid } from '../insikter/band'
import { Avsnitt, Huvudbudskap, Nyckeltal, Status, Statusrad } from '../komponenter/Byggstenar'
import { Ikon } from '../komponenter/Ikoner'
import { Matt } from './Matt'
import { ersattMed, hashForVy, undervagFranHash, useHash } from '../app/navigering'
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
  const start = aktivt?.startdatum ?? matningar[0]?.datum ?? null
  const startforandring = start ? trendforandring(serie, start, datum) : null
  const malvikt = malviktVid(aktivt, datum)
  const imorse = loggar.find((l) => l.datum === datum)?.vikt ?? null

  const loggPerDatum = new Map(loggar.map((l) => [l.datum, l]))
  const mandagar: Datum[] = []
  // Veckor före första vägningen visas inte: de har inget att säga.
  const tidigast = [veckansMandag(fran), matningar[0] ? veckansMandag(matningar[0].datum) : veckansMandag(datum)].sort().at(-1)!
  for (let m = veckansMandag(datum); m >= tidigast; m = laggTillDagar(m, -7)) mandagar.push(m)
  const tabell = veckotabell(matningar, mandagar, datum)

  return (
    <>
      {matningar.length === 0 ? (
        <Huvudbudskap etikett="Trendvikt" ikon="vag" rubrik="Inga vägningar än">
          <p className="kort-text">Registrera vikten på Idag, eller importera en dagslogg i inställningarna. Trenden visas från första vägningen.</p>
        </Huvudbudskap>
      ) : (
        <Huvudbudskap etikett="Trendvikt" ikon="vag" tal={trend === null ? '–' : formateraVikt(trend)} enhet="kg">
          <Statusrad lodrat>
            {veckoforandring !== null && (
              <Status ikon={veckoforandring < 0 ? 'nedat' : 'uppat'} ton="data">
                {forandringstext(veckoforandring)} senaste veckan
              </Status>
            )}
            {startforandring !== null && (
              <Status ton="svag">
                {forandringstext(startforandring)} sedan {aktivt?.startdatum ? `${aktivt.namn} startade` : 'första vägningen'}
              </Status>
            )}
          </Statusrad>
          <div className="segment hb-segment" role="group" aria-label="Period">
            {PERIODER.map((p) => (
              <button key={p.varde} type="button" aria-pressed={period === p.varde} className="segment-knapp" onClick={() => setPeriod(p.varde)}>
                {p.text}
              </button>
            ))}
          </div>
          <Viktgraf
            matningar={matningar}
            serie={serie}
            fran={fran}
            till={datum}
            markeringar={taggar ?? []}
            malband={malvikt !== null && serie.some((p) => p.datum >= fran && p.trend - 2 <= malvikt) ? { lag: malvikt, hog: malvikt } : null}
          />
          <div className="forklaring" aria-hidden="true">
            <span>
              <i className="fk-linje" />
              trend
            </span>
            <span>
              <i className="fk-punkt" />
              vägning
            </span>
            {taggar?.some((t) => t.till >= fran && t.fran <= datum) && (
              <span>
                <i className="fk-markering" />
                markerad dag
              </span>
            )}
          </div>
        </Huvudbudskap>
      )}

      <Nyckeltal
        className="sektion-nara"
        celler={[
          { ikon: 'datumintervall', rubrik: '7-dagarsmedel', varde: sju.medel === null ? null : formateraVikt(sju.medel), enhet: 'kg', etikett: `${sju.antal} vägningar` },
          { ikon: 'morgon', rubrik: 'I morse', varde: imorse === null ? null : formateraVikt(imorse), enhet: 'kg', etikett: imorse === null ? 'ingen vägning i dag' : 'vägning' },
          { ikon: 'mal', rubrik: 'Målvikt', varde: malvikt === null ? null : formateraVikt(malvikt), enhet: 'kg', etikett: malvikt === null ? 'inget mål satt' : 'ditt mål', bred: true, href: hashForVy('installningar', 'mal', 'malvikt') },
        ]}
      />

      {matningar.length > 0 && (
        <Avsnitt id="veckor" titel="Vecka för vecka">
          <div className="kort veckotabell" role="table" aria-label="Vecka för vecka">
            <div className="veckotabell-rad veckotabell-huvud" role="row">
              <span role="columnheader">Vecka</span>
              <span role="columnheader">Medel</span>
              <span role="columnheader">Ändring</span>
              <span role="columnheader">Vägn.</span>
              <span aria-hidden="true" />
            </div>
            {tabell.map((v) => {
              const oppen = oppenVecka === v.mandag
              return (
                <div key={v.mandag} role="rowgroup">
                  <button type="button" role="row" className="veckotabell-rad" aria-expanded={oppen} onClick={() => setOppenVecka(oppen ? null : v.mandag)}>
                    <span role="cell">v {isoVecka(v.mandag).vecka}</span>
                    <span role="cell" className="siffror">
                      {v.medel === null ? '–' : `${formateraVikt(v.medel)} kg`}
                    </span>
                    <span role="cell" className="siffror svag">
                      {v.andring === null ? '–' : forandringstext(v.andring).replace(' kg', '')}
                    </span>
                    <span role="cell" className="siffror svag">
                      {v.antal} av {v.av}
                    </span>
                    <Ikon namn={oppen ? 'uppat_pil' : 'nerat'} />
                  </button>
                  {oppen && (
                    <ul className="lista dagar dagar-i-tabell">
                      {Array.from({ length: 7 }, (_, i) => laggTillDagar(v.mandag, i))
                        .filter((d) => d <= datum)
                        .reverse()
                        .map((d) => (
                          <Dagrad key={d} datum={d} logg={loggPerDatum.get(d)} onTryck={() => setRedigera({ sort: 'dag', datum: d })} />
                        ))}
                    </ul>
                  )}
                </div>
              )
            })}
          </div>
          <p className="fotnot">Tryck på en vecka för att se och ändra dagarna. Steg finns under Aktivitet.</p>
        </Avsnitt>
      )}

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
