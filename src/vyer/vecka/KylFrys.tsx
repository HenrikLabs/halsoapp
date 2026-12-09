/** Kyl och frys: portioner per rätt med ålder. Flytta, ät i dag, släng eller ta bort. */
import { useState } from 'react'
import { useIdag } from '../../app/hooks'
import { hashForVy, tillbaka } from '../../app/navigering'
import type { StadigDatabas } from '../../db/databas'
import type { Maltidstyp } from '../../db/typer'
import { Blad } from '../../komponenter/Blad'
import { Ikon, IkonPil, IkonTillbaka } from '../../komponenter/Ikoner'
import { Tomt } from '../../komponenter/Tomt'
import { formateraDatum } from '../../lib/datum'
import { MALTIDSNAMN, MALTIDSTYPER, maltidPa, sattInnehall } from '../../plan/maltider'
import { flyttaPortion, inventering, slangPortion, taBortPortion, type Inventeringsrad } from '../../plan/portioner'
import { maltidsnamn, nyttId, useAngra, usePlanlage, useProfil } from './stod'

function alderstext(r: Inventeringsrad, kylDagar: number): { text: string; varning: boolean } {
  if (r.portion.status === 'kommande') return { text: 'inte lagad än', varning: false }
  if (r.dagarIFrysen !== null) return { text: r.dagarIFrysen === 0 ? 'fryst i dag' : `fryst för ${r.dagarIFrysen} d sedan`, varning: false }
  if (r.dagarIKylen !== null) {
    const text = r.dagarIKylen === 0 ? 'i kylen sedan i dag' : `i kylen ${r.dagarIKylen} d`
    return { text, varning: r.dagarIKylen >= kylDagar }
  }
  return { text: '', varning: false }
}

export function KylFrys({ db }: { db: StadigDatabas }) {
  const idag = useIdag()
  const lage = usePlanlage(db)
  const profil = useProfil(db)
  const { kor, kvitto } = useAngra(db)
  const [vald, setVald] = useState<{ rad: Inventeringsrad; namn: string } | null>(null)
  const [atTyp, setAtTyp] = useState<Maltidstyp | null>(null)
  if (!lage) return null
  const kylDagar = profil?.kylHallbarhetDagar ?? 3
  const grupper = inventering(lage, idag)

  async function gor(text: string, fn: Parameters<typeof kor>[1]) {
    const fel = await kor(text, fn)
    if (!fel) {
      setVald(null)
      setAtTyp(null)
    }
  }

  const portion = vald?.rad.portion
  return (
    <main className="sida">
      <button type="button" className="tillbaka" onClick={() => tillbaka('vecka')}>
        <IkonTillbaka /> Vecka
      </button>
      <header className="sidhuvud">
        <h1>Kyl och frys</h1>
      </header>
      {grupper.length === 0 && <Tomt rubrik="Inget i kyl eller frys" ikon="kyl">Portioner hamnar här när du planerar en tillagning.</Tomt>}
      {grupper.map((g) => (
        <section key={g.tillagning.id} className="sektion">
          <a className="sektionslank" href={hashForVy('vecka', 'tillagning', g.tillagning.id)}>
            <h2 className="dagrubrik" style={{ margin: 0 }}>
              {g.tillagning.receptNamn}
              <span className="svag">
                {' '}
                · {g.tillagning.status === 'lagad' && g.tillagning.lagadDatum ? `lagad ${formateraDatum(g.tillagning.lagadDatum, 'kort')}` : `lagas ${formateraDatum(g.tillagning.datum, 'kort')}`}
              </span>
            </h2>
            <IkonPil />
          </a>
          <div className="grupp">
            {(['kyl', 'frys'] as const).map((plats) =>
              g[plats].map((r) => {
                const alder = alderstext(r, kylDagar)
                return (
                  <button key={r.portion.id} type="button" className="planrad" onClick={() => setVald({ rad: r, namn: g.tillagning.receptNamn })}>
                    <span className="planrad-typ">{plats === 'kyl' ? 'Kylen' : 'Frysen'}</span>
                    <span className="markor">
                      <Ikon namn={plats} />
                    </span>
                    <span className="planrad-innehall">
                      {r.maltid ? `${MALTIDSNAMN[r.maltid.typ]} ${formateraDatum(r.maltid.datum, 'kort')}` : 'Ledig'}
                      <small className={alder.varning ? 'varningstext' : undefined}>{alder.text}</small>
                    </span>
                  </button>
                )
              }),
            )}
          </div>
        </section>
      ))}

      {vald && portion && (
        <Blad rubrik={vald.namn} onStang={() => setVald(null)}>
          <p className="blad-text svag">
            {portion.plats === 'kyl' ? 'I kylen' : 'I frysen'}
            {vald.rad.maltid && ` · till ${MALTIDSNAMN[vald.rad.maltid.typ].toLocaleLowerCase('sv')} ${formateraDatum(vald.rad.maltid.datum, 'kort')}`}
          </p>
          {atTyp === null ? (
            <ul className="meny-lista">
              <li>
                <button type="button" onClick={() => void gor(portion.plats === 'kyl' ? 'Flyttad till frysen' : 'Flyttad till kylen', (k) => flyttaPortion(k, portion.id, portion.plats === 'kyl' ? 'frys' : 'kyl', idag))}>
                  <span>
                    {portion.plats === 'kyl' ? 'Flytta till frysen' : 'Ta fram till kylen'}
                    {portion.plats === 'frys' && <small>Kylhållbarheten räknas från i dag</small>}
                  </span>
                </button>
              </li>
              {portion.status === 'tillganglig' && (
                <li>
                  <button type="button" onClick={() => setAtTyp('middag')}>
                    <span>Ät i dag</span>
                  </button>
                </li>
              )}
              <li>
                <button type="button" onClick={() => void gor('Portionen slängd', (k) => slangPortion(k, portion.id))}>
                  <span>
                    Släng
                    <small>Sparas som slängd i historiken</small>
                  </span>
                </button>
              </li>
              <li>
                <button type="button" onClick={() => void gor('Portionen borttagen', (k) => taBortPortion(k, portion.id))}>
                  <span>
                    Ta bort
                    <small>Portionen fanns aldrig – rätten räckte till färre</small>
                  </span>
                </button>
              </li>
            </ul>
          ) : (
            <>
              <fieldset className="val" style={{ marginTop: 12 }}>
                <legend className="falt-etikett">Vilken måltid i dag?</legend>
                <div className="val-knappar">
                  {MALTIDSTYPER.map((t) => (
                    <button key={t} type="button" className="val-knapp" aria-pressed={atTyp === t} onClick={() => setAtTyp(t)}>
                      {MALTIDSNAMN[t]}
                    </button>
                  ))}
                </div>
                {(() => {
                  const dar = maltidPa(lage, { datum: idag, typ: atTyp })
                  return dar ? <span className="falt-hjalp">Ersätter {maltidsnamn(dar, lage)}</span> : null
                })()}
              </fieldset>
              <button
                type="button"
                className="knapp knapp-primar knapp-bred"
                onClick={() => void gor('Planerad i dag', (k) => void sattInnehall(k, { datum: idag, typ: atTyp }, { sort: 'portion', portionId: portion.id }, nyttId))}
              >
                Lägg på {MALTIDSNAMN[atTyp].toLocaleLowerCase('sv')} i dag
              </button>
            </>
          )}
        </Blad>
      )}
      {kvitto}
    </main>
  )
}
