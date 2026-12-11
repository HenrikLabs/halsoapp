/**
 * ”+ Extra” och ”+ Alkohol” för en dag, på Idag och i Vecka, och listan med dagens extra.
 * Extra: kategori → storlek, som sparar direkt (högst tre tryck). Alkohol: ett tryck per dryck.
 * Vanor kopplade till alkoholregistreringen uppdateras i samma ändring, och allt kan ångras.
 */
import { harAlkohol } from '../../traning/vanor'
import { useState } from 'react'
import type { StadigDatabas } from '../../db/databas'
import { uppdateraAlkoholfriaVanor } from '../../db/intag'
import type { Extra as ExtraPost, Extrasort } from '../../db/typer'
import { Blad } from '../../komponenter/Blad'
import { Markor } from '../../komponenter/Markor'
import { formateraDatum, tidpunkt, type Datum } from '../../lib/datum'
import { formateraKcal } from '../../lib/tal'
import { korPlanandring, type Andring, type Arbetskopia, type Planlage } from '../../plan/andringar'
import {
  ALKOHOLDRYCKER,
  ALKOHOL_NAMN,
  EXTRASORTER,
  EXTRASORT_NAMN,
  EXTRASTORLEKAR,
  EXTRASTORLEK_NAMN,
  dagensExtra,
  extraNamn,
  laggTillAlkohol,
  laggTillExtra,
  taBortEnExtra,
} from '../../plan/extra'
import { nyttId, useExtravarden } from './stod'

type Visa = (text: string, andringar: Andring[]) => void

/** Kör en ändring av extra och uppdaterar vanor för alkoholfria dagar. Ger alla ändringar. */
async function korExtra(db: StadigDatabas, datum: Datum, andring: (k: Arbetskopia) => void): Promise<Andring[]> {
  const hade = harAlkohol(await db.extra.where('datum').equals(datum).toArray(), datum)
  const a = await korPlanandring(db, tidpunkt(), andring)
  const b = await uppdateraAlkoholfriaVanor(db, [datum], hade ? [datum] : [])
  return [...a, ...b]
}

export function ExtraKnappar({ db, datum, visa, liten = false }: { db: StadigDatabas; datum: Datum; visa: Visa; liten?: boolean }) {
  const [blad, setBlad] = useState<'extra' | 'alkohol' | null>(null)
  const klass = `knapp ${liten ? 'knapp-text knapp-liten' : 'knapp-tonal knapp-liten'}`
  return (
    <>
      <button type="button" className={klass} onClick={() => setBlad('extra')}>
        + Extra
      </button>
      <button type="button" className={klass} onClick={() => setBlad('alkohol')}>
        + Alkohol
      </button>
      {blad === 'extra' && <Extrablad db={db} datum={datum} visa={visa} onStang={() => setBlad(null)} />}
      {blad === 'alkohol' && <Alkoholblad db={db} datum={datum} visa={visa} onStang={() => setBlad(null)} />}
    </>
  )
}

export function Extrablad({ db, datum, visa, onStang }: { db: StadigDatabas; datum: Datum; visa: Visa; onStang: () => void }) {
  const varden = useExtravarden(db)
  const [sort, setSort] = useState<Exclude<Extrasort, 'alkohol'> | null>(null)
  const [text, setText] = useState('')

  return (
    <Blad rubrik={`Extra · ${formateraDatum(datum, 'kort')}`} onStang={onStang}>
      <fieldset className="val" style={{ marginTop: 12 }}>
        <legend className="falt-etikett">Vad?</legend>
        <div className="val-knappar">
          {EXTRASORTER.map((s) => (
            <button key={s} type="button" className="val-knapp" aria-pressed={sort === s} onClick={() => setSort(s)}>
              {EXTRASORT_NAMN[s]}
            </button>
          ))}
        </div>
      </fieldset>
      <label className="falt" style={{ marginTop: 12 }}>
        <span className="falt-hjalp">Kort text, valfritt</span>
        <input className="inmatning" value={text} placeholder="t.ex. chips" onChange={(e) => setText(e.target.value)} autoComplete="off" />
      </label>
      <fieldset className="val" style={{ marginTop: 12 }}>
        <legend className="falt-etikett">Hur mycket? {sort === null && <span className="svag">Välj först vad.</span>}</legend>
        <div className="storleksval">
          {EXTRASTORLEKAR.map((s) => (
            <button
              key={s}
              type="button"
              className="knapp knapp-tonal"
              disabled={sort === null || !varden}
              onClick={async () => {
                if (!sort || !varden) return
                const andringar = await korExtra(db, datum, (k) => void laggTillExtra(k, datum, sort, s, text, varden, nyttId))
                visa(`${EXTRASORT_NAMN[sort]} ≈ ${formateraKcal(varden.storlek[s])} kcal`, andringar)
                onStang()
              }}
            >
              <span>{EXTRASTORLEK_NAMN[s]}</span>
              <small className="siffror">≈ {varden ? formateraKcal(varden.storlek[s]) : '–'} kcal</small>
            </button>
          ))}
        </div>
      </fieldset>
      <p className="falt-hjalp" style={{ marginTop: 12 }}>
        Uppskattningar. Värdena kan ändras under Inställningar → Mat.
      </p>
    </Blad>
  )
}

