/** En tillagning: dag, portioner, var portionerna hamnar, laga, markera lagad eller ta bort. */
import { useState } from 'react'
import { useIdag } from '../../app/hooks'
import { gaTill, hashForVy, tillbaka } from '../../app/navigering'
import type { StadigDatabas } from '../../db/databas'
import { IkonTillbaka } from '../../komponenter/Ikoner'
import { arGiltigtDatum, formateraDatum } from '../../lib/datum'
import { MALTIDSNAMN, portionensMaltid } from '../../plan/maltider'
import { andraPortioner, flyttaTillagning, markeraLagad, taBortTillagning } from '../../plan/tillagning'
import { nyttId, useAngra, usePlanlage } from './stod'
import { sparaBetyg } from '../../db/intag'
import { Stjarnor } from '../../komponenter/Stjarnor'
import { BetygBlad } from '../recept/BetygBlad'

export function Tillagningssida({ db, id }: { db: StadigDatabas; id: string }) {
  const idag = useIdag()
  const lage = usePlanlage(db)
  const { kor, visa, kvitto } = useAngra(db)
  const [visaDatum, setVisaDatum] = useState(false)
  const [fragaBetyg, setFragaBetyg] = useState(false)
  if (!lage) return null
  const t = lage.tillagningar.find((x) => x.id === id)
  if (!t) {
    return (
      <main className="sida">
        <button type="button" className="tillbaka" onClick={() => gaTill('vecka')}>
          <IkonTillbaka /> Vecka
        </button>
        <div className="tomt">
          <h2>Tillagningen finns inte</h2>
          <p>Den kan ha tagits bort.</p>
        </div>
        {kvitto}
      </main>
    )
  }
  const portioner = lage.portioner.filter((p) => p.tillagningId === t.id)
  const planerad = t.status === 'planerad'
  const statusText: Record<string, string> = { kommande: 'inte lagad än', tillganglig: 'finns', uppaten: 'uppäten', kastad: 'slängd' }

  return (
    <main className="sida">
      <button type="button" className="tillbaka" onClick={() => tillbaka('vecka')}>
        <IkonTillbaka /> Vecka
      </button>
      <header className="sidhuvud">
        <div>
          <h1>{t.receptNamn}</h1>
          <p className="underrubrik">
            {planerad ? `Lagas ${formateraDatum(t.datum, 'lang').toLocaleLowerCase('sv')}` : t.lagadDatum ? `Lagad ${formateraDatum(t.lagadDatum, 'lang').toLocaleLowerCase('sv')}` : 'Lagad'}
          </p>
        </div>
      </header>

      <div className="knapprad" style={{ marginTop: 0 }}>
        <a className="knapp knapp-primar" href={hashForVy('recept', t.receptId, 'laga', String(t.portioner), t.id)}>
          Börja laga
        </a>
        {planerad && (
          <button
            type="button"
            className="knapp"
            onClick={async () => {
              const fel = await kor('Markerad som lagad', (k) => markeraLagad(k, t.id, idag))
              if (!fel) setFragaBetyg(true)
            }}
          >
            Markera lagad
          </button>
        )}
        <a className="knapp knapp-text" href={hashForVy('recept', t.receptId)}>
          Receptet
        </a>
      </div>

      {!planerad && (
        <section className="sektion" aria-label="Betyg">
          <div className="rad">
            <span className="etikett">Hur blev den?</span>
            <Stjarnor varde={t.betyg} onValj={async (b) => visa(`Betyg ${b} av 5`, await sparaBetyg(db, t.id, b, null))} />
          </div>
          {t.betygAnteckning && <p className="svag">{t.betygAnteckning}</p>}
        </section>
      )}
      {fragaBetyg && (
        <BetygBlad
          db={db}
          tillagningId={t.id}
          receptNamn={t.receptNamn}
          onKlar={(andringar) => {
            setFragaBetyg(false)
            if (andringar.length > 0) visa('Betyg sparat', andringar)
          }}
        />
      )}

      {planerad && (
        <section className="sektion">
          <div className="rad">
            <span className="etikett">Dag</span>
            <button type="button" className="knapp knapp-text" onClick={() => setVisaDatum(!visaDatum)}>
              {formateraDatum(t.datum, 'kort')}
            </button>
          </div>
          {visaDatum && (
            <input
              className="inmatning"
              type="date"
              defaultValue={t.datum}
              aria-label="Dag då rätten lagas"
              onChange={(e) => {
                const v = e.target.value
                if (arGiltigtDatum(v)) {
                  void kor('Dagen ändrad', (k) => flyttaTillagning(k, t.id, v))
                  setVisaDatum(false)
                }
              }}
            />
          )}
          <div className="rad">
            <span className="etikett">Portioner</span>
            <span className="stegare">
              <button type="button" className="val-knapp" aria-label="Färre portioner" onClick={() => void kor('Portioner ändrade', (k) => andraPortioner(k, t.id, t.portioner - 1, nyttId))}>
                −
              </button>
              <span className="siffror" style={{ minWidth: 32, textAlign: 'center' }}>
                {t.portioner}
              </span>
              <button type="button" className="val-knapp" aria-label="Fler portioner" onClick={() => void kor('Portioner ändrade', (k) => andraPortioner(k, t.id, t.portioner + 1, nyttId))}>
                +
              </button>
            </span>
          </div>
          <p className="falt-hjalp">Inköpslistan räknar ingredienserna för {t.portioner} portioner, en gång.</p>
        </section>
      )}

      <section className="sektion">
        <h2 className="sektionsrubrik">Portionerna</h2>
        <ul className="lista">
          {portioner.map((p, i) => {
            const m = portionensMaltid(lage, p.id)
            return (
              <li key={p.id} className="rad">
                <span>
                  {i + 1}. {m ? `${MALTIDSNAMN[m.typ]} ${formateraDatum(m.datum, 'kort')}` : p.plats === 'frys' ? 'Frysen' : 'Rest i kylen'}
                </span>
                <span className="svag">
                  {m?.status === 'genomford' ? 'uppäten' : `${p.plats === 'frys' ? 'frys' : 'kyl'}, ${statusText[p.status] ?? p.status}`}
                </span>
              </li>
            )
          })}
        </ul>
        <p className="falt-hjalp">Flytta, släng eller ta bort portioner i Kyl och frys. Byt måltid i veckan.</p>
        <a className="knapp knapp-text" style={{ marginLeft: -12 }} href={hashForVy('vecka', 'kyl')}>
          Kyl och frys
        </a>
      </section>

      {planerad && (
        <section className="sektion">
          <button
            type="button"
            className="knapp knapp-fara"
            onClick={() => void kor(`${t.receptNamn} borttagen från planen`, (k) => taBortTillagning(k, t.id))}
          >
            Ta bort tillagningen
          </button>
          <p className="falt-hjalp">Portionerna och måltiderna som skulle äta dem tas också bort. Du kan ångra.</p>
        </section>
      )}
      {kvitto}
    </main>
  )
}
