/**
 * Markera en dag eller period: sjuk, resa, fest/julbord, hård träning, dålig sömn, salt mat, annat.
 * Ett tryck på en tagg sätter eller tar bort den för dagen. Med ”Till och med” blir det en period.
 * Används i Vecka och på Idag. Morgonregistreringen har en egen rad (`Taggrad`).
 */
import { useCallback, useState } from 'react'
import { useFraga } from '../app/hooks'
import type { StadigDatabas } from '../db/databas'
import { lasTaggregler, sattDagstagg, taBortDagstagg, taBortDagstaggPaDag } from '../db/intag'
import type { Dagstagg, Taggtyp } from '../db/typer'
import { Blad } from '../komponenter/Blad'
import { arGiltigtDatum, formateraDatum, type Datum } from '../lib/datum'
import type { Andring } from '../plan/andringar'
import { TAGGTYPER, TAGG_NAMN, taggarPa, taggperiodtext, taggtext, type Taggregler } from '../plan/taggar'

type Visa = (text: string, andringar: Andring[]) => void

export function useTaggar(db: StadigDatabas): Dagstagg[] | undefined {
  return useFraga(useCallback(() => db.dagstagg.toArray(), [db]))
}

export function useTaggregler(db: StadigDatabas): Taggregler | undefined {
  return useFraga(useCallback(() => lasTaggregler(db), [db]))
}

/** Taggarna som en kort, lugn text: ”Sjuk (räknas bort) · Salt mat”. */
export function Taggtext({ taggar, regler, datum }: { taggar: readonly Dagstagg[]; regler: Taggregler | undefined; datum: Datum }) {
  const pa = taggarPa(taggar, datum)
  if (pa.length === 0) return null
  return (
    <span className="taggtext">
      {pa.map((t, i) => (
        <span key={t.id}>
          {i > 0 && ' · '}
          {taggtext(t)}
          {regler?.[t.typ] && <span className="svag"> (räknas bort)</span>}
        </span>
      ))}
    </span>
  )
}

/** Taggarna som knappar för en dag: ett tryck sätter eller tar bort. ”Annat” frågar efter en text. */
export function Taggrad({
  db,
  datum,
  taggar,
  visa,
  till = null,
  etikett,
}: {
  db: StadigDatabas
  datum: Datum
  taggar: readonly Dagstagg[]
  visa: Visa
  /** Sista dagen för en period. null = bara dagen. */
  till?: Datum | null
  etikett?: string
}) {
  const [annat, setAnnat] = useState<string | null>(null)
  const pa = taggarPa(taggar, datum)

  async function vaxla(typ: Taggtyp, text: string | null = null) {
    const finns = pa.some((t) => t.typ === typ)
    if (finns && typ !== 'annat') {
      visa(`${TAGG_NAMN[typ]} borttagen`, await taBortDagstaggPaDag(db, typ, datum))
    } else {
      visa(`Markerad: ${TAGG_NAMN[typ]}`, await sattDagstagg(db, typ, datum, till && till > datum ? till : datum, text))
    }
  }

  return (
    <fieldset className="val">
      {etikett && <legend className="falt-etikett">{etikett}</legend>}
      <div className="val-knappar">
        {TAGGTYPER.map((t) => (
          <button
            key={t}
            type="button"
            className="val-knapp"
            aria-pressed={t === 'annat' ? annat !== null || pa.some((x) => x.typ === 'annat') : pa.some((x) => x.typ === t)}
            onClick={() => (t === 'annat' ? setAnnat(annat === null ? '' : null) : void vaxla(t))}
          >
            {TAGG_NAMN[t]}
          </button>
        ))}
      </div>
      {annat !== null && (
        <div className="faltpar" style={{ marginTop: 8 }}>
          <label className="falt">
            <span className="falt-hjalp">Vad?</span>
            <input className="inmatning" value={annat} placeholder="t.ex. flytt" onChange={(e) => setAnnat(e.target.value)} autoComplete="off" />
          </label>
          <button
            type="button"
            className="knapp knapp-tonal"
            onClick={() => {
              void vaxla('annat', annat)
              setAnnat(null)
            }}
          >
            Markera
          </button>
        </div>
      )}
    </fieldset>
  )
}

/** Blad för att markera en dag eller period, med perioderna som redan berör dagen. */
export function Taggblad({ db, datum, visa, onStang }: { db: StadigDatabas; datum: Datum; visa: Visa; onStang: () => void }) {
  const taggar = useTaggar(db)
  const regler = useTaggregler(db)
  const [till, setTill] = useState('')
  const pa = taggar ? taggarPa(taggar, datum) : []
  const giltigTill = arGiltigtDatum(till) && till >= datum ? till : null

  return (
    <Blad rubrik={`Markera ${formateraDatum(datum, 'kort')}`} onStang={onStang}>
      <p className="blad-text svag">Förklarar variationer. Sjuk och resa räknas bort från analysen som standard – det ändras under Inställningar → Mat.</p>
      {taggar && <Taggrad db={db} datum={datum} taggar={taggar} visa={visa} till={giltigTill} etikett="Tryck för att markera eller ta bort" />}
      <label className="falt" style={{ marginTop: 12 }}>
        <span className="falt-etikett">Till och med (för en period, valfritt)</span>
        <input className="inmatning" type="date" value={till} min={datum} onChange={(e) => setTill(e.target.value)} />
      </label>
      {pa.length > 0 && (
        <>
          <h3 className="falt-etikett" style={{ marginTop: 16 }}>
            Markerat
          </h3>
          <ul className="meny-lista">
            {pa.map((t) => (
              <li key={t.id}>
                <button type="button" onClick={async () => visa('Markering borttagen', await taBortDagstagg(db, t))}>
                  <span>
                    {taggperiodtext(t)}
                    <small>{regler?.[t.typ] ? 'Räknas bort från analysen · ' : ''}Tryck för att ta bort hela perioden</small>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </Blad>
  )
}
