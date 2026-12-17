/**
 * Lägg till många bilder på en gång. Filnamnen matchas mot recepten och visas
 * innan något sparas. Bilderna komprimeras en i taget och sparas bara i telefonen.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useFraga } from '../../app/hooks'
import { hashForVy, tillbaka } from '../../app/navigering'
import type { StadigDatabas } from '../../db/databas'
import { sparaReceptbild } from '../../db/recept'
import { IkonTillbaka } from '../../komponenter/Ikoner'
import { formateraBytes } from '../../lib/tal'
import { komprimeraBild } from '../../recept/bildkomprimering'
import { bildvarningar } from '../../recept/bildfil'
import { forvaltBildval, matchaBilder, type Bildmatchning } from '../../recept/bildmatchning'

interface Rad {
  fil: File
  matchning: Bildmatchning
  receptId: string | null
  vald: boolean
}

type Sparning = { steg: 'vila' } | { steg: 'arbetar'; klara: number; totalt: number } | { steg: 'klar'; sparade: number; bytes: number; fel: { fil: string; fel: string }[] }

const STATUSTEXT: Record<Bildmatchning['status'], string> = {
  saker: 'Samma namn',
  forslag: 'Förslag – kontrollera',
  flera: 'Flera möjliga – välj',
  ingen: 'Ingen träff – välj eller hoppa över',
}

export function Bilder({ db }: { db: StadigDatabas }) {
  const recept = useFraga(useCallback(() => db.recept.filter((r) => !r.arkiverad).toArray(), [db]))
  const medBild = useFraga(useCallback(() => db.receptminiatyr.toCollection().primaryKeys(), [db]))
  const [rader, setRader] = useState<Rad[]>([])
  const [sparning, setSparning] = useState<Sparning>({ steg: 'vila' })
  const filval = useRef<HTMLInputElement>(null)

  const sorterade = useMemo(() => [...(recept ?? [])].sort((a, b) => a.namn.localeCompare(b.namn, 'sv')), [recept])
  const namn = useMemo(() => new Map(sorterade.map((r) => [r.id, r.namn])), [sorterade])
  const harBild = useMemo(() => new Set(medBild ?? []), [medBild])

  if (!recept || !medBild) return null

  function filerValda(lista: FileList | null) {
    // Kopiera listan först: när fältet töms töms också FileList-objektet.
    const filer = [...(lista ?? [])].filter((f) => f.type === '' || f.type.startsWith('image/'))
    if (filval.current) filval.current.value = ''
    if (filer.length === 0) return
    const matchningar = matchaBilder(
      filer.map((f) => f.name),
      sorterade,
    )
    setSparning({ steg: 'vila' })
    setRader(
      filer.map((fil, i) => {
        const m = matchningar[i] as Bildmatchning
        // S3: bara en säker träff till ett recept utan foto är förvald.
        return { fil, matchning: m, receptId: m.receptId, vald: forvaltBildval(m, (id) => harBild.has(id)) }
      }),
    )
  }

  function andra(index: number, andring: Partial<Rad>) {
    setRader((r) => r.map((rad, i) => (i === index ? { ...rad, ...andring } : rad)))
  }

  const valda = rader.filter((r) => r.vald && r.receptId !== null)
  const receptRaknare = new Map<string, number>()
  for (const r of valda) receptRaknare.set(r.receptId as string, (receptRaknare.get(r.receptId as string) ?? 0) + 1)
  const krockar = [...receptRaknare.values()].some((n) => n > 1)
  const ersatter = valda.filter((r) => harBild.has(r.receptId as string)).length

  async function spara() {
    const att = valda.map((r) => ({ fil: r.fil, receptId: r.receptId as string }))
    setSparning({ steg: 'arbetar', klara: 0, totalt: att.length })
    const fel: { fil: string; fel: string }[] = []
    let sparade = 0
    let bytes = 0
    for (const [i, { fil, receptId }] of att.entries()) {
      try {
        const bild = await komprimeraBild(fil, fil.name)
        await sparaReceptbild(db, receptId, bild)
        sparade++
        bytes += bild.bytes + bild.miniatyrBytes
      } catch (e) {
        fel.push({ fil: fil.name, fel: (e as Error).message })
      }
      setSparning({ steg: 'arbetar', klara: i + 1, totalt: att.length })
    }
    setRader([])
    setSparning({ steg: 'klar', sparade, bytes, fel })
  }

  return (
    <main className="sida">
      <button type="button" className="tillbaka" onClick={() => tillbaka('recept')}>
        <IkonTillbaka /> Recept
      </button>
      <header className="sidhuvud">
        <h1>Lägg till bilder</h1>
      </header>

      {sparning.steg === 'arbetar' && (
        <div role="status">
          <p className="brodtext siffror">
            Komprimerar och sparar bild {sparning.klara} av {sparning.totalt} …
          </p>
          <progress className="forlopp" max={sparning.totalt} value={sparning.klara} />
        </div>
      )}

      {sparning.steg === 'klar' && (
        <div className="ruta ruta-info" role="status" style={{ marginBottom: 16 }}>
          <p>
            Klart. {sparning.sparade === 1 ? '1 bild är sparad' : `${sparning.sparade} bilder är sparade`} ({formateraBytes(sparning.bytes)}).
          </p>
          {sparning.fel.map((f) => (
            <p key={f.fil} className="varning">
              {f.fil}: {f.fel}
            </p>
          ))}
          <div className="knapprad">
            <a className="knapp" href={hashForVy('recept')}>
              Till recepten
            </a>
          </div>
        </div>
      )}

      {sparning.steg !== 'arbetar' && rader.length === 0 && (
        <>
          <p className="brodtext">
            Välj bilder från telefonens galleri eller filer. Appen matchar dem mot recepten via filnamnet: först mot receptets
            bildfil, sedan mot namnet – <span className="siffror">kycklinggratang.jpg</span> hamnar på Kycklinggratäng. Du ser
            matchningen innan något sparas.
          </p>
          <p className="brodtext">Bilderna komprimeras kraftigt (cirka 50 kB styck), sparas bara i telefonen och följer med i säkerhetskopian.</p>
          <div className="knapprad">
            <button type="button" className="knapp knapp-primar" onClick={() => filval.current?.click()}>
              Välj bilder
            </button>
          </div>
        </>
      )}
      <input ref={filval} className="dold" type="file" accept="image/*" multiple onChange={(e) => filerValda(e.target.files)} />

      {rader.length > 0 && sparning.steg !== 'arbetar' && (
        <>
          <p className="brodtext siffror">
            {rader.length} bilder · {valda.length} valda
          </p>
          <ul className="lista">
            {rader.map((rad, i) => (
              <Bildrad
                key={`${rad.fil.name}-${i}`}
                rad={rad}
                db={db}
                recept={sorterade}
                namn={namn}
                harBild={rad.receptId !== null && harBild.has(rad.receptId)}
                krock={rad.vald && rad.receptId !== null && (receptRaknare.get(rad.receptId) ?? 0) > 1}
                onAndra={(a) => andra(i, a)}
                onValjRecept={(id) => andra(i, { receptId: id, vald: id !== null && !harBild.has(id) })}
              />
            ))}
          </ul>
          {krockar && (
            <p className="felmeddelande" role="alert">
              Två bilder är valda för samma recept. Välj bort en av dem.
            </p>
          )}
          <div className="fast-fot">
            <div className="knapprad">
              <button type="button" className="knapp knapp-primar knapp-stor" disabled={valda.length === 0 || krockar} onClick={() => void spara()}>
                Spara {valda.length === 1 ? '1 bild' : `${valda.length} bilder`}
                {ersatter > 0 ? ` (${ersatter} ersätter)` : ''}
              </button>
              <button type="button" className="knapp" onClick={() => setRader([])}>
                Avbryt
              </button>
            </div>
          </div>
        </>
      )}
    </main>
  )
}

/** Visar den valda filen direkt från telefonen, utan att läsa in den i appens minne. */
function Forhandsbild({ fil }: { fil: File }) {
  const bild = useRef<HTMLImageElement>(null)
  useEffect(() => {
    const url = URL.createObjectURL(fil)
    if (bild.current) bild.current.src = url
    return () => URL.revokeObjectURL(url)
  }, [fil])
  return <img ref={bild} className="miniatyr" alt="" decoding="async" />
}

