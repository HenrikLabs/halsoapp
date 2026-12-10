/** Inställningar → Mat: kylhållbarhet, matsal, veckomall och standardmåltider. */
import { useCallback, useState } from 'react'
import { useFraga } from '../../app/hooks'
import { gaTill } from '../../app/navigering'
import type { StadigDatabas } from '../../db/databas'
import { arkiveraStandardmaltid, lasVeckomall, sparaProfilfalt, sparaStandardmaltid, sparaVeckomall } from '../../db/mat'
import { standardprofil } from '../../db/standard'
import type { Maltidstyp, Naring, Profil, Standardmaltid } from '../../db/typer'
import { Blad } from '../../komponenter/Blad'
import { IkonPlus, IkonTillbaka } from '../../komponenter/Ikoner'
import { Val } from '../../komponenter/Val'
import { tidpunkt } from '../../lib/datum'
import { formateraKcal, formateraProtein } from '../../lib/tal'
import { MALTIDSNAMN, MALTIDSTYPER } from '../../plan/maltider'
import { saknarNaring } from '../../plan/naring'
import { Talfalt } from './Talfalt'

const VECKODAGAR = ['mån', 'tis', 'ons', 'tor', 'fre', 'lör', 'sön']
const STORLEKAR = [
  { varde: 'latt', text: 'Lätt' },
  { varde: 'normal', text: 'Normal' },
  { varde: 'stor', text: 'Stor' },
] as const
const TOM_NARING: Naring = { kcal: null, protein: null, kolhydrater: null, fett: null, fiber: null }

