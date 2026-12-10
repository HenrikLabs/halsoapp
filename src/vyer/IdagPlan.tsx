/** Idag: att göra (påminnelser från planen), dagens mat med extra och justering av gårdagens måltider. */
import { useCallback, useState } from 'react'
import { useFraga } from '../app/hooks'
import { gaTill, hashForVy } from '../app/navigering'
import type { StadigDatabas } from '../db/databas'
import { lasStangdaBetyg, sparaBetyg, stangBetygsrad } from '../db/intag'
import { Blad } from '../komponenter/Blad'
import { Stjarnor } from '../komponenter/Stjarnor'
import { IkonPil, IkonStang } from '../komponenter/Ikoner'
import { formateraDatum, type Datum } from '../lib/datum'
import { MALTIDSTYPER, atsInte, bekraftaDag, maltidPa, type Plats } from '../plan/maltider'
import { dagsnaring } from '../plan/naring'
import { paminnelser, paminnelsetext, type Paminnelse } from '../plan/paminnelser'
import { flyttaPortion, slangPortion } from '../plan/portioner'
import { betygAttFraga } from '../plan/tillagning'
import { Taggblad, Taggtext, useTaggar, useTaggregler } from './Taggblad'
import { ExtraKnappar, ExtraLista } from './vecka/Extra'
import { Maltidsblad } from './vecka/Maltidsblad'
import { Naringstext, nyttId, useAngra, usePlanlage, useProfil } from './vecka/stod'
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
  const taggar = useTaggar(db)
  const regler = useTaggregler(db)
  const { kor, visa, kvitto } = useAngra(db)
  const [plats, setPlats] = useState<Plats | null>(null)
  const [markera, setMarkera] = useState(false)
  if (!lage) return null
  const harMaltider = lage.maltider.some((m) => m.datum === idag) || lage.extra.some((e) => e.datum === idag)
  const typer = MALTIDSTYPER.filter((t) => t !== 'mellanmal' || maltidPa(lage, { datum: idag, typ: t }))

  return (
    <section className="sektion" aria-labelledby="rubrik-mat">
      <a className="sektionslank" href={hashForVy('vecka')}>
        <h2 id="rubrik-mat" className="sektionsrubrik">
          Mat i dag
        </h2>
        <IkonPil />
      </a>
      {taggar && taggar.some((t) => t.fran <= idag && t.till >= idag) && (
        <p className="dagtaggar">
          <Taggtext taggar={taggar} regler={regler} datum={idag} />
        </p>
      )}
      <div className="grupp">
        {typer.map((typ) => (
          <Maltidsrad key={typ} typ={typ} maltid={maltidPa(lage, { datum: idag, typ })} lage={lage} onTryck={() => setPlats({ datum: idag, typ })} />
        ))}
        <ExtraLista db={db} lage={lage} datum={idag} visa={visa} />
      </div>
      <div className="dagtillagg">
        <ExtraKnappar db={db} datum={idag} visa={visa} liten />
        <button type="button" className="knapp knapp-text knapp-liten" onClick={() => setMarkera(true)}>
          Markera dag
        </button>
      </div>
      {harMaltider && (
        <p className="dagnaring">
          <Naringstext summa={dagsnaring(lage, idag)} kort />
        </p>
      )}
      {plats && <Maltidsblad db={db} lage={lage} profil={profil} idag={idag} plats={plats} kor={kor} onStang={() => setPlats(null)} />}
      {markera && <Taggblad db={db} datum={idag} visa={visa} onStang={() => setMarkera(false)} />}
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
            {typer.map((typ) => {
              const m = maltidPa(lage, { datum, typ })
              return (
                <div key={typ} className="rad-med-knapp">
                  <Maltidsrad typ={typ} maltid={m} lage={lage} onTryck={() => setPlats({ datum, typ })} />
                  {m?.status !== 'ej_aten' && (
                    <button type="button" className="knapp knapp-text knapp-liten" onClick={() => void kor('Åts inte', (k) => void atsInte(k, { datum, typ }, nyttId))}>
                      Åts inte
                    </button>
                  )}
                </div>
              )
            })}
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
          db={db}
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

/**
 * ”Hur smakade … i går?” – en lugn rad dagen efter att något lagats utan betyg.
 * Ett tryck på en stjärna sätter betyget. Raden kan stängas och försvinner annars dagen efter.
 */
export function Betygsrad({ db, idag }: { db: StadigDatabas; idag: Datum }) {
  const tillagningar = useFraga(useCallback(() => db.tillagning.where('status').equals('lagad').toArray(), [db]))
  const stangda = useFraga(useCallback(() => lasStangdaBetyg(db), [db]))
  const { visa, kvitto } = useAngra(db)
  if (!tillagningar || !stangda) return kvitto ?? null
  const fraga = betygAttFraga(tillagningar, idag, stangda)[0]
  if (!fraga) return kvitto ?? null
  return (
    <section className="sektion betygsrad" aria-label="Betyg">
      <div className="betygsrad-huvud">
        <p>Hur smakade {fraga.receptNamn.toLocaleLowerCase('sv')} i går?</p>
        <button type="button" className="ikonknapp" onClick={() => void stangBetygsrad(db, fraga.id)}>
          <IkonStang etikett="Stäng" />
        </button>
      </div>
      <Stjarnor
        varde={null}
        onValj={async (b) => {
          visa(`Betyg ${b} av 5`, await sparaBetyg(db, fraga.id, b, null))
        }}
      />
      {kvitto}
    </section>
  )
}
