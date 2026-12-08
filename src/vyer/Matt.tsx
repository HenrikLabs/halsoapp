/** Kroppsmått: lägg till, se senaste och förändring, ta bort felregistreringar. */
import { useCallback, useState, type FormEvent } from 'react'
import { useFraga, useIdag } from '../app/hooks'
import type { StadigDatabas } from '../db/databas'
import { MATTTYPER, mattserier, type Matttyp } from '../db/kroppsmatt'
import { Val } from '../komponenter/Val'
import { arGiltigtDatum, formateraDatum, tidpunkt } from '../lib/datum'
import { formateraDecimal, tolkaDecimal } from '../lib/tal'

function cm(varde: number): string {
  return `${formateraDecimal(varde, varde % 1 === 0 ? 0 : 1)} cm`
}

function forandring(varde: number | null): string {
  if (varde === null) return ''
  const r = Math.round(varde * 10) / 10
  return r === 0 ? '±0 cm' : `${r > 0 ? '+' : ''}${cm(r)}`
}

export function Matt({ db }: { db: StadigDatabas }) {
  const datum = useIdag()
  const matt = useFraga(useCallback(() => db.kroppsmatt.toArray(), [db]))
  const [typ, setTyp] = useState<Matttyp | null>('midja')
  const [namn, setNamn] = useState('')
  const [varde, setVarde] = useState('')
  const [matdatum, setMatdatum] = useState('')
  const [fel, setFel] = useState<string | null>(null)
  const [oppen, setOppen] = useState<string | null>(null)
  const [taBort, setTaBort] = useState<string | null>(null)

  async function spara(e: FormEvent) {
    e.preventDefault()
    const t = tolkaDecimal(varde)
    if (!typ) return setFel('Välj vilket mått det gäller.')
    if (typ === 'annat' && namn.trim() === '') return setFel('Skriv vad du har mätt.')
    if (!t.ok || t.varde === null || t.varde < 5 || t.varde > 300) return setFel('Skriv måttet i centimeter, t.ex. 92,5.')
    const d = matdatum || datum
    if (!arGiltigtDatum(d) || d > datum) return setFel('Datumet kan inte vara i framtiden.')
    const nu = tidpunkt()
    await db.kroppsmatt.add({
      id: crypto.randomUUID(),
      datum: d,
      typ,
      namn: typ === 'annat' ? namn.trim() : null,
      cm: Math.round(t.varde * 10) / 10,
      skapad: nu,
      andrad: nu,
    })
    setFel(null)
    setVarde('')
    setMatdatum('')
  }

  const serier = matt ? mattserier(matt) : []

  return (
    <>
      <form className="sektion" onSubmit={(e) => void spara(e)} noValidate aria-labelledby="rubrik-nytt-matt">
        <h2 id="rubrik-nytt-matt" className="sektionsrubrik">
          Nytt mått
        </h2>
        <Val etikett="Vad har du mätt?" alternativ={MATTTYPER.map((m) => ({ varde: m.typ, text: m.namn }))} varde={typ} onAndra={setTyp} />
        {typ === 'annat' && (
          <label className="falt">
            <span className="falt-etikett">Namn</span>
            <input className="inmatning" value={namn} onChange={(e) => setNamn(e.target.value)} />
          </label>
        )}
        <div className="faltpar">
          <label className="falt">
            <span className="falt-etikett">Centimeter</span>
            <input className="inmatning siffror" inputMode="decimal" autoComplete="off" value={varde} onChange={(e) => setVarde(e.target.value)} />
          </label>
          <label className="falt">
            <span className="falt-etikett">Datum</span>
            <input className="inmatning" type="date" max={datum} value={matdatum || datum} onChange={(e) => setMatdatum(e.target.value)} />
          </label>
        </div>
        {fel && (
          <p className="felmeddelande" role="alert">
            {fel}
          </p>
        )}
        <button type="submit" className="knapp knapp-primar knapp-bred">
          Spara mått
        </button>
      </form>

      <section className="sektion" aria-labelledby="rubrik-matt">
        <h2 id="rubrik-matt" className="sektionsrubrik">
          Mina mått
        </h2>
        {matt && serier.length === 0 && <p className="brodtext">Inga mått än. Mät till exempel midjan en gång i månaden.</p>}
        <ul className="lista">
          {serier.map((s) => {
            const ar = oppen === s.namn
            return (
              <li key={s.namn}>
                <button type="button" className="listrad" aria-expanded={ar} onClick={() => setOppen(ar ? null : s.namn)}>
                  <span>{s.namn}</span>
                  <span className="siffror listrad-varden">
                    <span>{cm(s.senaste.cm)}</span>
                    <span className="svag">
                      {formateraDatum(s.senaste.datum, 'kortMedAr')}
                      {s.forandring !== null && ` · ${forandring(s.forandring)}`}
                    </span>
                  </span>
                </button>
                {ar && (
                  <ul className="lista dagar">
                    {s.sedanForsta !== null && (
                      <li className="rad siffror">
                        <span className="etikett">Sedan första mätningen</span>
                        <span>{forandring(s.sedanForsta)}</span>
                      </li>
                    )}
                    {[...s.matningar].reverse().map((m) => (
                      <li key={m.id} className="rad siffror">
                        <span>
                          {formateraDatum(m.datum, 'kortMedAr')} · {cm(m.cm)}
                        </span>
                        {taBort === m.id ? (
                          <button type="button" className="knapp knapp-fara knapp-liten" onClick={() => void db.kroppsmatt.delete(m.id).then(() => setTaBort(null))}>
                            Bekräfta
                          </button>
                        ) : (
                          <button type="button" className="knapp knapp-text knapp-liten" onClick={() => setTaBort(m.id)}>
                            Ta bort
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            )
          })}
        </ul>
      </section>
    </>
  )
}
