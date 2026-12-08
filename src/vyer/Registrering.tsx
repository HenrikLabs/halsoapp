/**
 * Morgonregistreringen och redigering av en enskild dag.
 * Morgon: *I morse* (vikt, sömn) sparas på dagens datum, *I går* (steg m.m.) på gårdagens.
 */
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import {
  byggDagsandring,
  byggMorgonregistrering,
  morgonDatum,
  sparaAndringar,
  type Lagringsandring,
} from '../db/dagslogg'
import type { StadigDatabas } from '../db/databas'
import type { Dagslogg } from '../db/typer'
import { Blad } from '../komponenter/Blad'
import { SKALA, Val } from '../komponenter/Val'
import { formateraDatum, tidpunkt, type Datum } from '../lib/datum'
import { formularFran, tolkaFormular, type Dagsformular, type Formularfel } from './registreringValidering'

export type Registreringslage = { sort: 'morgon'; idag: Datum } | { sort: 'dag'; datum: Datum }

const FOLJSAMHET = [
  { varde: 'ja', text: 'Ja' },
  { varde: 'delvis', text: 'Delvis' },
  { varde: 'nej', text: 'Nej' },
] as const

interface Laddat {
  formular: Dagsformular
  idag?: Dagslogg
  igar?: Dagslogg
  dag?: Dagslogg
}

export function Registrering({
  db,
  lage,
  onStang,
  onSparad,
}: {
  db: StadigDatabas
  lage: Registreringslage
  onStang: () => void
  onSparad: (andringar: Lagringsandring[]) => void
}) {
  const [laddat, setLaddat] = useState<Laddat | null>(null)

  useEffect(() => {
    let aktiv = true
    if (lage.sort === 'morgon') {
      const { imorse, igar } = morgonDatum(lage.idag)
      void db.dagslogg.bulkGet([imorse, igar]).then(([i, g]) => {
        if (!aktiv) return
        const formular = formularFran({
          ...g,
          vikt: i?.vikt ?? null,
          sovnTimmar: i?.sovnTimmar ?? null,
          sovnKvalitet: i?.sovnKvalitet ?? null,
        })
        setLaddat({ formular, idag: i, igar: g })
      })
    } else {
      void db.dagslogg.get(lage.datum).then((d) => aktiv && setLaddat({ formular: formularFran(d), dag: d }))
    }
    return () => {
      aktiv = false
    }
  }, [db, lage])

  const rubrik = lage.sort === 'morgon' ? 'Registrera' : formateraDatum(lage.datum, 'kortMedAr')
  return (
    <Blad rubrik={rubrik} onStang={onStang}>
      {laddat && <Formular db={db} lage={lage} laddat={laddat} onSparad={onSparad} />}
    </Blad>
  )
}

function harFrivilligt(f: Dagsformular): boolean {
  return (
    f.sovnTimmar !== '' ||
    f.sovnKvalitet !== null ||
    f.energi !== null ||
    f.hunger !== null ||
    f.mattnad !== null ||
    f.foljsamhet !== null ||
    f.kommentar !== ''
  )
}

