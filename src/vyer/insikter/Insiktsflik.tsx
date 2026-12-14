/**
 * Utveckling → Insikter (INSIKTER 6.1, designrunda 2 avsnitt 3.7 och 4.1).
 * Huvudbudskap: takten som stort tal med graf och förväntat band. Nyckeltal: förbränning, följsamhet, prognos.
 * Sedan förslaget, förändringarna som tal och ”Mer” med rader som öppnar ett blad.
 * När datan inte räcker visas när den första takten kommer och vad som samlas in, med mätare.
 */
import { useState } from 'react'
import { useIdag } from '../../app/hooks'
import { hashForVy } from '../../app/navigering'
import type { StadigDatabas } from '../../db/databas'
import type { Forslag } from '../../db/typer'
import { Blad } from '../../komponenter/Blad'
import { Avsnitt, Huvudbudskap, Ikonruta, Matare, Matarblock, Nyckeltal, Radlank, Status, Statusrad, type Nyckeltalscell } from '../../komponenter/Byggstenar'
import type { Ikonnamn } from '../../komponenter/ikondata'
import { Viktgraf } from '../../komponenter/Viktgraf'
import { dagarMellan, formateraDatum, laggTillDagar } from '../../lib/datum'
import { formateraForbranning, formateraKcal, formateraVikt } from '../../lib/tal'
import { aktivtForslag } from '../../insikter/forslag'
import { byggsUpp, datakvalitetstext, medTecken, PLANJAMFORELSE_TEXT, senasteMilstolpar, taktkort, type Insikter } from '../../insikter/insikter'
import type { Insamlingsrad } from '../../insikter/insamling'
import type { Observation } from '../../insikter/observationer'
import { TAKT_MIN_SPANN_DAGAR } from '../../insikter/konstanter'
import { ankartext, forbranningskort, forbranningstext, platatext, svarstext, taktintervalltext, utvarderingskort } from '../../insikter/texter'
import { useAngra } from '../vecka/stod'
import { useTaggar } from '../Taggblad'
import { Forandringslista } from './Forandringar'
import { Forslagskort } from './Forslagskort'
import { useInsikter } from './stod'

type Period = '4v' | '3m'
const PERIODER: { varde: Period; text: string; dagar: number }[] = [
  { varde: '4v', text: '4 veckor', dagar: 28 },
  { varde: '3m', text: '3 månader', dagar: 91 },
]

type Bladval = 'utvardering' | 'milstolpar' | 'underlag' | 'historik' | 'rakna'

const INSAMLING_IKON: Record<Insamlingsrad['id'], Ikonnamn> = {
  takt: 'nedat',
  forbranning: 'forbranning',
  band: 'jamfor',
  prognos: 'kalender',
  observationer: 'jamfor',
  plata: 'info',
  milstolpe: 'milstolpe',
}

