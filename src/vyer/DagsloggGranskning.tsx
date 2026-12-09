/** Förhandsgranskning av dagsloggar (radformat eller JSON). Inget sparas utan bekräftelse. */
import { useEffect, useState, type ReactNode } from 'react'
import { importeraDagsloggar, planeraDagsloggimport, type Importpost } from '../db/dagslogg'
import type { StadigDatabas } from '../db/databas'
import { formateraDatum, tidpunkt } from '../lib/datum'
import type { Radfel, Radformatrad } from '../lib/radformat'
import { formateraHeltal, formateraVikt } from '../lib/tal'

function varden(vikt: number | null | undefined, steg: number | null | undefined): string {
  const delar: string[] = []
  if (vikt != null) delar.push(`${formateraVikt(vikt)} kg`)
  if (steg != null) delar.push(`${formateraHeltal(steg)} steg`)
  return delar.join(', ')
}

export function DagsloggGranskning({
  db,
  rader,
  fel: radfel,
  onKlar,
}: {
  db: StadigDatabas
  rader: Radformatrad[]
  fel: Radfel[]
  onKlar: (antal: number) => void
}) {
  const [plan, setPlan] = useState<Importpost[] | null>(null)
  const [skrivOver, setSkrivOver] = useState(false)
  const [arbetar, setArbetar] = useState(false)
  const [fel, setFel] = useState<string | null>(null)

  useEffect(() => {
    let aktiv = true
    void db.dagslogg.bulkGet(rader.map((r) => r.datum)).then((befintliga) => {
      if (!aktiv) return
      const karta = new Map(befintliga.flatMap((d) => (d ? [[d.datum, d] as const] : [])))
      setPlan(planeraDagsloggimport(karta, rader))
    })
    return () => {
      aktiv = false
    }
  }, [db, rader])

  if (!plan) return null

  async function importera(p: Importpost[]) {
    setArbetar(true)
    try {
      onKlar(await importeraDagsloggar(db, p, skrivOver, tidpunkt()))
    } catch (e) {
      setFel(`Importen misslyckades. Ingenting har ändrats. (${(e as Error).message})`)
    } finally {
      setArbetar(false)
    }
  }

  const laggsTill = plan.filter((p) => p.grupp === 'laggsTill')
  const andras = plan.filter((p) => p.grupp === 'andras')
  const hoppasOver = plan.filter((p) => p.grupp === 'hoppasOver')
  const kanImportera = laggsTill.length > 0 || (andras.length > 0 && skrivOver) || andras.some((p) => Object.keys(p.tillagg).length > 0)
  return (
    <div role="group" aria-label="Dagsloggar att importera">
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
        {radfel.map((f, i) => (
          <li key={`${f.radnummer}-${i}`} className="importrad">
            <span>Rad {f.radnummer}</span>
            <span className="svag">{f.orsak}</span>
          </li>
        ))}
      </Grupp>
      {andras.length > 0 && (
        <label className="kryss" style={{ marginTop: 8 }}>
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
          Importera dagsloggar
        </button>
      </div>
    </div>
  )
}

export function Grupp({ rubrik, children }: { rubrik: string; children?: ReactNode }) {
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
