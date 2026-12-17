/**
 * Bladet för ett pass: nytt (välj typ med ett tryck, sedan tid och det som passar typen) eller ett
 * befintligt pass (ändra, Blev inte av, Ta bort). Tomma fält sparas som okända.
 * D1: ett nytt pass efter i dag planeras, och rubriken visar valt datum. Ett pass markeras som klart
 * tidigast på sin dag (`passbladVal`); skrivvägen stoppar dessutom genomförda pass efter i dag.
 */
import { useEffect, useRef, useState, type FormEvent } from 'react'
import type { StadigDatabas } from '../../db/databas'
import { FramtidaPassFel, markeraPass, planeraPass, registreraPass, senasteBassang, sparaPass, taBortPass } from '../../db/traning'
import type { Pass, Passtyp, Skala } from '../../db/typer'
import { Blad } from '../../komponenter/Blad'
import { IkonPasstyp } from '../../komponenter/Ikoner'
import { Val } from '../../komponenter/Val'
import { formateraDatum, laggTillDagar, tidpunkt, type Datum } from '../../lib/datum'
import { formateraDecimal } from '../../lib/tal'
import type { Andring } from '../../plan/andringar'
import { ANSTRANGNING_TEXT, HAR_DISTANS, misstanktGenomfort, PASSTYP_TEXT, PASSTYPER, passbladVal, STANDARD_BASSANG_M, tolkaPass, type Passfalt } from '../../traning/pass'
import { Faltrad } from '../Registrering'

export const ANSTRANGNING = ([1, 2, 3, 4, 5] as const).map((v) => ({ varde: v as Skala, text: String(v) }))

type Lage = { sort: 'nytt'; datum: Datum; idag: Datum } | { sort: 'befintligt'; pass: Pass; idag: Datum }

export function Passblad({
  db,
  lage,
  onStang,
  onSparad,
}: {
  db: StadigDatabas
  lage: Lage
  onStang: () => void
  onSparad: (text: string, andringar: Andring[]) => void
}) {
  const befintligt = lage.sort === 'befintligt' ? lage.pass : null
  const [typ, setTyp] = useState<Passtyp | null>(befintligt?.typ ?? null)
  const [datum, setDatum] = useState<Datum>(lage.sort === 'nytt' ? lage.datum : lage.pass.datum)
  const { rubrik } = passbladVal(befintligt ? { sort: 'befintligt', status: befintligt.status, namn: befintligt.namn } : { sort: 'nytt', oppnat: lage.sort === 'nytt' ? lage.datum : datum }, typ, datum, lage.idag)
  return (
    <Blad rubrik={rubrik} onStang={onStang}>
      {typ === null ? (
        <Typval onVal={setTyp} />
      ) : (
        <Passformular
          key={typ}
          db={db}
          lage={lage}
          typ={typ}
          datum={datum}
          setDatum={setDatum}
          onBytTyp={befintligt ? undefined : () => setTyp(null)}
          onSparad={onSparad}
        />
      )}
    </Blad>
  )
}

function Typval({ onVal }: { onVal: (typ: Passtyp) => void }) {
  return (
    <div className="typval" role="group" aria-label="Typ av aktivitet">
      {PASSTYPER.map((t) => (
        <button key={t} type="button" className="typval-knapp" onClick={() => onVal(t)}>
          <IkonPasstyp typ={t} />
          <span>{PASSTYP_TEXT[t]}</span>
        </button>
      ))}
    </div>
  )
}

const falttext = (v: number | null | undefined, decimaler = 0) => (v === null || v === undefined ? '' : formateraDecimal(v, decimaler).replace(/\s/g, ''))

