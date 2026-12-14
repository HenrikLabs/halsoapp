/**
 * Kroppsmått (designrunda 2, 9.12): senaste midjemåttet som huvudbudskap med förändring och kurva,
 * alla mått som rader och Nytt mått i ett bottenark. Ta bort felregistreringar i varje måtts blad.
 */
import { useCallback, useState, type FormEvent } from 'react'
import { useFraga, useIdag } from '../app/hooks'
import type { StadigDatabas } from '../db/databas'
import { MATTTYPER, mattserier, type Matttyp, type Mattserie } from '../db/kroppsmatt'
import { Blad } from '../komponenter/Blad'
import { Avsnitt, Huvudbudskap, Radlank, Status, Statusrad } from '../komponenter/Byggstenar'
import { IkonPlus } from '../komponenter/Ikoner'
import { Val } from '../komponenter/Val'
import { arGiltigtDatum, formateraDatum, tidpunkt, type Datum } from '../lib/datum'
import { formateraDecimal, tolkaDecimal } from '../lib/tal'

function tal(varde: number): string {
  return formateraDecimal(varde, varde % 1 === 0 ? 0 : 1)
}

function cm(varde: number): string {
  return `${tal(varde)} cm`
}

/** ”−1,5 cm”, ”+0,5 cm” eller ”±0 cm”. */
function forandring(varde: number): string {
  const r = Math.round(varde * 10) / 10
  return r === 0 ? '±0 cm' : `${r > 0 ? '+' : ''}${cm(r)}`
}

export function Matt({ db }: { db: StadigDatabas }) {
  const datum = useIdag()
  const matt = useFraga(useCallback(() => db.kroppsmatt.toArray(), [db]))
  const [nytt, setNytt] = useState(false)
  const [oppen, setOppen] = useState<string | null>(null)
  if (!matt) return null

  const serier = mattserier(matt)
  const huvud = serier.find((s) => s.senaste.typ === 'midja') ?? serier[0]
  const vald = serier.find((s) => s.namn === oppen) ?? null

  return (
    <>
      {huvud ? (
        <Huvudbudskap ikon="matt" etikett={`${huvud.namn}, senast ${formateraDatum(huvud.senaste.datum, 'kort')}`} tal={tal(huvud.senaste.cm)} enhet="cm">
          <Statusrad lodrat>
            {huvud.forandring !== null && (
              <Status ikon={huvud.forandring < 0 ? 'nedat' : huvud.forandring > 0 ? 'uppat' : 'info'} ton="data">
                {forandring(huvud.forandring)} sedan förra mätningen
              </Status>
            )}
            {huvud.sedanForsta !== null && huvud.matningar.length > 2 && <Status ton="svag">{forandring(huvud.sedanForsta)} sedan första mätningen</Status>}
            {huvud.matningar.length === 1 && <Status ton="svag">Första mätningen. Förändringen visas efter nästa.</Status>}
          </Statusrad>
          {huvud.matningar.length > 1 && <Mattkurva serie={huvud.matningar} />}
        </Huvudbudskap>
      ) : (
        <Huvudbudskap ikon="matt" etikett="Mått" rubrik="Inga mått än">
          <p className="kort-text">Mät till exempel midjan en gång i månaden, på samma sätt varje gång. Kurvan visas från andra mätningen.</p>
        </Huvudbudskap>
      )}

      {serier.length > 0 && (
        <Avsnitt id="alla-matt" titel="Alla mått" antal={serier.length}>
          <ul className="lista radlista radlista-kort">
            {serier.map((s) => (
              <li key={s.namn}>
                <Radlank
                  titel={s.namn}
                  sub={s.matningar.length === 1 ? '1 mätning' : `${s.matningar.length} mätningar`}
                  varde={
                    <span className="mattvarde siffror">
                      <b>{cm(s.senaste.cm)}</b>
                      {s.sedanForsta !== null && <small>{forandring(s.sedanForsta)} sedan start</small>}
                    </span>
                  }
                  onClick={() => setOppen(s.namn)}
                />
              </li>
            ))}
          </ul>
        </Avsnitt>
      )}

      <div className="sektion">
        <button type="button" className="knapp knapp-primar knapp-bred" onClick={() => setNytt(true)}>
          <IkonPlus /> Nytt mått
        </button>
      </div>

      {nytt && <NyttMatt db={db} datum={datum} forval={(huvud?.senaste.typ as Matttyp | undefined) ?? 'midja'} onStang={() => setNytt(false)} />}
      {vald && <Mattblad db={db} serie={vald} onStang={() => setOppen(null)} />}
    </>
  )
}

/** Kurva över ett mått: punkter och linje, första och sista datumet under. */
function Mattkurva({ serie }: { serie: Mattserie['matningar'] }) {
  const B = 320
  const H = 88
  const varden = serie.map((m) => m.cm)
  const min = Math.min(...varden)
  const max = Math.max(...varden)
  const spann = max - min || 1
  const p = serie.map((m, i) => [8 + (i / Math.max(1, serie.length - 1)) * (B - 16), 8 + (1 - (m.cm - min) / spann) * (H - 16)] as const)
  const sista = p.at(-1)!
  return (
    <figure className="mattkurva">
      <svg viewBox={`0 0 ${B} ${H}`} role="img" aria-label={`${serie.length} mätningar från ${cm(varden[0]!)} till ${cm(varden.at(-1)!)}`}>
        <polyline points={p.map(([x, y]) => `${x},${y}`).join(' ')} />
        {p.slice(0, -1).map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={2.5} className="mattkurva-punkt" />
        ))}
        <circle cx={sista[0]} cy={sista[1]} r={4.5} />
      </svg>
      <figcaption className="siffror">
        <span>{formateraDatum(serie[0]!.datum, 'kort')}</span>
        <span>{formateraDatum(serie.at(-1)!.datum, 'kort')}</span>
      </figcaption>
    </figure>
  )
}

function Mattblad({ db, serie, onStang }: { db: StadigDatabas; serie: Mattserie; onStang: () => void }) {
  const [taBort, setTaBort] = useState<string | null>(null)
  return (
    <Blad rubrik={serie.namn} onStang={onStang}>
      <Statusrad>
        <Status ton="data">{cm(serie.senaste.cm)} senast</Status>
        {serie.sedanForsta !== null && <Status ton="svag">{forandring(serie.sedanForsta)} sedan första</Status>}
      </Statusrad>
      {serie.matningar.length > 1 && <Mattkurva serie={serie.matningar} />}
      <ul className="lista mattlista">
        {[...serie.matningar].reverse().map((m) => (
          <li key={m.id} className="rad siffror">
            <span>
              {formateraDatum(m.datum, 'kortMedAr')} · <b>{cm(m.cm)}</b>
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
    </Blad>
  )
}

function NyttMatt({ db, datum, forval, onStang }: { db: StadigDatabas; datum: Datum; forval: Matttyp; onStang: () => void }) {
  const [typ, setTyp] = useState<Matttyp | null>(forval)
  const [namn, setNamn] = useState('')
  const [varde, setVarde] = useState('')
  const [matdatum, setMatdatum] = useState('')
  const [fel, setFel] = useState<string | null>(null)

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
    onStang()
  }

  return (
    <Blad rubrik="Nytt mått" onStang={onStang}>
      <form onSubmit={(e) => void spara(e)} noValidate>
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
        <div className="blad-fot">
          <button type="submit" className="knapp knapp-primar knapp-bred">
            Spara mått
          </button>
        </div>
      </form>
    </Blad>
  )
}