export function Insiktsflik({ db }: { db: StadigDatabas }) {
  const idag = useIdag()
  const lage = useInsikter(db, idag)
  const taggar = useTaggar(db)
  const { visa, kvitto } = useAngra(db)
  const [period, setPeriod] = useState<Period>('4v')
  const [blad, setBlad] = useState<Bladval | null>(null)
  if (!lage) return null
  const { insikter: i, forslag, handelser } = lage

  const aktivt = aktivtForslag(forslag, idag)
  const utvarderad = forslag.filter((f) => f.utvardering !== null).sort((a, b) => (b.utvardering?.datum ?? '').localeCompare(a.utvardering?.datum ?? ''))[0]
  const historik = forslag.filter((f) => f.status !== 'aktivt' && f.status !== 'paminn').sort((a, b) => b.datum.localeCompare(a.datum)).slice(0, 10)
  // Senaste av varje sort (milstolparna kommer senaste först).
  const milstolpar = senasteMilstolpar(i).filter((m, n, a) => a.findIndex((x) => x.sort === m.sort) === n)
  const bygger = byggsUpp(i)
  const plata = platatext(i.plata)

  const dagar = PERIODER.find((p) => p.varde === period)?.dagar ?? 28
  const fran = laggTillDagar(idag, 1 - dagar)
  const sistaBand = i.band.at(-1)?.datum
  const till = sistaBand && sistaBand > idag ? sistaBand : idag
  const synligTrend = i.serieAlla.filter((p) => p.datum >= fran).map((p) => p.trend)
  const malband = i.stabilisering
    ? { lag: i.stabilisering.lag, hog: i.stabilisering.hog }
    : i.malvikt !== null && synligTrend.length > 0 && i.malvikt >= Math.min(...synligTrend) - 2
      ? { lag: i.malvikt, hog: i.malvikt }
      : null
  const harPrognos = i.band.some((b) => b.prognos && b.datum >= fran)

  const graf =
    i.allaMatningar.length > 0 ? (
      <>
        <div className="segment hb-segment" role="group" aria-label="Period">
          {PERIODER.map((p) => (
            <button key={p.varde} type="button" aria-pressed={period === p.varde} className="segment-knapp" onClick={() => setPeriod(p.varde)}>
              {p.text}
            </button>
          ))}
        </div>
        <Viktgraf
          matningar={i.allaMatningar}
          serie={i.serieAlla}
          fran={fran}
          till={till}
          markeringar={taggar ?? []}
          band={i.band}
          malband={malband}
          handelser={handelser.map((h) => ({ datum: h.datum, text: h.text }))}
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
          {i.band.length > 0 && (
            <span>
              <i className="fk-band" />
              förväntat med planen
            </span>
          )}
          {harPrognos && (
            <span>
              <i className="fk-prognos" />
              prognos
            </span>
          )}
          {malband && <span>prickat = {i.stabilisering ? 'stabiliseringsband' : 'målvikt'}</span>}
          {handelser.some((h) => h.datum >= fran) && <span>streck överst = ändrad plan</span>}
        </div>
      </>
    ) : null

  const insamlingsrad = (id: Insamlingsrad['id']) => i.insamling.find((r) => r.id === id && !r.klar)
  const taktRad = insamlingsrad('takt')
  const prognosRad = insamlingsrad('prognos')

  // Rutorna under takten (designrunda 4). Förbränningen avrundas till närmaste 50 kcal.
  const nyckeltal: Nyckeltalscell[] = [
    i.forbranning
      ? { ikon: 'forbranning', rubrik: 'Förbränning', varde: `≈ ${formateraForbranning(i.forbranning.kcal)}`, etikett: i.forbranning.kalla === 'start' ? 'kcal per dag, startvärde' : 'kcal per dag' }
      : { ikon: 'forbranning', rubrik: 'Förbränning', varde: null, etikett: 'samlas in' },
    {
      ikon: 'foljsamhet',
      rubrik: 'Följsamhet',
      varde: i.foljsamhet.andel === null ? null : `${Math.round(i.foljsamhet.andel * 100)}`,
      enhet: '%',
      etikett: i.foljsamhet.andel === null ? 'samlas in' : 'senaste 3 veckorna',
    },
  ]
  if (i.prognos?.sort === 'visas')
    nyckeltal.push({ ikon: 'kalender', rubrik: 'Prognos', varde: formateraVikt(i.prognos.delmal), enhet: 'kg', bredvid: `troligen ${i.prognos.period}`, etikett: 'med samma takt som nu', bred: true })
  else if (i.programtyp === 'viktnedgang')
    nyckeltal.push({ ikon: 'kalender', rubrik: 'Prognos', varde: null, etikett: prognosRad?.nar ? `visas ${prognosRad.nar.replace(/^visas /, '')}` : 'väntar på data', bred: true })
  else if (i.malvikt !== null) nyckeltal.push({ ikon: 'mal', rubrik: 'Målvikt', varde: formateraVikt(i.malvikt), enhet: 'kg', etikett: 'ditt mål', bred: true, href: hashForVy('installningar', 'mal', 'malvikt') })

  return (
    <>
      {bygger ? (
        <Huvudbudskap etikett="Takt" ikon="takt" rubrik={taktRad?.nar ? (taktRad.nar.startsWith('när') ? `Första takten visas ${taktRad.nar}` : `Första takten ${taktRad.nar}`) : 'Takten räknas snart'}>
          {taktRad?.matare && (
            <Matarblock
              vanster={
                <>
                  <b>{taktRad.matare.antal}</b> av {taktRad.matare.av} vägningar
                </>
              }
              hoger={!i.takt.ok && i.takt.forsta ? `dag ${Math.min(TAKT_MIN_SPANN_DAGAR, dagarMellan(i.takt.forsta, idag) + 1)} av ${TAKT_MIN_SPANN_DAGAR}` : undefined}
              fyll={taktRad.matare.antal}
              max={taktRad.matare.av}
              etikett={taktRad.framsteg}
            />
          )}
          {graf}
        </Huvudbudskap>
      ) : i.takt.ok ? (
        <Huvudbudskap etikett="Takt, senaste 3 veckorna" ikon="takt" tal={medTecken(i.takt.kgPerVecka)} enhet="kg per vecka">
          <Statusrad lodrat>
            {i.stabilisering ? (
              <Status ikon="info">{i.status}</Status>
            ) : (
              i.planjamforelse && (
                <Status ikon={i.planjamforelse === 'i_linje' ? 'klar' : 'info'} ton={i.planjamforelse === 'i_linje' ? 'data' : 'normal'}>
                  {PLANJAMFORELSE_TEXT[i.planjamforelse].replace(/^./, (c) => c.toUpperCase())}
                </Status>
              )
            )}
            <Status ton="svag">{taktintervalltext(i.takt)}</Status>
          </Statusrad>
          {graf}
        </Huvudbudskap>
      ) : (
        <Huvudbudskap etikett="Stabilisering" ikon="takt" rubrik={i.status}>
          {graf}
        </Huvudbudskap>
      )}

      <Nyckeltal celler={nyckeltal} className="sektion-nara" />

      {(plata || i.naraGolvet) && (
        <div className="sektion brodtext insikt-noter">
          {plata && <p>{plata}</p>}
          {i.naraGolvet && (
            <p>Energimålet har legat nära golvet på {formateraKcal(lage.installningar.golvKcal)} kcal i minst fyra veckor. Förslag går aldrig under golvet.</p>
          )}
        </div>
      )}

      {aktivt && (
        <Avsnitt id="forslag" titel="Förslag" antal={1}>
          <Forslagskort db={db} forslag={aktivt} idag={idag} onKvitto={visa} />
        </Avsnitt>
      )}

      {i.observationer.length > 0 && <Forandringar observationer={i.observationer} />}

      {bygger && <Samlas rader={i.insamling.filter((r) => !r.klar)} />}

      <Avsnitt id="mer" titel="Mer">
        <ul className="lista kort radlista">
          {utvarderad?.utvardering && (
            <li>
              <Radlank
                ikon="historik"
                titel={utvarderad.rubrik}
                sub={[formateraDatum(utvarderad.utvardering.datum, 'kort'), utvarderingskort(utvarderad)].filter(Boolean).join(' · ')}
                onClick={() => setBlad('utvardering')}
              />
            </li>
          )}
          {milstolpar.length > 0 && (
            <li>
              <Radlank
                ikon="milstolpe"
                titel="Milstolpar"
                sub={`Senast: ${milstolpar[0]!.text.replace(/\.$/, '')}, ${formateraDatum(milstolpar[0]!.datum, 'kort')}`}
                varde={milstolpar.length}
                onClick={() => setBlad('milstolpar')}
              />
            </li>
          )}
          {!bygger && (
            <li>
              <Radlank
                ikon="underlag"
                titel="Underlag"
                sub={`${i.datakvalitet.vagningar} av 21 dagar med vikt, ${i.datakvalitet.kompletta} kompletta`}
                onClick={() => setBlad('underlag')}
              />
            </li>
          )}
          {historik.length > 0 && (
            <li>
              <Radlank ikon="forslag" titel="Tidigare förslag" varde={historik.length} onClick={() => setBlad('historik')} />
            </li>
          )}
          <li>
            <Radlank ikon="rakna" titel="Så räknas detta" onClick={() => setBlad('rakna')} />
          </li>
        </ul>
      </Avsnitt>

      {blad === 'utvardering' && utvarderad?.utvardering && (
        <Blad rubrik="Senaste ändringen" onStang={() => setBlad(null)}>
          <p className="brodtext">
            <strong>{utvarderad.rubrik}</strong>
            <br />
            {formateraDatum(utvarderad.datum, 'medAr')}
          </p>
          <p className="brodtext">{utvarderad.utvardering.text}</p>
        </Blad>
      )}
      {blad === 'milstolpar' && (
        <Blad rubrik="Milstolpar" onStang={() => setBlad(null)}>
          <ul className="lista">
            {milstolpar.map((m) => (
              <li key={m.id} className="rad">
                <span>{m.text}</span>
                <span className="etikett">{formateraDatum(m.datum, 'kort')}</span>
              </li>
            ))}
          </ul>
        </Blad>
      )}
      {blad === 'underlag' && <Underlag i={i} onStang={() => setBlad(null)} />}
      {blad === 'historik' && <Historik forslag={historik} onStang={() => setBlad(null)} />}
      {blad === 'rakna' && <SaRaknasDetta i={i} onStang={() => setBlad(null)} />}
      {kvitto}
    </>
  )
}

