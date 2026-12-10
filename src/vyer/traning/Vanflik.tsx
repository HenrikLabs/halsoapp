/**
 * Utveckling → Vanor: ”5 av 7 dagar” med sju punkter per vecka, aldrig streaks som nollställs.
 * Lägg till (högst fem aktiva), ändra eller avsluta vanor. Frågan ställs i morgonregistreringen om i går.
 */
import { useCallback, useState, type FormEvent } from 'react'
import { useFraga, useIdag } from '../../app/hooks'
import type { StadigDatabas } from '../../db/databas'
import { uppdateraAlkoholfriaVanor } from '../../db/intag'
import { andraVana, avslutaVana, laggTillVana } from '../../db/traning'
import type { Vana } from '../../db/typer'
import { Blad } from '../../komponenter/Blad'
import { IkonPil, IkonPlus } from '../../komponenter/Ikoner'
import { Tomt } from '../../komponenter/Tomt'
import { formateraDatum, isoVecka, laggTillDagar, tidpunkt, type Datum } from '../../lib/datum'
import { senasteVeckor } from '../../traning/statistik'
import { aktivaVanor, foreslaKoppling, kanLaggaTillVana, MAX_AKTIVA_VANOR, vantext, vanvecka, type Vanpunkt } from '../../traning/vanor'

const ANTAL_VECKOR = 6
const DAGNAMN = ['måndag', 'tisdag', 'onsdag', 'torsdag', 'fredag', 'lördag', 'söndag']
const PUNKTTEXT: Record<Vanpunkt, string> = { ja: 'ja', nej: 'nej', okant: 'inte registrerat', utanfor: 'ingen dag' }