function Passformular({
  db,
  lage,
  typ,
  datum,
  setDatum,
  onBytTyp,
  onSparad,
}: {
  db: StadigDatabas
  lage: Lage
  typ: Passtyp
  datum: Datum
  setDatum: (datum: Datum) => void
  onBytTyp?: () => void
  onSparad: (text: string, andringar: Andring[]) => void
}) {
  const pass = lage.sort === 'befintligt' ? lage.pass : null
  const [f, setF] = useState<Passfalt>({
    typ,
    minuter: falttext(pass?.varaktighetMin),
    distansKm: pass?.simning ? '' : falttext(pass?.distansKm, pass?.distansKm && !Number.isInteger(pass.distansKm) ? 1 : 0),
    langder: falttext(pass?.simning?.langder),
    bassangM: falttext(pass?.simning?.bassangM ?? STANDARD_BASSANG_M),
    anstrangning: pass?.anstrangning ?? null,
  })
  const idag = lage.idag
  const val = passbladVal(pass ? { sort: 'befintligt', status: pass.status, namn: pass.namn } : { sort: 'nytt', oppnat: lage.sort === 'nytt' ? lage.datum : datum }, typ, datum, idag)
  const [fel, setFel] = useState<Partial<Record<string, string>>>({})
  const [sparar, setSparar] = useState(false)
  const forsta = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!pass && typ === 'simning') void senasteBassang(db).then((b) => b && setF((x) => (x.bassangM === String(STANDARD_BASSANG_M) ? { ...x, bassangM: String(b) } : x)))
    forsta.current?.focus()
  }, [db, pass, typ])

  const satt = <K extends keyof Passfalt>(nyckel: K, varde: Passfalt[K]) => setF((x) => ({ ...x, [nyckel]: varde }))

  async function spara(e: FormEvent) {
    e.preventDefault()
    const t = tolkaPass(f)
    if (!t.ok) return setFel(t.fel)
    setFel({})
    setSparar(true)
    try {
      if (pass) {
        const andringar = await sparaPass(db, { ...pass, ...t.varden, datum, status: val.status, andrad: tidpunkt() }, idag)
        onSparad(val.status === 'planerad' ? 'Planen är sparad' : pass.status === 'planerad' ? 'Passet är klart' : 'Sparat', andringar)
      } else if (val.status === 'planerad') {
        onSparad(`Planerat ${formateraDatum(datum, 'kort')}`, await planeraPass(db, datum, t.varden))
      } else {
        onSparad('Aktiviteten är sparad', await registreraPass(db, datum, t.varden, tidpunkt(), idag))
      }
    } catch (e) {
      if (!(e instanceof FramtidaPassFel)) throw e
      setFel({ datum: e.message })
      setSparar(false)
    }
  }

  async function markera(status: 'ej_genomford' | 'planerad') {
    if (!pass) return
    onSparad(status === 'planerad' ? 'Tillbaka som planerat' : 'Markerat: blev inte av', await markeraPass(db, pass.id, status))
  }

  return (
    <form onSubmit={(e) => void spara(e)} noValidate>
      {onBytTyp && (
        <button type="button" className="knapp knapp-text typbyte" onClick={onBytTyp}>
          <IkonPasstyp typ={typ} /> Byt typ
        </button>
      )}
      {val.dagval && (
        <div className="segment segment-litet" role="group" aria-label="Dag">
          {[idag, laggTillDagar(idag, -1)].map((d, i) => (
            <button key={d} type="button" className="segment-knapp" aria-pressed={datum === d} onClick={() => setDatum(d)}>
              {i === 0 ? 'I dag' : 'I går'}
            </button>
          ))}
        </div>
      )}
      {pass && pass.status !== 'planerad' && <p className="datumrubrik">{formateraDatum(pass.datum, 'lang')}</p>}
      {pass && misstanktGenomfort(pass) && (
        <p className="falt-hjalp varning">
          Att granska: passet markerades som genomfört innan dagen hade kommit.{' '}
          {pass.datum > idag ? 'Spara det som planerat, eller ta bort det.' : 'Stämmer det, tryck Spara. Annars ändra eller ta bort det.'}
        </p>
      )}
      {pass && pass.status === 'planerad' && (
        <label className="falt">
          <span className="falt-etikett">Dag – ändra för att flytta passet</span>
          <input className="inmatning" type="date" value={datum} onChange={(e) => e.target.value && setDatum(e.target.value)} />
        </label>
      )}
      {pass && pass.ovningar.length > 0 && (
        <ul className="lista ovningar">
          {pass.ovningar.map((o, i) => (
            <li key={i} className="rad">
              <span>{o.namn}</span>
              <span className="svag siffror">{ovningstext(o)}</span>
            </li>
          ))}
        </ul>
      )}
      <Faltrad etikett="Tid" enhet="min" fel={fel.minuter} id="pass-min">
        <input ref={forsta} id="pass-min" className="inmatning siffror" inputMode="numeric" autoComplete="off" value={f.minuter} onChange={(e) => satt('minuter', e.target.value)} />
      </Faltrad>
      {typ === 'simning' ? (
        <>
          <Faltrad etikett="Längder" fel={fel.langder} id="pass-langder">
            <input id="pass-langder" className="inmatning siffror" inputMode="numeric" autoComplete="off" value={f.langder} onChange={(e) => satt('langder', e.target.value)} />
          </Faltrad>
          <Faltrad etikett="Bassäng" enhet="m" fel={fel.bassangM} id="pass-bassang">
            <input id="pass-bassang" className="inmatning siffror" inputMode="numeric" autoComplete="off" value={f.bassangM} onChange={(e) => satt('bassangM', e.target.value)} />
          </Faltrad>
          <Simdistans f={f} />
        </>
      ) : (
        HAR_DISTANS[typ] && (
          <Faltrad etikett="Distans" enhet="km" fel={fel.distansKm} id="pass-distans">
            <input id="pass-distans" className="inmatning siffror" inputMode="decimal" autoComplete="off" value={f.distansKm} onChange={(e) => satt('distansKm', e.target.value)} />
          </Faltrad>
        )
      )}
      <Val
        etikett="Ansträngning"
        beskrivning={f.anstrangning ? ANSTRANGNING_TEXT[f.anstrangning] : '1 = mycket lätt, 5 = mycket ansträngande'}
        alternativ={ANSTRANGNING}
        varde={f.anstrangning}
        onAndra={(v) => satt('anstrangning', v)}
      />
      {pass && (
        <div className="knapprad">
          {pass.status === 'planerad' && datum !== pass.datum && (
            <button
              type="button"
              className="knapp knapp-tonal"
              onClick={() => void sparaPass(db, { ...pass, datum, andrad: tidpunkt() }).then((a) => onSparad(`Flyttat till ${formateraDatum(datum, 'kort')}`, a))}
            >
              Flytta till {formateraDatum(datum, 'kort')}
            </button>
          )}
          {pass.status === 'planerad' && (
            <button type="button" className="knapp knapp-tonal" onClick={() => void markera('ej_genomford')}>
              Blev inte av
            </button>
          )}
          {pass.status !== 'planerad' && pass.passmallId !== null && (
            <button type="button" className="knapp knapp-tonal" onClick={() => void markera('planerad')}>
              Ångra markering
            </button>
          )}
          <button type="button" className="knapp knapp-text knapp-fara-text" onClick={() => void taBortPass(db, pass.id).then((a) => onSparad('Borttaget', a))}>
            Ta bort
          </button>
        </div>
      )}
      {fel.datum && (
        <p className="felmeddelande" role="alert">
          {fel.datum}
        </p>
      )}
      <div className="blad-fot">
        <button type="submit" className="knapp knapp-primar knapp-bred" disabled={sparar}>
          {val.knapp}
        </button>
      </div>
    </form>
  )
}

function Simdistans({ f }: { f: Passfalt }) {
  const t = tolkaPass(f)
  if (!t.ok || !t.varden.simning || t.varden.distansKm === null) return null
  return <p className="falt-hjalp siffror simdistans">= {formateraDecimal(Math.round(t.varden.distansKm * 1000), 0)} m</p>
}

export function ovningstext(o: Pass['ovningar'][number]): string {
  const delar: string[] = []
  if (o.set !== null && o.reps !== null) delar.push(`${o.set} × ${o.reps}`)
  else if (o.set !== null && o.sekunder !== null) delar.push(`${o.set} × ${o.sekunder} s`)
  else if (o.reps !== null) delar.push(`${o.reps} reps`)
  else if (o.sekunder !== null) delar.push(`${o.sekunder} s`)
  if (o.belastningKg !== null) delar.push(`${formateraDecimal(o.belastningKg, Number.isInteger(o.belastningKg) ? 0 : 1)} kg`)
  return delar.join(' · ')
}
