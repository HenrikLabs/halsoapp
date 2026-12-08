/** Import av dagslogg i radformat (datum;vikt;steg). Inget sparas utan förhandsgranskning. */
import { useRef, useState } from 'react'
import { importeraDagsloggar, planeraDagsloggimport, type Importpost } from '../db/dagslogg'
import type { StadigDatabas } from '../db/databas'
import { formateraDatum, tidpunkt, type Datum } from '../lib/datum'
import { tolkaRadformat, type Radfel } from '../lib/radformat'
import { formateraHeltal, formateraVikt } from '../lib/tal'

type Tillstand =
  | { steg: 'skriv' }
  | { steg: 'granska'; plan: Importpost[]; fel: Radfel[] }
  | { steg: 'klar'; antal: number }

function varden(vikt: number | null | undefined, steg: number | null | undefined): string {
  const delar: string[] = []
  if (vikt != null) delar.push(`${formateraVikt(vikt)} kg`)
  if (steg != null) delar.push(`${formateraHeltal(steg)} steg`)
  return delar.join(', ')
}

export function DagsloggImport({ db, idag }: { db: StadigDatabas; idag: Datum }) {
  const [text, setText] = useState('')
  const [tillstand, setTillstand] = useState<Tillstand>({ steg: 'skriv' })
  const [skrivOver, setSkrivOver] = useState(false)
  const [arbetar, setArbetar] = useState(false)
  const [fel, setFel] = useState<string | null>(null)
  const filval = useRef<HTMLInputElement>(null)

  async function granska(innehall: string) {
    setFel(null)
    const tolkning = tolkaRadformat(innehall, idag)
    if (tolkning.rader.length === 0 && tolkning.fel.length === 0) {
      setFel('Hittade inga rader. Skriv en rad per dag: 2027-01-05;80,4;6500')
      return
    }
    const befintliga = await db.dagslogg.bulkGet(tolkning.rader.map((r) => r.datum))
    const karta = new Map(befintliga.flatMap((d) => (d ? [[d.datum, d] as const] : [])))
    setSkrivOver(false)
    setTillstand({ steg: 'granska', plan: planeraDagsloggimport(karta, tolkning.rader), fel: tolkning.fel })
  }

  async function filVald(fil: File | undefined) {
    if (!fil) return
    const innehall = await fil.text()
    if (filval.current) filval.current.value = ''
    setText(innehall)
    await granska(innehall)
  }

  async function importera(plan: Importpost[]) {
    setArbetar(true)
    try {
      const antal = await importeraDagsloggar(db, plan, skrivOver, tidpunkt())
      setTillstand({ steg: 'klar', antal })
      setText('')
    } catch (e) {
      setFel(`Importen misslyckades. Ingenting har ändrats. (${(e as Error).message})`)
    } finally {
      setArbetar(false)
    }
  }

  if (tillstand.steg === 'klar') {
    return (
      <div className="ruta ruta-info" role="status">
        <p>
          Klart. {tillstand.antal === 1 ? '1 dag' : `${tillstand.antal} dagar`} är {tillstand.antal === 1 ? 'importerad' : 'importerade'}.
        </p>
        <div className="knapprad">
          <button type="button" className="knapp" onClick={() => setTillstand({ steg: 'skriv' })}>
            Importera mer
          </button>
        </div>
      </div>
    )
  }

  if (tillstand.steg === 'granska') {
    const { plan, fel: radfel } = tillstand
    const laggsTill = plan.filter((p) => p.grupp === 'laggsTill')
    const andras = plan.filter((p) => p.grupp === 'andras')
    const hoppasOver = plan.filter((p) => p.grupp === 'hoppasOver')
    const kanImportera = laggsTill.length > 0 || (andras.length > 0 && skrivOver) || andras.some((p) => Object.keys(p.tillagg).length > 0)
    return (
      <div role="group" aria-labelledby="rubrik-granska-import">
        <h3 id="rubrik-granska-import" className="sektionsrubrik">
          Granska innan du importerar
        </h3>
        <Grupp rubrik={`Läggs till (${laggsTill.length})`}>
          {laggsTill.map((p) => (
            <Postrad key={p.rad.radnummer} post={p} text={varden(p.tillagg.vikt, p.tillagg.steg)} />
          ))}
        </Grupp>
        <Grupp rubrik={`Ändras (${andras.length})`}>
          {andras.map((p) => (
            <Postrad
              key={p.rad.radnummer}
              post={p}
              text={p.andringar
                .map((a) => (a.falt === 'vikt' ? `vikt ${formateraVikt(a.fran)} → ${formateraVikt(a.till)} kg` : `steg ${formateraHeltal(a.fran)} → ${formateraHeltal(a.till)}`))
                .join(', ')}
            />
          ))}
        </Grupp>
        <Grupp rubrik={`Hoppas över, finns redan (${hoppasOver.length})`} />
        <Grupp rubrik={`Fel (${radfel.length})`}>
          {radfel.map((f) => (
            <li key={f.radnummer} className="importrad">
              <span>Rad {f.radnummer}</span>
              <span className="svag">{f.orsak}</span>
            </li>
          ))}
        </Grupp>
        {andras.length > 0 && (
          <label className="kryss">
            <input type="checkbox" checked={skrivOver} onChange={(e) => setSkrivOver(e.target.checked)} />
            Skriv över {andras.length === 1 ? '1 dag' : `${andras.length} dagar`} som redan har andra värden
          </label>
        )}
        {andras.length > 0 && !skrivOver && <p className="brodtext">Utan bocken fylls bara tomma värden i. Inget skrivs över.</p>}
        {fel && (
          <p className="felmeddelande" role="alert">
            {fel}
          </p>
        )}
        <div className="knapprad">
          <button type="button" className="knapp knapp-primar" disabled={!kanImportera || arbetar} onClick={() => void importera(plan)}>
            Importera
          </button>
          <button type="button" className="knapp knapp-text" onClick={() => setTillstand({ steg: 'skriv' })}>
            Tillbaka
          </button>
        </div>
      </div>
    )
  }

  return (
    <>
      <p className="brodtext">
        Klistra in det du har loggat någon annanstans, en rad per dag: <span className="siffror">datum;vikt;steg</span>. Tomt fält = okänt.
      </p>
      <label className="falt" style={{ marginTop: 12 }}>
        <span className="dold">Dagslogg i radformat</span>
        <textarea
          className="inmatning siffror"
          rows={4}
          placeholder={'2027-01-05;80,4;6500\n2027-01-06;;7200'}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
      </label>
      {fel && (
        <p className="felmeddelande" role="alert">
          {fel}
        </p>
      )}
      <div className="knapprad">
        <button type="button" className="knapp knapp-primar" disabled={text.trim() === ''} onClick={() => void granska(text)}>
          Granska
        </button>
        <button type="button" className="knapp" onClick={() => filval.current?.click()}>
          Välj fil
        </button>
        <input
          ref={filval}
          className="dold"
          type="file"
          accept=".txt,.csv,text/plain,text/csv"
          onChange={(e) => void filVald(e.target.files?.[0])}
        />
      </div>
    </>
  )
}

function Grupp({ rubrik, children }: { rubrik: string; children?: React.ReactNode }) {
  return (
    <div className="importgrupp">
      <p className="falt-etikett">{rubrik}</p>
      {children && <ul className="lista">{children}</ul>}
    </div>
  )
}

function Postrad({ post, text }: { post: Importpost; text: string }) {
  return (
    <li className="importrad">
      <span className="siffror">
        {formateraDatum(post.rad.datum, 'kortMedAr')} <span className="svag">{text}</span>
      </span>
      {post.rad.varningar.map((v) => (
        <span key={v} className="varning">
          {v}
        </span>
      ))}
    </li>
  )
}
