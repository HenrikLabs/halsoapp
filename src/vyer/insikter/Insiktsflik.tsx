/**
 * Utveckling → Insikter (INSIKTER 6.1). Status, graf med förväntat band, aktivt förslag,
 * utvärdering, observationer, prognos, förbränning, datakvalitet, milstolpar och historik.
 * När datan inte räcker visas vad som samlas in och ungefär när varje insikt blir tillgänglig.
 */
import { useState } from 'react'
import { useIdag } from '../../app/hooks'
import type { StadigDatabas } from '../../db/databas'
import type { Forslag } from '../../db/typer'
import { Viktgraf } from '../../komponenter/Viktgraf'
import { formateraDatum, laggTillDagar } from '../../lib/datum'
import { formateraKcal, formateraVikt } from '../../lib/tal'
import { aktivtForslag } from '../../insikter/forslag'
import { byggsUpp, datakvalitetstext, medTecken, senasteMilstolpar, taktkort, type Insikter } from '../../insikter/insikter'
import type { Insamlingsrad } from '../../insikter/insamling'
import { ankartext, forbranningskort, forbranningstext, platatext } from '../../insikter/texter'
import { useAngra } from '../vecka/stod'
import { useTaggar } from '../Taggblad'
import { Forslagskort, svarstext } from './Forslagskort'
import { useInsikter } from './stod'

type Period = '4v' | '3m'
const PERIODER: { varde: Period; text: string; dagar: number }[] = [
  { varde: '4v', text: '4 v', dagar: 28 },
  { varde: '3m', text: '3 mån', dagar: 91 },
]