/** Förändringar: förut → nu med två staplar per rad (14 dagar mot 14 dagar före). */
function Forandringar({ observationer }: { observationer: readonly Observation[] }) {
  return (
    <Avsnitt id="forandringar" titel="Förändringar" under="Senaste 14 dagarna mot de 14 dagarna före">
      <Forandringslista observationer={observationer} />
    </Avsnitt>
  )
}

/** Samlas in: varje insikt med en tunn mätare och ungefär när den kommer. */
function Samlas({ rader }: { rader: readonly Insamlingsrad[] }) {
  if (rader.length === 0) return null
  return (
    <Avsnitt id="samlas" titel="Samlas in" under="Varje insikt visas när det finns tillräckligt med data.">
      <ul className="lista kort insamlingslista">
        {rader.map((r) => (
          <li key={r.id} className="insamling">
            <Ikonruta namn={INSAMLING_IKON[r.id]} />
            <div className="insamling-text">
              <div className="insamling-huvud">
                <span>{r.namn}</span>
                {r.nar && <span className="svag">{r.nar}</span>}
              </div>
              {r.matare && <Matare tunn fyll={r.matare.antal} max={r.matare.av} />}
              <small>{r.framsteg}</small>
              {r.tips && <small>{r.tips}</small>}
            </div>
          </li>
        ))}
      </ul>
    </Avsnitt>
  )
}