/** S3: receptets nuvarande bild, så att den kan jämföras med den nya innan den ersätts. */
function NuvarandeBild({ db, receptId, receptnamn }: { db: StadigDatabas; receptId: string; receptnamn: string }) {
  const miniatyr = useFraga(useCallback(() => db.receptminiatyr.get(receptId), [db, receptId]))
  if (!miniatyr) return null
  return <img className="miniatyr" src={miniatyr.bild} alt={`Nuvarande bild för ${receptnamn}`} decoding="async" />
}

function Bildrad({
  db,
  rad,
  recept,
  namn,
  harBild,
  krock,
  onAndra,
  onValjRecept,
}: {
  db: StadigDatabas
  rad: Rad
  recept: { id: string; namn: string }[]
  namn: Map<string, string>
  harBild: boolean
  krock: boolean
  onAndra: (a: Partial<Rad>) => void
  /** S3: ett manuellt valt recept som redan har foto bockas inte i automatiskt. */
  onValjRecept: (receptId: string | null) => void
}) {
  const { matchning: m } = rad
  const andratt = rad.receptId !== m.receptId
  const kandidater = m.kandidater.filter((id) => namn.has(id))
  return (
    <li className="bildrad">
      <input
        type="checkbox"
        aria-label={`Spara ${rad.fil.name}`}
        checked={rad.vald}
        disabled={rad.receptId === null}
        onChange={(e) => onAndra({ vald: e.target.checked })}
      />
      <Forhandsbild fil={rad.fil} />
      <span style={{ minWidth: 0 }}>
        <span className="bildrad-fil">{rad.fil.name}</span>
        <select
          aria-label={`Recept för ${rad.fil.name}`}
          value={rad.receptId ?? ''}
          onChange={(e) => onValjRecept(e.target.value || null)}
        >
          <option value="">Inget recept – hoppa över</option>
          {kandidater.length > 0 && (
            <optgroup label="Troligast">
              {kandidater.map((id) => (
                <option key={`k-${id}`} value={id}>
                  {namn.get(id)}
                </option>
              ))}
            </optgroup>
          )}
          <optgroup label="Alla recept">
            {recept.map((r) => (
              <option key={r.id} value={r.id}>
                {r.namn}
              </option>
            ))}
          </optgroup>
        </select>
        <span className={m.status === 'saker' && !andratt ? 'svag' : 'varning'} style={{ display: 'block', marginTop: 2 }}>
          {andratt ? 'Valt av dig' : m.via === 'bildfil' && m.status === 'saker' ? 'Samma bildfil' : STATUSTEXT[m.status]}
          {m.sammaReceptSom !== null && !andratt ? ' · samma recept som en annan bild' : ''}
          {harBild && rad.vald ? ' · ersätter nuvarande bild' : ''}
          {harBild && !rad.vald ? ' · har redan en bild – bocka i för att ersätta den' : ''}
          {krock ? ' · två bilder till samma recept' : ''}
        </span>
        {harBild && rad.receptId !== null && (
          <span className="bildrad-nuvarande">
            <NuvarandeBild db={db} receptId={rad.receptId} receptnamn={namn.get(rad.receptId) ?? ''} />
            <span className="svag">Nuvarande bild för {namn.get(rad.receptId)}</span>
          </span>
        )}
        {m.notis && !andratt && (
          <span className="svag" style={{ display: 'block' }}>
            {m.notis}
          </span>
        )}
        {bildvarningar(rad.fil.name, rad.fil.type).map((v) => (
          <span key={v} className="varning" style={{ display: 'block' }}>
            {v}
          </span>
        ))}
      </span>
    </li>
  )
}
