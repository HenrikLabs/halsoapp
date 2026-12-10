/** Idag: att göra (påminnelser från planen), dagens mat och justering av gårdagens måltider. */
import { useState } from 'react'
import { gaTill, hashForVy } from '../app/navigering'
import type { StadigDatabas } from '../db/databas'
import { Blad } from '../komponenter/Blad'
import { IkonPil } from '../komponenter/Ikoner'
import { formateraDatum, type Datum } from '../lib/datum'
import { MALTIDSTYPER, bekraftaDag, maltidPa, type Plats } from '../plan/maltider'
import { dagsnaring } from '../plan/naring'
import { paminnelser, paminnelsetext, type Paminnelse } from '../plan/paminnelser'
import { flyttaPortion, slangPortion } from '../plan/portioner'
import { Maltidsblad } from './vecka/Maltidsblad'
import { Naringstext, useAngra, usePlanlage, useProfil } from './vecka/stod'
import { Maltidsrad } from './vecka/Veckoplan'

export function AttGora({ db, idag }: { db: StadigDatabas; idag: Datum }) {
  const lage = usePlanlage(db)
  const profil = useProfil(db)
  const { kor, kvitto } = useAngra(db)
  const [kyl, setKyl] = useState<Extract<Paminnelse, { sort: 'kyl' }> | null>(null)
  if (!lage || profil === undefined) return kvitto ?? null
  const lista = paminnelser(lage, idag, profil?.kylHallbarhetDagar ?? 3)
  if (lista.length === 0) return kvitto ?? null

  function tryck(p: Paminnelse) {
    if (p.sort === 'tina') void kor('Flyttad till kylen', (k) => flyttaPortion(k, p.portionId, 'kyl', idag))
    else if (p.sort === 'laga') gaTill('vecka', 'tillagning', p.tillagningId)
    else setKyl(p)
  }

  return (
    <section className="sektion" aria-labelledby="rubrik-attgora">
      <h2 id="rubrik-attgora" className="sektionsrubrik">
        Att göra
      </h2>
      <ul className="lista attgora">
        {lista.map((p) => (
          <li key={p.nyckel}>
            <button type="button" className="listrad" onClick={() => tryck(p)}>
              <span className="attgora-rad">
                <span className="cirkel" aria-hidden="true" />
                <span className={p.sort === 'kyl' || (p.sort === 'laga' && p.dagarSen > 0) ? 'varningstext' : undefined}>{paminnelsetext(p)}</span>
              </span>
              {p.sort === 'laga' && <IkonPil />}
            </button>
          </li>
        ))}
      </ul>
      {kyl && (
        <Blad rubrik={kyl.receptNamn} onStang={() => setKyl(null)}>
          <p className="blad-text">{paminnelsetext(kyl)}</p>
          <ul className="meny-lista">
            <li>
              <button
                type="button"
                onClick={() => {
                  void kor('Flyttad till frysen', (k) => kyl.portionIds.forEach((id) => flyttaPortion(k, id, 'frys', idag)))
                  setKyl(null)
                }}
              >
                <span>Frys {kyl.portionIds.length === 1 ? 'portionen' : 'portionerna'}</span>
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => {
                  void kor('Slängd', (k) => {
                    for (const id of kyl.portionIds) slangPortion(k, id)
                  })
                  setKyl(null)
                }}
              >
                <span>Släng</span>
              </button>
            </li>
            <li>
              <a href={hashForVy('vecka')}>
                <span>
                  Planera in i veckan
                  <small>Välj portionen på en måltid i Vecka</small>
                </span>
              </a>
            </li>
          </ul>
        </Blad>
      )}
      {kvitto}
    </section>
  )
}

export function MatIdag({ db, idag }: { db: StadigDatabas; idag: Datum }) {
  const lage = usePlanlage(db)
  const profil = useProfil(db)
  const { kor, kvitto } = useAngra(db)
  const [plats, setPlats] = useState<Plats | null>(null)
  if (!lage) return null
  const harMaltider = lage.maltider.some((m) => m.datum === idag)
  const typer = MALTIDSTYPER.filter((t) => t !== 'mellanmal' || maltidPa(lage, { datum: idag, typ: t }))

  return (
    <section className="sektion" aria-labelledby="rubrik-mat">
      <a className="sektionslank" href={hashForVy('vecka')}>
        <h2 id="rubrik-mat" className="sektionsrubrik">
          Mat i dag
        </h2>
        <IkonPil />
      </a>
      <div className="grupp">
        {typer.map((typ) => (
          <Maltidsrad key={typ} typ={typ} maltid={maltidPa(lage, { datum: idag, typ })} lage={lage} onTryck={() => setPlats({ datum: idag, typ })} />
        ))}
      </div>
      {harMaltider && (
        <p className="dagnaring">
          <Naringstext summa={dagsnaring(lage, idag)} kort />
        </p>
      )}
      {plats && <Maltidsblad lage={lage} profil={profil} idag={idag} plats={plats} kor={kor} onStang={() => setPlats(null)} />}
      {kvitto}
    </section>
  )
}

/** Efter ”Delvis” eller ”Nej”: gårdagens måltider, där varje kan få ”Åt något annat”. */
export function Gardagen({
  db,
  idag,
  datum,
  kor,
  onStang,
}: {
  db: StadigDatabas
  idag: Datum
  datum: Datum
  kor: ReturnType<typeof useAngra>['kor']
  onStang: () => void
}) {
  const lage = usePlanlage(db)
  const profil = useProfil(db)
  const [plats, setPlats] = useState<Plats | null>(null)
  if (!lage) return null
  const typer = MALTIDSTYPER.filter((t) => t !== 'mellanmal' || maltidPa(lage, { datum, typ: t }))
  const planerade = lage.maltider.filter((m) => m.datum === datum && m.status === 'planerad').length

  return (
    <>
      {!plats && (
        <Blad rubrik={`Måltiderna ${formateraDatum(datum, 'kort')}`} onStang={onStang}>
          <p className="blad-text svag">Tryck på det som blev annorlunda.</p>
          <div className="grupp">
            {typer.map((typ) => (
              <Maltidsrad key={typ} typ={typ} maltid={maltidPa(lage, { datum, typ })} lage={lage} onTryck={() => setPlats({ datum, typ })} />
            ))}
          </div>
          <div className="blad-fot">
            {planerade > 0 ? (
              <button
                type="button"
                className="knapp knapp-primar knapp-bred"
                onClick={async () => {
                  const fel = await kor('Resten markerad som äten', (k) => bekraftaDag(k, datum))
                  if (!fel) onStang()
                }}
              >
                Resten åts som planerat
              </button>
            ) : (
              <button type="button" className="knapp knapp-primar knapp-bred" onClick={onStang}>
                Klar
              </button>
            )}
            {planerade > 0 && (
              <button type="button" className="knapp knapp-text knapp-bred" onClick={onStang}>
                Klar – lämna resten som planerat
              </button>
            )}
          </div>
        </Blad>
      )}
      {plats && (
        <Maltidsblad
          lage={lage}
          profil={profil}
          idag={idag}
          plats={plats}
          avsteg={Boolean(maltidPa(lage, plats))}
          kor={kor}
          onStang={() => setPlats(null)}
        />
      )}
    </>
  )
}