function Formular({
  db,
  lage,
  laddat,
  onSparad,
}: {
  db: StadigDatabas
  lage: Registreringslage
  laddat: Laddat
  onSparad: (andringar: Lagringsandring[]) => void
}) {
  const [f, setF] = useState<Dagsformular>(laddat.formular)
  const [fel, setFel] = useState<Formularfel>({})
  const [sparfel, setSparfel] = useState<string | null>(null)
  const [visaMer, setVisaMer] = useState(() => harFrivilligt(laddat.formular))
  const [sparar, setSparar] = useState(false)
  const viktRef = useRef<HTMLInputElement>(null)
  const stegRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    viktRef.current?.focus()
  }, [])

  const satt = <K extends keyof Dagsformular>(nyckel: K, varde: Dagsformular[K]) => setF((x) => ({ ...x, [nyckel]: varde }))

  async function spara(e: FormEvent) {
    e.preventDefault()
    const tolkning = tolkaFormular(f)
    if (!tolkning.ok) {
      setFel(tolkning.fel)
      if (tolkning.fel.sovnTimmar) setVisaMer(true)
      return
    }
    setFel({})
    setSparar(true)
    try {
      const nu = tidpunkt()
      let andringar: Lagringsandring[]
      if (lage.sort === 'morgon') {
        andringar = byggMorgonregistrering(lage.idag, laddat.idag, laddat.igar, tolkning.falt, nu)
      } else {
        const a = byggDagsandring(lage.datum, laddat.dag, tolkning.falt, nu)
        andringar = a ? [a] : []
      }
      await sparaAndringar(db, andringar)
      onSparad(andringar)
    } catch (err) {
      setSparfel(`Det gick inte att spara: ${(err as Error).message}`)
      setSparar(false)
    }
  }

  const morgon = lage.sort === 'morgon'
  const { imorse, igar } = morgon ? morgonDatum(lage.idag) : { imorse: lage.datum, igar: lage.datum }

  const viktfalt = (
    <Faltrad etikett="Vikt" enhet="kg" fel={fel.vikt} id="reg-vikt">
      <input
        id="reg-vikt"
        ref={viktRef}
        className="inmatning siffror"
        inputMode="decimal"
        enterKeyHint="next"
        autoComplete="off"
        value={f.vikt}
        aria-invalid={fel.vikt ? true : undefined}
        onChange={(e) => satt('vikt', e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault()
            stegRef.current?.focus()
          }
        }}
      />
    </Faltrad>
  )
  const stegfalt = (
    <>
      <Faltrad etikett="Steg" fel={fel.steg} id="reg-steg">
        <input
          id="reg-steg"
          ref={stegRef}
          className="inmatning siffror"
          inputMode="numeric"
          enterKeyHint="done"
          autoComplete="off"
          value={f.steg}
          aria-invalid={fel.steg ? true : undefined}
          onChange={(e) => satt('steg', e.target.value)}
        />
      </Faltrad>
      {f.steg.trim() !== '' && (
        <label className="kryss">
          <input type="checkbox" checked={f.stegUppskattat} onChange={(e) => satt('stegUppskattat', e.target.checked)} />
          Uppskattat antal
        </label>
      )}
    </>
  )
  const sovnfalt = (
    <>
      <Faltrad etikett="Sömn" enhet="tim" fel={fel.sovnTimmar} id="reg-sovn">
        <input
          id="reg-sovn"
          className="inmatning siffror"
          inputMode="decimal"
          autoComplete="off"
          value={f.sovnTimmar}
          onChange={(e) => satt('sovnTimmar', e.target.value)}
        />
      </Faltrad>
      <Val etikett="Hur sov du?" beskrivning="1 = dåligt, 5 = bra" alternativ={SKALA} varde={f.sovnKvalitet} onAndra={(v) => satt('sovnKvalitet', v)} />
    </>
  )
  const igarFrivilligt = (
    <>
      <Val etikett={morgon ? 'Följde du kostplanen i går?' : 'Följde du kostplanen?'} alternativ={FOLJSAMHET} varde={f.foljsamhet} onAndra={(v) => satt('foljsamhet', v)} />
      <Val etikett="Energi" beskrivning="1 = låg, 5 = hög" alternativ={SKALA} varde={f.energi} onAndra={(v) => satt('energi', v)} />
      <Val etikett="Hunger" beskrivning="1 = lite, 5 = mycket" alternativ={SKALA} varde={f.hunger} onAndra={(v) => satt('hunger', v)} />
      <Val etikett="Mättnad efter måltiderna" beskrivning="1 = lite, 5 = mycket" alternativ={SKALA} varde={f.mattnad} onAndra={(v) => satt('mattnad', v)} />
      <label className="falt">
        <span className="falt-etikett">Kommentar</span>
        <textarea className="inmatning" rows={2} value={f.kommentar} onChange={(e) => satt('kommentar', e.target.value)} />
      </label>
    </>
  )

  return (
    <form onSubmit={(e) => void spara(e)} noValidate>
      {morgon ? (
        <>
          <p className="datumrubrik">I morse · {formateraDatum(imorse, 'kort')}</p>
          {viktfalt}
          {visaMer && sovnfalt}
          <p className="datumrubrik">I går · {formateraDatum(igar, 'kort')}</p>
          {stegfalt}
          {visaMer && igarFrivilligt}
        </>
      ) : (
        <>
          {viktfalt}
          {stegfalt}
          {visaMer && (
            <>
              {sovnfalt}
              {igarFrivilligt}
            </>
          )}
        </>
      )}
      {!visaMer && (
        <button type="button" className="knapp knapp-text mer" onClick={() => setVisaMer(true)}>
          + Sömn, energi, hunger m.m.
        </button>
      )}
      {sparfel && (
        <p className="felmeddelande" role="alert">
          {sparfel}
        </p>
      )}
      <div className="blad-fot">
        <button type="submit" className="knapp knapp-primar knapp-bred" disabled={sparar}>
          Spara
        </button>
      </div>
    </form>
  )
}

function Faltrad({
  etikett,
  enhet,
  fel,
  id,
  children,
}: {
  etikett: string
  enhet?: string
  fel?: string
  id: string
  children: ReactNode
}) {
  return (
    <div className="faltrad">
      <label className="faltrad-etikett" htmlFor={id}>
        {etikett}
      </label>
      <div className="faltrad-inmatning">
        {children}
        {enhet && <span className="enhet">{enhet}</span>}
      </div>
      {fel && (
        <p className="felmeddelande faltrad-fel" role="alert">
          {fel}
        </p>
      )}
    </div>
  )
}