export function Vanpunkter({ punkter }: { punkter: readonly Vanpunkt[] }) {
  return (
    <span className="vanpunkter" role="img" aria-label={punkter.map((p, i) => `${DAGNAMN[i]} ${PUNKTTEXT[p]}`).join(', ')}>
      {punkter.map((p, i) => (
        <svg key={i} className={`vanpunkt vanpunkt-${p}`} viewBox="0 0 12 12" aria-hidden="true">
          {p === 'ja' && <circle cx="6" cy="6" r="5" fill="currentColor" />}
          {p === 'nej' && <circle cx="6" cy="6" r="4.25" fill="none" stroke="currentColor" strokeWidth="1.5" />}
          {p === 'okant' && <circle cx="6" cy="6" r="4.25" fill="none" stroke="currentColor" strokeWidth="1.25" strokeDasharray="2 2" />}
          {p === 'utanfor' && <path d="M3 6h6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />}
        </svg>
      ))}
    </span>
  )
}

export function Vanflik({ db }: { db: StadigDatabas }) {
  const idag = useIdag()
  const igar = laggTillDagar(idag, -1)
  const vanor = useFraga(useCallback(() => db.vana.toArray(), [db]))
  const reg = useFraga(useCallback(() => db.vanregistrering.toArray(), [db]))
  const [blad, setBlad] = useState<{ sort: 'ny' } | { sort: 'andra'; vana: Vana } | null>(null)
  if (!vanor || !reg) return null

  const aktiva = aktivaVanor(vanor, idag)
  const avslutade = vanor.filter((v) => !aktiva.includes(v) && v.aktivFran <= igar).sort((a, b) => (b.aktivTill ?? '').localeCompare(a.aktivTill ?? ''))
  const veckor = senasteVeckor(idag, ANTAL_VECKOR)
  // Veckorna bakåt: bara vanor som har minst en vecka med dagar att visa.
  const historik = [...aktiva, ...avslutade].filter((v) => veckor.slice(1).some((m) => vanvecka(v, reg, m, igar).dagar > 0))

  return (
    <>
      {aktiva.length === 0 ? (
        <Tomt
          rubrik="Inga vanor än"
          ikon="bock"
          handling={
            <button type="button" className="knapp knapp-primar" onClick={() => setBlad({ sort: 'ny' })}>
              Lägg till vana
            </button>
          }
        >
          Välj några få vanor, till exempel en alkoholfri dag eller en promenad efter middagen. Varje morgon får du en ja/nej-fråga om i går.
        </Tomt>
      ) : (
        <section className="sektion" aria-labelledby="rubrik-vanor">
          <h2 id="rubrik-vanor" className="sektionsrubrik">
            Den här veckan
          </h2>
          <ul className="lista">
            {aktiva.map((v) => {
              const vecka = vanvecka(v, reg, veckor[0] ?? idag, igar)
              return (
                <li key={v.id}>
                  <button type="button" className="vanrad listrad" onClick={() => setBlad({ sort: 'andra', vana: v })}>
                    <span className="radtext">
                      {v.namn}
                      <small className="siffror">{vantext(vecka)}</small>
                    </span>
                    <Vanpunkter punkter={vecka.punkter} />
                  </button>
                </li>
              )
            })}
          </ul>
          {kanLaggaTillVana(vanor, idag) ? (
            <button type="button" className="knapp knapp-tonal aktivitetsknapp" onClick={() => setBlad({ sort: 'ny' })}>
              <IkonPlus /> Vana
            </button>
          ) : (
            <p className="brodtext svag">Högst {MAX_AKTIVA_VANOR} vanor åt gången. Avsluta en för att lägga till en ny.</p>
          )}
        </section>
      )}

      {historik.length > 0 && (
        <section className="sektion" aria-labelledby="rubrik-vanveckor">
          <h2 id="rubrik-vanveckor" className="sektionsrubrik">
            Veckorna bakåt
          </h2>
          {historik.map((v) => (
            <div key={v.id} className="vanhistorik">
              <p className="brodtext">
                {v.namn}
                {v.aktivTill && <span className="svag"> · avslutad {formateraDatum(v.aktivTill, 'kort')}</span>}
              </p>
              <ul className="lista">
                {veckor.slice(1).map((m) => {
                  const vecka = vanvecka(v, reg, m, igar)
                  if (vecka.dagar === 0) return null
                  return (
                    <li key={m} className="vanrad">
                      <span className="radtext siffror">
                        Vecka {isoVecka(m).vecka}
                        <small>{vantext(vecka)}</small>
                      </span>
                      <Vanpunkter punkter={vecka.punkter} />
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </section>
      )}

      {blad && <Vanblad db={db} idag={idag} igar={igar} lage={blad} onStang={() => setBlad(null)} />}
    </>
  )
}

function Vanblad({
  db,
  idag,
  igar,
  lage,
  onStang,
}: {
  db: StadigDatabas
  idag: Datum
  igar: Datum
  lage: { sort: 'ny' } | { sort: 'andra'; vana: Vana }
  onStang: () => void
}) {
  const vana = lage.sort === 'andra' ? lage.vana : null
  const [namn, setNamn] = useState(vana?.namn ?? '')
  const [fraga, setFraga] = useState(vana?.fraga ?? '')
  const [fel, setFel] = useState<string | null>(null)
  const [avsluta, setAvsluta] = useState(false)
  // null = följ förslaget utifrån namnet (”alkohol” i namnet ger på).
  const [koppla, setKoppla] = useState<boolean | null>(vana ? vana.koppling === 'alkoholfri' : null)
  const foreslagen = foreslaKoppling(namn, fraga) === 'alkoholfri'
  const kopplad = koppla ?? foreslagen
  const visaKoppling = kopplad || foreslagen || vana?.koppling === 'alkoholfri'

  async function spara(e: FormEvent) {
    e.preventDefault()
    if (!namn.trim()) return setFel('Skriv vanans namn.')
    const text = fraga.trim() || `${namn.trim()}?`
    if (vana) {
      await andraVana(db, vana.id, namn.trim(), text, tidpunkt(), kopplad ? 'alkoholfri' : null)
      if (kopplad && vana.koppling !== 'alkoholfri') {
        // Dagar som redan har alkohol registrerad får Nej direkt.
        const dagar = (await db.extra.toArray()).filter((x) => x.sort === 'alkohol').map((x) => x.datum)
        await uppdateraAlkoholfriaVanor(db, dagar)
      }
      return onStang()
    }
    const resultat = await laggTillVana(db, namn.trim(), text, idag, tidpunkt(), kopplad ? 'alkoholfri' : null)
    if (resultat) return setFel(resultat)
    onStang()
  }

  return (
    <Blad rubrik={vana ? vana.namn : 'Ny vana'} onStang={onStang}>
      <form onSubmit={(e) => void spara(e)} noValidate>
        <label className="falt">
          <span className="falt-etikett">Namn</span>
          <input className="inmatning" value={namn} placeholder="T.ex. Alkoholfri dag" onChange={(e) => setNamn(e.target.value)} />
        </label>
        <label className="falt">
          <span className="falt-etikett">Frågan i morgonregistreringen (om i går)</span>
          <input className="inmatning" value={fraga} placeholder={namn.trim() ? `${namn.trim()}?` : 'T.ex. Alkoholfri dag?'} onChange={(e) => setFraga(e.target.value)} />
        </label>
        {visaKoppling && (
          <label className="kryss">
            <input type="checkbox" checked={kopplad} onChange={(e) => setKoppla(e.target.checked)} />
            <span>
              Räkna från alkoholregistreringen
              <small className="falt-hjalp" style={{ display: 'block' }}>
                Dagar med registrerad alkohol får Nej automatiskt. Andra dagar frågar appen som vanligt.
              </small>
            </span>
          </label>
        )}
        {!vana && <p className="falt-hjalp">Första frågan kommer i morgon och gäller i dag. Ett saknat svar räknas aldrig som nej.</p>}
        {fel && (
          <p className="felmeddelande" role="alert">
            {fel}
          </p>
        )}
        {vana && (
          <div className="knapprad">
            {avsluta ? (
              <button
                type="button"
                className="knapp knapp-fara"
                onClick={() => void avslutaVana(db, vana.id, idag, igar).then(onStang)}
              >
                Avsluta – historiken finns kvar
              </button>
            ) : (
              <button type="button" className="knapp knapp-text knapp-fara-text" onClick={() => setAvsluta(true)}>
                Avsluta vanan <IkonPil />
              </button>
            )}
          </div>
        )}
        <div className="blad-fot">
          <button type="submit" className="knapp knapp-primar knapp-bred">
            Spara
          </button>
        </div>
      </form>
    </Blad>
  )
}