export function MatInstallning({ db }: { db: StadigDatabas }) {
  const profil = useFraga(useCallback(() => db.profil.get('profil').then((p) => p ?? standardprofil(tidpunkt())), [db]))
  const mall = useFraga(useCallback(() => lasVeckomall(db), [db]))
  const standard = useFraga(useCallback(() => db.standardmaltid.toArray(), [db]))
  const [redigera, setRedigera] = useState<Standardmaltid | 'ny' | null>(null)
  const [visaArkiv, setVisaArkiv] = useState(false)
  if (!profil || !mall || !standard) return null

  const aktiva = standard.filter((s) => !s.arkiverad).sort((a, b) => a.namn.localeCompare(b.namn, 'sv'))
  const arkiv = standard.filter((s) => s.arkiverad)
  const frukostar = aktiva.filter((s) => s.typ === 'frukost')
  const saknar = aktiva.filter((s) => saknarNaring(s.naring)).length
  const matsal = (storlek: keyof Profil['matsal'], falt: 'kcal' | 'protein', v: number | null) =>
    void sparaProfilfalt(db, { matsal: { ...profil.matsal, [storlek]: { ...profil.matsal[storlek], [falt]: v } } })

  return (
    <main className="sida">
      <button type="button" className="tillbaka" onClick={() => gaTill('installningar')}>
        <IkonTillbaka /> Inställningar
      </button>
      <header className="sidhuvud">
        <h1>Mat</h1>
      </header>

      <section className="sektion">
        <h2 className="sektionsrubrik">Standardmåltider</h2>
        <p className="brodtext svag">Måltider du äter ofta, med egen näring. Väljs med ett tryck i veckan.</p>
        {saknar > 0 && (
          <p className="ruta ruta-info" style={{ marginTop: 8 }}>
            {saknar === 1 ? '1 standardmåltid saknar' : `${saknar} standardmåltider saknar`} näring och räknas som okänd i dags- och veckosumman. Tryck på
            den för att fylla i.
          </p>
        )}
        <ul className="lista">
          {aktiva.map((s) => (
            <li key={s.id}>
              <button type="button" className="listrad" onClick={() => setRedigera(s)}>
                <span>
                  {s.namn}
                  <small className="svag" style={{ display: 'block' }}>
                    {MALTIDSNAMN[s.typ]}
                  </small>
                </span>
                {saknarNaring(s.naring) ? (
                  <span className="varningstext">Näring saknas</span>
                ) : (
                  <span className="listrad-varden siffror">
                    <span>{formateraKcal(s.naring.kcal)} kcal</span>
                    <small className="svag">{formateraProtein(s.naring.protein)} g protein</small>
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
        <div className="knapprad">
          <button type="button" className="knapp" onClick={() => setRedigera('ny')}>
            <IkonPlus /> Ny standardmåltid
          </button>
        </div>
        {arkiv.length > 0 && (
          <>
            <button type="button" className="sektionslank" onClick={() => setVisaArkiv(!visaArkiv)} aria-expanded={visaArkiv}>
              <span className="svag">Arkiverade ({arkiv.length})</span>
              <span aria-hidden="true">{visaArkiv ? '˄' : '˅'}</span>
            </button>
            {visaArkiv && (
              <ul className="lista">
                {arkiv.map((s) => (
                  <li key={s.id} className="listrad">
                    <span className="svag">{s.namn}</span>
                    <button type="button" className="knapp knapp-liten" onClick={() => void arkiveraStandardmaltid(db, s.id, false)}>
                      Återställ
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </section>

      <section className="sektion">
        <h2 className="sektionsrubrik">Veckomall</h2>
        <p className="brodtext svag">Används av Fyll i standardmåltider i Vecka. Bara tomma platser fylls.</p>
        <fieldset className="val">
          <legend className="falt-etikett">Frukost varje dag</legend>
          <div className="val-knappar">
            {frukostar.map((s) => (
              <button
                key={s.id}
                type="button"
                className="val-knapp"
                aria-pressed={mall.frukostId === s.id}
                onClick={() => void sparaVeckomall(db, { ...mall, frukostId: mall.frukostId === s.id ? null : s.id })}
              >
                {s.namn}
              </button>
            ))}
          </div>
          {frukostar.length === 0 && <span className="falt-hjalp">Lägg först till en standardmåltid av typen frukost.</span>}
        </fieldset>
        <fieldset className="val">
          <legend className="falt-etikett">Lunch i matsalen</legend>
          <div className="val-knappar veckodagsval">
            {VECKODAGAR.map((namn, i) => {
              const dag = i + 1
              const vald = mall.matsalDagar.includes(dag)
              return (
                <button
                  key={dag}
                  type="button"
                  className="val-knapp"
                  aria-pressed={vald}
                  onClick={() =>
                    void sparaVeckomall(db, {
                      ...mall,
                      matsalDagar: vald ? mall.matsalDagar.filter((d) => d !== dag) : [...mall.matsalDagar, dag].sort(),
                    })
                  }
                >
                  {namn}
                </button>
              )
            })}
          </div>
        </fieldset>
        <Val
          etikett="Storlek på matsalslunchen"
          alternativ={STORLEKAR}
          varde={mall.matsalStorlek}
          onAndra={(v) => v && void sparaVeckomall(db, { ...mall, matsalStorlek: v })}
        />
      </section>

      <section className="sektion">
        <h2 className="sektionsrubrik">Matsal</h2>
        <p className="brodtext svag">Dina egna ungefärliga värden. Matsalsluncher räknas alltid som uppskattade.</p>
        {STORLEKAR.map((s) => (
          <div key={s.varde} className="faltpar">
            <Talfalt etikett={`${s.text}, kcal`} varde={profil.matsal[s.varde].kcal} onSpara={(v) => matsal(s.varde, 'kcal', v)} />
            <Talfalt etikett="protein" enhet="g" varde={profil.matsal[s.varde].protein} onSpara={(v) => matsal(s.varde, 'protein', v)} />
          </div>
        ))}
      </section>

      <section className="sektion">
        <h2 className="sektionsrubrik">Kyl</h2>
        <div className="stegare">
          <span>Lagad mat håller i kylen</span>
          <button
            type="button"
            className="val-knapp"
            aria-label="Färre dagar"
            disabled={profil.kylHallbarhetDagar <= 1}
            onClick={() => void sparaProfilfalt(db, { kylHallbarhetDagar: profil.kylHallbarhetDagar - 1 })}
          >
            −
          </button>
          <span className="siffror">{profil.kylHallbarhetDagar} dagar</span>
          <button
            type="button"
            className="val-knapp"
            aria-label="Fler dagar"
            disabled={profil.kylHallbarhetDagar >= 7}
            onClick={() => void sparaProfilfalt(db, { kylHallbarhetDagar: profil.kylHallbarhetDagar + 1 })}
          >
            +
          </button>
        </div>
        <p className="falt-hjalp">Styr förslaget när du planerar en tillagning och påminnelsen Ät eller frys.</p>
      </section>

      {redigera && (
        <Standardblad
          maltid={redigera === 'ny' ? null : redigera}
          onStang={() => setRedigera(null)}
          onSpara={async (m) => {
            await sparaStandardmaltid(db, m)
            setRedigera(null)
          }}
          onArkivera={async (id) => {
            await arkiveraStandardmaltid(db, id, true)
            setRedigera(null)
          }}
        />
      )}
    </main>
  )
}

function Standardblad({
  maltid,
  onStang,
  onSpara,
  onArkivera,
}: {
  maltid: Standardmaltid | null
  onStang: () => void
  onSpara: (m: { id: string | null; namn: string; typ: Maltidstyp; beskrivning: string | null; naring: Naring }) => Promise<void>
  onArkivera: (id: string) => Promise<void>
}) {
  const [namn, setNamn] = useState(maltid?.namn ?? '')
  const [typ, setTyp] = useState<Maltidstyp>(maltid?.typ ?? 'frukost')
  const [beskrivning, setBeskrivning] = useState(maltid?.beskrivning ?? '')
  const [naring, setNaring] = useState<Naring>(maltid?.naring ?? TOM_NARING)
  const satt = (falt: keyof Naring) => (v: number | null) => setNaring((n) => ({ ...n, [falt]: v }))
  return (
    <Blad rubrik={maltid ? 'Ändra standardmåltid' : 'Ny standardmåltid'} onStang={onStang}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (namn.trim() !== '') void onSpara({ id: maltid?.id ?? null, namn, typ, beskrivning, naring })
        }}
      >
        <label className="falt">
          <span className="falt-etikett">Namn</span>
          <input className="inmatning" value={namn} placeholder="t.ex. Fil med müsli" onChange={(e) => setNamn(e.target.value)} />
        </label>
        <Val etikett="Måltid" alternativ={MALTIDSTYPER.map((t) => ({ varde: t, text: MALTIDSNAMN[t] }))} varde={typ} onAndra={(v) => v && setTyp(v)} />
        <label className="falt">
          <span className="falt-etikett">Beskrivning (valfri)</span>
          <input className="inmatning" value={beskrivning} onChange={(e) => setBeskrivning(e.target.value)} />
        </label>
        <p className="falt-hjalp">Näring per gång. Lämna tomt det du inte vet.</p>
        <div className="faltpar">
          <Talfalt etikett="Energi" enhet="kcal" varde={naring.kcal} onSpara={satt('kcal')} />
          <Talfalt etikett="Protein" enhet="g" varde={naring.protein} onSpara={satt('protein')} />
        </div>
        <div className="faltpar">
          <Talfalt etikett="Kolhydrater" enhet="g" varde={naring.kolhydrater} onSpara={satt('kolhydrater')} />
          <Talfalt etikett="Fett" enhet="g" varde={naring.fett} onSpara={satt('fett')} />
        </div>
        <div className="faltpar">
          <Talfalt etikett="Fiber" enhet="g" varde={naring.fiber} onSpara={satt('fiber')} />
        </div>
        <button type="submit" className="knapp knapp-primar knapp-bred" disabled={namn.trim() === ''}>
          Spara
        </button>
        {maltid && (
          <button type="button" className="knapp knapp-text knapp-bred" onClick={() => void onArkivera(maltid.id)}>
            Arkivera
          </button>
        )}
      </form>
    </Blad>
  )
}