export function Alkoholblad({ db, datum, visa, onStang }: { db: StadigDatabas; datum: Datum; visa: Visa; onStang: () => void }) {
  const varden = useExtravarden(db)
  const [antal, setAntal] = useState<Record<string, number>>({})

  return (
    <Blad rubrik={`Alkohol · ${formateraDatum(datum, 'kort')}`} onStang={onStang}>
      <p className="blad-text svag">Ett tryck per dryck.</p>
      <ul className="meny-lista">
        {ALKOHOLDRYCKER.map((d) => (
          <li key={d}>
            <button
              type="button"
              disabled={!varden}
              onClick={async () => {
                if (!varden) return
                const andringar = await korExtra(db, datum, (k) => void laggTillAlkohol(k, datum, d, varden, nyttId))
                setAntal((a) => ({ ...a, [d]: (a[d] ?? 0) + 1 }))
                visa(`${ALKOHOL_NAMN[d]} tillagd`, andringar)
              }}
            >
              <span>
                {ALKOHOL_NAMN[d]}
                {antal[d] ? <strong className="siffror"> +{antal[d]}</strong> : null}
                <small className="siffror">≈ {varden ? formateraKcal(varden.alkohol[d]) : '–'} kcal</small>
              </span>
            </button>
          </li>
        ))}
      </ul>
      <div className="blad-fot">
        <button type="button" className="knapp knapp-primar knapp-bred" onClick={onStang}>
          Klar
        </button>
      </div>
    </Blad>
  )
}

/** Dagens extra och alkohol som rader. Ett tryck ger Ta bort. */
export function ExtraLista({ db, lage, datum, visa }: { db: StadigDatabas; lage: Planlage; datum: Datum; visa: Visa }) {
  const [vald, setVald] = useState<ExtraPost | null>(null)
  const { extra, alkohol } = dagensExtra(lage, datum)
  const poster = [...extra, ...alkohol]
  if (poster.length === 0) return null
  return (
    <>
      {poster.map((e) => (
        <button key={e.id} type="button" className="planrad" onClick={() => setVald(e)}>
          <span className="planrad-typ">{e.sort === 'alkohol' ? 'Alkohol' : 'Extra'}</span>
          <Markor status="aten" />
          <span className="planrad-innehall">
            {extraNamn(e)}
            <small className="siffror">≈ {formateraKcal(e.kcal)} kcal · uppskattat</small>
          </span>
        </button>
      ))}
      {vald && (
        <Blad rubrik={extraNamn(vald)} onStang={() => setVald(null)}>
          <p className="blad-text svag siffror">
            ≈ {formateraKcal(vald.kcal)} kcal{vald.sort === 'alkohol' && ` · ≈ ${String(vald.standardglas).replace('.', ',')} standardglas`}
          </p>
          <ul className="meny-lista">
            <li>
              <button
                type="button"
                onClick={async () => {
                  const andringar = await korExtra(db, datum, (k) => taBortEnExtra(k, vald.id))
                  visa(vald.sort === 'alkohol' && vald.antal > 1 ? 'En borttagen' : 'Borttagen', andringar)
                  setVald(null)
                }}
              >
                <span>{vald.sort === 'alkohol' && vald.antal > 1 ? 'Ta bort en' : 'Ta bort'}</span>
              </button>
            </li>
          </ul>
        </Blad>
      )}
    </>
  )
}
