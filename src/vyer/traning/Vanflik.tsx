/**
 * Utveckling → Vanor (designrunda 2, avsnitt 6): inget stort tal. En rad per vana med veckans punkter
 * och ”3 av 4”. Ett tryck öppnar vanan med fyra veckor som rutnät. Aldrig streaks som nollställs.
 * Lägg till (högst fem aktiva), ändra eller avsluta vanor. Frågan ställs i morgonregistreringen om i går.
 */
import { useCallback, useState, type FormEvent } from 'react'
import { useFraga, useIdag } from '../../app/hooks'
import type { StadigDatabas } from '../../db/databas'
import { uppdateraAlkoholfriaVanor } from '../../db/intag'
import { andraVana, avslutaVana, laggTillVana } from '../../db/traning'
import type { Vana } from '../../db/typer'
import { Blad } from '../../komponenter/Blad'
import { IkonPil } from '../../komponenter/Ikoner'
import { Avsnitt, Lank, Radlank, Status, Statusrad } from '../../komponenter/Byggstenar'
import { Tomt } from '../../komponenter/Tomt'
import { formateraDatum, isoVecka, laggTillDagar, tidpunkt, type Datum } from '../../lib/datum'
import { senasteVeckor } from '../../traning/statistik'
import { aktivaVanor, foreslaKoppling, kanLaggaTillVana, MAX_AKTIVA_VANOR, vanvecka, type Vanpunkt } from '../../traning/vanor'

const ANTAL_VECKOR = 4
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
  const [blad, setBlad] = useState<{ sort: 'ny' } | { sort: 'andra'; vana: Vana } | { sort: 'detalj'; vana: Vana } | null>(null)
  if (!vanor || !reg) return null

  const aktiva = aktivaVanor(vanor, idag)
  const avslutade = vanor.filter((v) => !aktiva.includes(v) && v.aktivFran <= igar).sort((a, b) => (b.aktivTill ?? '').localeCompare(a.aktivTill ?? ''))
  const veckor = senasteVeckor(idag, ANTAL_VECKOR)
  const kanLagga = kanLaggaTillVana(vanor, idag)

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
        <Avsnitt
          id="vanor"
          titel="Den här veckan"
          hoger={
            kanLagga ? (
              <Lank onClick={() => setBlad({ sort: 'ny' })} ikon="plus" ikonForst>
                Vana
              </Lank>
            ) : undefined
          }
        >
          <ul className="lista vanlista">
            {aktiva.map((v) => {
              const vecka = vanvecka(v, reg, veckor[0] ?? idag, igar)
              return (
                <li key={v.id}>
                  <button type="button" className="vanrad-knapp" onClick={() => setBlad({ sort: 'detalj', vana: v })}>
                    <span className="vanrad-namn">{v.namn}</span>
                    <Vanpunkter punkter={vecka.punkter} />
                    <span className="vanrad-antal siffror">{vecka.dagar === 0 ? '–' : `${vecka.ja} av ${vecka.dagar}`}</span>
                    <IkonPil />
                  </button>
                </li>
              )
            })}
          </ul>
          <Vanforklaring />
          {!kanLagga && <p className="fotnot">Högst {MAX_AKTIVA_VANOR} vanor åt gången. Avsluta en för att lägga till en ny.</p>}
        </Avsnitt>
      )}

      {avslutade.length > 0 && (
        <Avsnitt id="avslutade" titel="Avslutade vanor" antal={avslutade.length}>
          <ul className="lista radlista radlista-kort">
            {avslutade.map((v) => (
              <li key={v.id}>
                <Radlank
                  ikon="historik"
                  titel={v.namn}
                  sub={v.aktivTill ? `Avslutad ${formateraDatum(v.aktivTill, 'kort')}` : undefined}
                  pil="hogre"
                  onClick={() => setBlad({ sort: 'detalj', vana: v })}
                />
              </li>
            ))}
          </ul>
        </Avsnitt>
      )}

      {blad?.sort === 'detalj' && (
        <Vandetalj
          vana={blad.vana}
          veckor={veckor}
          punkter={(m) => vanvecka(blad.vana, reg, m, igar)}
          aktiv={aktiva.includes(blad.vana)}
          onAndra={() => setBlad({ sort: 'andra', vana: blad.vana })}
          onStang={() => setBlad(null)}
        />
      )}
      {(blad?.sort === 'ny' || blad?.sort === 'andra') && <Vanblad db={db} idag={idag} igar={igar} lage={blad} onStang={() => setBlad(null)} />}
    </>
  )
}

function Vanforklaring() {
  return (
    <div className="forklaring" aria-hidden="true">
      <span>
        <Vanpunkter punkter={['ja']} /> ja
      </span>
      <span>
        <Vanpunkter punkter={['nej']} /> nej
      </span>
      <span>
        <Vanpunkter punkter={['okant']} /> inte registrerat
      </span>
    </div>
  )
}

/** En vana i detalj: fyra veckor som rutnät, en rad per vecka med veckonummer till vänster. */
function Vandetalj({
  vana,
  veckor,
  punkter,
  aktiv,
  onAndra,
  onStang,
}: {
  vana: Vana
  veckor: readonly Datum[]
  punkter: (mandag: Datum) => ReturnType<typeof vanvecka>
  aktiv: boolean
  onAndra: () => void
  onStang: () => void
}) {
  const rader = veckor.map((m) => ({ mandag: m, vecka: punkter(m) })).filter((r) => r.vecka.dagar > 0 || r.mandag === veckor[0])
  const ja = rader.reduce((n, r) => n + r.vecka.ja, 0)
  const registrerade = rader.reduce((n, r) => n + r.vecka.registrerade, 0)
  const dagar = rader.reduce((n, r) => n + r.vecka.dagar, 0)
  return (
    <Blad rubrik={vana.namn} onStang={onStang}>
      <Statusrad>
        <Status ikon="klar" ton="data">
          {ja} av {dagar} dagar
        </Status>
        {dagar > registrerade && <Status ton="svag">{dagar - registrerade} utan svar</Status>}
        {vana.aktivTill && <Status ton="svag">avslutad {formateraDatum(vana.aktivTill, 'kort')}</Status>}
      </Statusrad>
      <div className="vanrutnat" role="table" aria-label={`${vana.namn}, de senaste ${ANTAL_VECKOR} veckorna`}>
        <div className="vanrutnat-rad vanrutnat-huvud" role="row" aria-hidden="true">
          <span />
          {['M', 'T', 'O', 'T', 'F', 'L', 'S'].map((d, i) => (
            <span key={i}>{d}</span>
          ))}
          <span />
        </div>
        {rader.map(({ mandag, vecka }) => (
          <div key={mandag} className="vanrutnat-rad" role="row">
            <span className="siffror svag" role="rowheader">
              v {isoVecka(mandag).vecka}
            </span>
            <span className="vanrutnat-punkter" role="cell">
              <Vanpunkter punkter={vecka.punkter} />
            </span>
            <span className="siffror vanrutnat-antal" role="cell">
              {vecka.dagar === 0 ? '–' : `${vecka.ja} av ${vecka.dagar}`}
            </span>
          </div>
        ))}
      </div>
      <Vanforklaring />
      <p className="fotnot">Frågan: ”{vana.fraga}” Ett saknat svar räknas aldrig som nej.</p>
      {aktiv && (
        <div className="blad-fot">
          <button type="button" className="knapp knapp-tonal knapp-bred" onClick={onAndra}>
            Ändra vanan
          </button>
        </div>
      )}
    </Blad>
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