export function Insiktsflik({ db }: { db: StadigDatabas }) {
  const idag = useIdag()
  const lage = useInsikter(db, idag)
  const taggar = useTaggar(db)
  const { visa, kvitto } = useAngra(db)
  const [period, setPeriod] = useState<Period>('4v')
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

  return (
    <>
      <section className="sektion" aria-labelledby="rubrik-status">
        <h2 id="rubrik-status" className="sektionsrubrik">
          {bygger ? 'Insikterna byggs upp' : 'Läget'}
        </h2>
        {bygger ? (
          <>
            <p className="brodtext">Det här samlas in just nu. Varje insikt visas när det finns tillräckligt med data.</p>
            <Insamling rader={i.insamling} />
          </>
        ) : (
          <>
            <p className="insikt-status">{i.status}</p>
            {plata && <p className="brodtext">{plata}</p>}
            {i.naraGolvet && (
              <p className="brodtext">
                Energimålet har legat nära golvet på {formateraKcal(lage.installningar.golvKcal)} kcal i minst fyra veckor. Förslag går aldrig under golvet.
              </p>
            )}
          </>
        )}
      </section>

      {i.allaMatningar.length > 0 && (
        <section className="sektion" aria-label="Viktgraf med förväntat band">
          <div className="segment segment-litet" role="group" aria-label="Period">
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
          <p className="graf-fot">
            <span className="teckenforklaring-punkt" /> vägning <span className="teckenforklaring-linje" /> trend
            {i.band.length > 0 && (
              <>
                <span className="teckenforklaring-band" /> förväntat (streckat = prognos)
              </>
            )}
            {malband && <> · prickat = {i.stabilisering ? 'stabiliseringsband' : 'målvikt'}</>}
            {handelser.some((h) => h.datum >= fran) && <> · streck överst = ändrad plan</>}
          </p>
        </section>
      )}

      {aktivt && (
        <section className="sektion" aria-labelledby="rubrik-forslag">
          <h2 id="rubrik-forslag" className="sektionsrubrik">
            Förslag
          </h2>
          <Forslagskort db={db} forslag={aktivt} idag={idag} onKvitto={visa} />
        </section>
      )}

      {utvarderad?.utvardering && (
        <section className="sektion" aria-labelledby="rubrik-utvardering">
          <h2 id="rubrik-utvardering" className="sektionsrubrik">
            Uppföljning av en ändring
          </h2>
          <p className="brodtext">{utvarderad.utvardering.text}</p>
        </section>
      )}

      {i.observationer.length > 0 && (
        <section className="sektion" aria-labelledby="rubrik-observationer">
          <h2 id="rubrik-observationer" className="sektionsrubrik">
            Senaste två veckorna
          </h2>
          <ul className="lista">
            {i.observationer.map((o) => (
              <li key={o.id} className="listrad">
                {o.text}
              </li>
            ))}
          </ul>
          <p className="graf-fot">Jämfört med de två veckorna före. Bara skillnader som är tydliga visas.</p>
        </section>
      )}

      {i.prognos && (
        <section className="sektion" aria-labelledby="rubrik-prognos">
          <h2 id="rubrik-prognos" className="sektionsrubrik">
            Prognos
          </h2>
          <p className="brodtext">{i.prognos.text}</p>
          {i.prognos.sort === 'visas' && <p className="graf-fot">Prognos – bygger på takten de senaste tre veckorna och kan ändras.</p>}
        </section>
      )}

      <section className="sektion" aria-labelledby="rubrik-siffror">
        <h2 id="rubrik-siffror" className="sektionsrubrik">
          Siffrorna
        </h2>
        <div className="grupp">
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
        {i.forbranning && <p className="graf-fot">{forbranningstext(i.forbranning)}</p>}
        <p className="graf-fot">{datakvalitetstext(i.datakvalitet)}</p>
      </section>

      {milstolpar.length > 0 && (
        <section className="sektion" aria-labelledby="rubrik-milstolpar">
          <h2 id="rubrik-milstolpar" className="sektionsrubrik">
            Milstolpar
          </h2>
          <ul className="lista">
            {milstolpar.map((m) => (
              <li key={m.id} className="rad">
                <span>{m.text}</span>
                <span className="etikett">{formateraDatum(m.datum, 'kort')}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {historik.length > 0 && <Historik forslag={historik} />}

      <SaRaknasDetta i={i} />
      {kvitto}
    </>
  )
}

function Insamling({ rader }: { rader: readonly Insamlingsrad[] }) {
  return (
    <ul className="lista">
      {rader.map((r) => (
        <li key={r.id} className="listrad insamlingsrad">
          <div className="rad">
            <span>{r.namn}</span>
            <span className="etikett siffror">{r.klar ? 'klar' : r.framsteg}</span>
          </div>
          {!r.klar && (r.nar || r.tips) && (
            <p className="graf-fot">
              {r.nar && <>Tillgänglig {r.nar}. </>}
              {r.tips}
            </p>
          )}
        </li>
      ))}
    </ul>
  )
}

function Historik({ forslag }: { forslag: readonly Forslag[] }) {
  return (
    <section className="sektion" aria-labelledby="rubrik-historik">
      <h2 id="rubrik-historik" className="sektionsrubrik">
        Tidigare förslag
      </h2>
      <ul className="lista">
        {forslag.map((f) => (
          <li key={f.id} className="listrad">
            <div className="rad">
              <span>{f.rubrik}</span>
              <span className="etikett">{svarstext(f)}</span>
            </div>
            <p className="graf-fot">
              {formateraDatum(f.datum, 'kort')}
              {f.utvardering ? ` · ${f.utvardering.text}` : ''}
            </p>
          </li>
        ))}
      </ul>
    </section>
  )
}

function SaRaknasDetta({ i }: { i: Insikter }) {
  const ankare = ankartext(i)
  return (
    <section className="sektion">
      <details className="utfallbar">
        <summary>Så räknas detta</summary>
        <div className="brodtext">
          <p>
            <strong>Takt:</strong> lutningen på trendvikten de senaste 21 dagarna. Intervallet visar var takten troligen ligger. Det kräver minst 10 vägningar under
            minst 14 dagar.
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
      </details>
    </section>
  )
}
