/** Idag: att göra (med och utan tid), dagens mat med extra och justering av gårdagens måltider. */
import { useCallback, useState } from 'react'
import { useFraga } from '../app/hooks'
import { gaTill, hashForVy } from '../app/navigering'
import type { StadigDatabas } from '../db/databas'
import { lasStangdaBetyg, sparaBetyg, stangBetygsrad } from '../db/intag'
import { Blad } from '../komponenter/Blad'
import { Stjarnor } from '../komponenter/Stjarnor'
import { IkonPlus, IkonStang } from '../komponenter/Ikoner'
import { Avsnitt, Ikonruta, Lank, Radlank } from '../komponenter/Byggstenar'
import { Markor } from '../komponenter/Markor'
import { vibrera } from '../lib/vibration'
import { formateraDatum, type Datum } from '../lib/datum'
import { MALTIDSTYPER, atsInte, bekraftaDag, maltidPa, type Plats } from '../plan/maltider'
import { paminnelsedelar, paminnelser, paminnelsetext, type Paminnelse } from '../plan/paminnelser'
import { flyttaPortion, slangPortion } from '../plan/portioner'
import { betygAttFraga } from '../plan/tillagning'
import { Taggtext, useTaggar, useTaggregler } from './Taggblad'
import { ExtraLista } from './vecka/Extra'
import { LaggTill } from './vecka/LaggTill'
import { Maltidsblad } from './vecka/Maltidsblad'
import { nyttId, useAngra, usePlanlage, useProfil } from './vecka/stod'
import { Maltidsrad } from './vecka/Veckoplan'

const PAMINNELSEIKON = { tina: 'frys', laga: 'laga', kyl: 'kyl' } as const

/**
 * Att göra med tid (designrunda 4): påminnelserna från planen – ta fram ur frysen, laga, ät eller frys.
 * Står direkt under översta rutan på Idag, i ett kort utan egen rubrik.
 */
export function AttGoraTid({ db, idag }: { db: StadigDatabas; idag: Datum }) {
  const lage = usePlanlage(db)
  const profil = useProfil(db)
  const { kor, kvitto } = useAngra(db)
  const [kyl, setKyl] = useState<Extract<Paminnelse, { sort: 'kyl' }> | null>(null)
  if (!lage || profil === undefined) return kvitto ?? null
  const lista = paminnelser(lage, idag, profil?.kylHallbarhetDagar ?? 3)
  if (lista.length === 0) return kvitto ?? null

  function tryck(p: Paminnelse) {
    if (p.sort === 'tina') {
      vibrera()
      void kor('Flyttad till kylen', (k) => flyttaPortion(k, p.portionId, 'kyl', idag))
    } else if (p.sort === 'laga') gaTill('vecka', 'tillagning', p.tillagningId)
    else setKyl(p)
  }

  return (
    <section className="sektion-nara" aria-label={`Att göra med tid, ${lista.length}`}>
      <ul className="lista kort radlista">
        {lista.map((p) => {
          const d = paminnelsedelar(p)
          const varning = p.sort === 'kyl' || (p.sort === 'laga' && p.dagarSen > 0)
          return (
            <li key={p.nyckel}>
              <Radlank
                ikon={PAMINNELSEIKON[p.sort]}
                handling
                titel={<span className={varning ? 'varningstext' : undefined}>{d.titel}</span>}
                sub={d.sub}
                onClick={() => tryck(p)}
              />
            </li>
          )
        })}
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

/** Att göra utan tid: betygsfrågan. Står under rutnätet på Idag. */
export function AttGora({ db, idag }: { db: StadigDatabas; idag: Datum }) {
  const { visa, kvitto } = useAngra(db)
  const tillagningar = useFraga(useCallback(() => db.tillagning.where('status').equals('lagad').toArray(), [db]))
  const stangda = useFraga(useCallback(() => lasStangdaBetyg(db), [db]))
  if (!tillagningar || !stangda) return kvitto ?? null
  const fraga = betygAttFraga(tillagningar, idag, stangda)[0]
  if (!fraga) return kvitto ?? null

  return (
    <Avsnitt id="attgora" titel="Att göra" antal={1}>
      <ul className="lista kort radlista">
        <li className="betygsrad" aria-label="Betyg">
          <div className="betygsrad-huvud">
            <Ikonruta namn="stjarna" handling />
            <p>Hur smakade {fraga.receptNamn.toLocaleLowerCase('sv')} i går?</p>
            <button type="button" className="ikonknapp" onClick={() => void stangBetygsrad(db, fraga.id)}>
              <IkonStang etikett="Stäng" />
            </button>
          </div>
          <Stjarnor
            varde={null}
            onValj={async (b) => {
              vibrera()
              visa(`Betyg ${b} av 5`, await sparaBetyg(db, fraga.id, b, null))
            }}
          />
        </li>
      </ul>
      {kvitto}
    </Avsnitt>
  )
}

export function MatIdag({ db, idag }: { db: StadigDatabas; idag: Datum }) {
  const lage = usePlanlage(db)
  const profil = useProfil(db)
  const taggar = useTaggar(db)
  const regler = useTaggregler(db)
  const { kor, visa, kvitto } = useAngra(db)
  const [plats, setPlats] = useState<Plats | null>(null)
  const [laggTill, setLaggTill] = useState(false)
  if (!lage) return null
  const typer = MALTIDSTYPER.filter((t) => t !== 'mellanmal' || maltidPa(lage, { datum: idag, typ: t }))

  return (
    <Avsnitt id="mat" titel="Mat i dag" hoger={<Lank href={hashForVy('vecka')} ikon="pil">Vecka</Lank>}>
      {taggar && taggar.some((t) => t.fran <= idag && t.till >= idag) && (
        <p className="dagtaggar">
          <Taggtext taggar={taggar} regler={regler} datum={idag} />
        </p>
      )}
      <div className="kort matkort">
        <div className="grupp grupp-i-kort">
          {typer.map((typ) => (
            <Maltidsrad key={typ} typ={typ} maltid={maltidPa(lage, { datum: idag, typ })} lage={lage} onTryck={() => setPlats({ datum: idag, typ })} />
          ))}
          <ExtraLista db={db} lage={lage} datum={idag} visa={visa} />
        </div>
      </div>
      <div className="under-kort">
        <div className="forklaring" aria-hidden="true">
          <span>
            <Markor status="aten" />
            ätet
          </span>
          <span>
            <Markor status="planerad" />
            planerat
          </span>
          <span>≈ uppskattat</span>
        </div>
        <button type="button" className="knapp knapp-tonal" onClick={() => setLaggTill(true)}>
          <IkonPlus /> Lägg till
        </button>
      </div>
      {plats && <Maltidsblad db={db} lage={lage} profil={profil} idag={idag} plats={plats} kor={kor} onStang={() => setPlats(null)} />}
      {laggTill && <LaggTill db={db} datum={idag} idag={idag} lage={lage} profil={profil} kor={kor} visa={visa} onStang={() => setLaggTill(false)} />}
      {kvitto}
    </Avsnitt>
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