function Underlag({ i, onStang }: { i: Insikter; onStang: () => void }) {
  const d = i.datakvalitet
  return (
    <Blad rubrik="Underlag" onStang={onStang}>
      <Matarblock
        vanster={
          <>
            <b>{d.vagningar}</b> av 21 dagar med vikt
          </>
        }
        fyll={d.vagningar}
        max={21}
      />
      <Matarblock
        vanster={
          <>
            <b>{d.kompletta}</b> av 21 kompletta dagar
          </>
        }
        fyll={d.kompletta}
        max={21}
      />
      <div className="grupp blad-grupp">
        <div className="rad siffror">
          <span className="etikett">Takt</span>
          <span>{i.takt.ok ? taktkort(i.takt) : `${i.takt.vagningar} av 10 vägningar`}</span>
        </div>
        <div className="rad siffror">
          <span className="etikett">Förbränning (uppskattad)</span>
          <span>{i.forbranning ? forbranningskort(i.forbranning) : 'samlas in'}</span>
        </div>
        {i.kcalMal && i.forvantadTakt !== null && (
          <div className="rad siffror">
            <span className="etikett">Väntad takt med energimålet</span>
            <span>≈ {medTecken(i.forvantadTakt)} kg/vecka</span>
          </div>
        )}
        <div className="rad siffror">
          <span className="etikett">Följsamhet, 21 dagar</span>
          <span>{i.foljsamhet.andel === null ? 'inte känd' : `${Math.round(i.foljsamhet.andel * 100)} %`}</span>
        </div>
        {i.malvikt !== null && (
          <div className="rad siffror">
            <span className="etikett">Målvikt</span>
            <span>{formateraVikt(i.malvikt)} kg</span>
          </div>
        )}
      </div>
      {i.forbranning && <p className="fotnot">{forbranningstext(i.forbranning)}</p>}
      <p className="fotnot">{datakvalitetstext(d)}</p>
    </Blad>
  )
}

function Historik({ forslag, onStang }: { forslag: readonly Forslag[]; onStang: () => void }) {
  return (
    <Blad rubrik="Tidigare förslag" onStang={onStang}>
      <ul className="lista">
        {forslag.map((f) => (
          <li key={f.id} className="listrad">
            <div className="rad">
              <span>{f.rubrik}</span>
              <span className="etikett">{svarstext(f)}</span>
            </div>
            <p className="fotnot">
              {formateraDatum(f.datum, 'kort')}
              {f.utvardering ? ` · ${f.utvardering.text}` : ''}
            </p>
          </li>
        ))}
      </ul>
    </Blad>
  )
}

function SaRaknasDetta({ i, onStang }: { i: Insikter; onStang: () => void }) {
  const ankare = ankartext(i)
  return (
    <Blad rubrik="Så räknas detta" onStang={onStang}>
      <div className="brodtext blad-text">
        <p>
          <strong>Takt:</strong> lutningen på trendvikten de senaste 21 dagarna. Intervallet visar var takten troligen ligger. Det kräver minst 10 vägningar under minst
          14 dagar.
        </p>
        <p>
          <strong>Förbränning:</strong> snittintaget på dagar med komplett intag, justerat för hur vikten har ändrats (7 700 kcal per kg), under 28 dagar. I början
          används en uppskattning från kön, ålder, längd, vikt och steg. De första 14 dagarna efter en programstart eller en stor ändring av energimålet räknas bort,
          eftersom vätska då påverkar vikten. Uppskattningen ändras högst 150 kcal per vecka.
        </p>
        <p>
          <strong>Förväntat band:</strong> vart vikten borde gå med energimålet och förbränningen. Bandet blir bredare ju osäkrare underlaget är. {ankare}
        </p>
        <p>
          <strong>Platå:</strong> när takten inte går att skilja från noll i minst 7 dagar. Med svag data står det ”osäkert underlag” i stället.
        </p>
        <p>
          <strong>Förslag:</strong> högst ett nytt förslag var 14:e dag, och bara i söndagsgenomgången. Energimålet går aldrig under golvet, sänks aldrig när takten
          redan är över 1 % av kroppsvikten per vecka, och proteinmålet ändras aldrig. Du bestämmer alltid själv.
        </p>
        <p>Dagar som är markerade som sjuk, resa eller liknande räknas bort. Appen ger inga medicinska råd.</p>
      </div>
    </Blad>
  )
}
