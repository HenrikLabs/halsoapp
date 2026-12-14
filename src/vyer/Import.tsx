/**
 * Samlad import: klistra in text från AI-coachen eller välj en eller flera filer.
 * Recept, veckomenyer, träningsprogram och dagsloggar förhandsgranskas – inget sparas förrän du trycker Importera.
 */
import { useRef, useState } from 'react'
import { useIdag } from '../app/hooks'
import { hashForVy, tillbaka } from '../app/navigering'
import type { StadigDatabas } from '../db/databas'
import { importeraRecept } from '../db/recept'
import { IkonTillbaka } from '../komponenter/Ikoner'
import type { Radfel, Radformatrad } from '../lib/radformat'
import {
  TYPNAMN,
  paverkanText,
  planeradPaverkan,
  planeraReceptimport,
  samladeDagsloggar,
  slaIhop,
  tillampaReceptval,
  tolkaImporttext,
  valideraRecept,
  type Dubblettval,
  type Importtyp,
  type Receptpost,
  type Texttolkning,
} from '../recept/import'
import { tidpunkt } from '../lib/datum'
import { DagsloggGranskning, Grupp } from './DagsloggGranskning'
import { VeckomenyGranskning } from './VeckomenyGranskning'
import { useAngra } from './vecka/stod'
import type { Andring } from '../plan/andringar'
import { KopieraInstruktion } from './recept/KopieraInstruktion'
import { SondagRad } from './sondag/stod'
import { TraningsprogramGranskning } from './traning/TraningsprogramGranskning'

interface Granskning {
  tolkning: Texttolkning
  plan: Receptpost[]
  veckomenyer: unknown[]
  importrecept: string[]
  dagslogg: { rader: Radformatrad[]; fel: Radfel[] }
  traningsprogram: unknown[]
  ovriga: { typ: Importtyp; antal: number }[]
}

type Antal = { recept: number; dagar: number; maltider: number; traningsprogram: number }
type Tillstand = { steg: 'skriv' } | { steg: 'granska'; granskning: Granskning } | ({ steg: 'klar' } & Antal)

const VAL: { varde: Dubblettval; text: string }[] = [
  { varde: 'hoppaOver', text: 'Hoppa över' },
  { varde: 'ersatt', text: 'Ersätt' },
  { varde: 'kopia', text: 'Kopia' },
]

const SENARE: Partial<Record<Importtyp, string>> = {
  program: 'i en senare version',
}

/** Planerade tillagningar och måltider per recept – det som får nya värden om ett recept ersätts. */
async function lasPlaneradPaverkan(db: StadigDatabas) {
  const tillagningar = await db.tillagning.where('status').equals('planerad').toArray()
  const portioner = tillagningar.length === 0 ? [] : await db.portion.where('tillagningId').anyOf(tillagningar.map((t) => t.id)).toArray()
  const maltider = portioner.length === 0 ? [] : await db.maltid.where('innehall.portionId').anyOf(portioner.map((p) => p.id)).toArray()
  return planeradPaverkan(tillagningar, portioner, maltider)
}

export function Import({ db }: { db: StadigDatabas }) {
  const idag = useIdag()
  const [text, setText] = useState('')
  const [tillstand, setTillstand] = useState<Tillstand>({ steg: 'skriv' })
  const [standardval, setStandardval] = useState<Dubblettval>('hoppaOver')
  const [egnaVal, setEgnaVal] = useState<Map<number, Dubblettval>>(new Map())
  const [arbetar, setArbetar] = useState(false)
  const [fel, setFel] = useState<string | null>(null)
  const [importerade, setImporterade] = useState<Antal>({ recept: 0, dagar: 0, maltider: 0, traningsprogram: 0 })
  const { visa, kvitto } = useAngra(db)
  const filval = useRef<HTMLInputElement>(null)

  async function granska(texter: string[]) {
    setFel(null)
    const tolkning = slaIhop(texter.map(tolkaImporttext))
    const veckomenyer = tolkning.kuvert.filter((k) => k.typ === 'veckomeny').flatMap((k) => k.data)
    // Recept i en veckomeny granskas och importeras som vanliga recept.
    const receptdata = [
      ...tolkning.kuvert.filter((k) => k.typ === 'recept').flatMap((k) => k.data),
      ...veckomenyer.flatMap((v) => (typeof v === 'object' && v !== null && Array.isArray((v as { recept?: unknown }).recept) ? (v as { recept: unknown[] }).recept : [])),
    ]
    const nu = tidpunkt()
    const valideringar = receptdata.map((d, i) => valideraRecept(d, i + 1, nu, () => crypto.randomUUID()))
    const importrecept = valideringar.filter((v) => v.fel.length === 0).map((v) => v.namn)
    const plan = planeraReceptimport(await db.recept.toArray(), valideringar, await lasPlaneradPaverkan(db))
    const dagslogg = samladeDagsloggar(tolkning, idag)
    const traningsprogram = tolkning.kuvert.filter((k) => k.typ === 'traningsprogram').flatMap((k) => k.data)
    const ovriga = (['program'] as const)
      .map((typ) => ({ typ, antal: tolkning.kuvert.filter((k) => k.typ === typ).reduce((s, k) => s + k.data.length, 0) }))
      .filter((o) => o.antal > 0)
    if (
      plan.length === 0 &&
      veckomenyer.length === 0 &&
      traningsprogram.length === 0 &&
      dagslogg.rader.length === 0 &&
      dagslogg.fel.length === 0 &&
      ovriga.length === 0 &&
      tolkning.fel.length === 0
    ) {
      setFel('Hittade inget att importera. Klistra in hela svaret från AI-coachen, med kodblocket.')
      return
    }
    setStandardval('hoppaOver')
    setEgnaVal(new Map())
    setImporterade({ recept: 0, dagar: 0, maltider: 0, traningsprogram: 0 })
    setTillstand({ steg: 'granska', granskning: { tolkning, plan, veckomenyer, importrecept, dagslogg, traningsprogram, ovriga } })
  }

  async function filerValda(filer: FileList | null) {
    if (!filer || filer.length === 0) return
    const texter = await Promise.all([...filer].map((f) => f.text()))
    if (filval.current) filval.current.value = ''
    await granska(texter)
  }

  async function klistraIn() {
    try {
      const urklipp = await navigator.clipboard.readText()
      if (urklipp.trim() !== '') {
        setText(urklipp)
        await granska([urklipp])
      }
    } catch {
      setFel('Appen fick inte läsa urklipp. Håll fingret i rutan och välj Klistra in.')
    }
  }

  async function importeraReceptPlan(plan: Receptpost[]) {
    setArbetar(true)
    setFel(null)
    try {
      const befintliga = await db.recept.toArray()
      const skrivning = tillampaReceptval(plan, (p) => egnaVal.get(p.validering.nummer) ?? standardval, befintliga)
      const antal = await importeraRecept(db, skrivning)
      klar({ recept: antal })
    } catch (e) {
      setFel(`Importen misslyckades. Ingenting har ändrats. (${(e as Error).message})`)
    } finally {
      setArbetar(false)
    }
  }

  function klar(andring: Partial<Antal>) {
    const ny = { ...importerade, ...andring }
    setImporterade(ny)
    const g = tillstand.steg === 'granska' ? tillstand.granskning : null
    const receptKvar = g !== null && g.plan.length > 0 && andring.recept === undefined && ny.recept === 0
    const dagarKvar = g !== null && g.dagslogg.rader.length > 0 && andring.dagar === undefined && ny.dagar === 0
    const menyKvar = g !== null && g.veckomenyer.length > 0 && andring.maltider === undefined && ny.maltider === 0
    const programKvar = g !== null && g.traningsprogram.length > 0 && andring.traningsprogram === undefined && ny.traningsprogram === 0
    if (!receptKvar && !dagarKvar && !menyKvar && !programKvar) {
      setText('')
      setTillstand({ steg: 'klar', ...ny })
    }
  }

  return (
    <main className="sida">
      <SondagRad db={db} />
      <button type="button" className="tillbaka" onClick={() => tillbaka('recept')}>
        <IkonTillbaka /> Tillbaka
      </button>
      <header className="sidhuvud">
        <h1>Importera</h1>
      </header>

      {tillstand.steg === 'klar' && (
        <div className="ruta ruta-info" role="status">
          <p>
            Klart.
            {tillstand.recept > 0 && ` ${tillstand.recept === 1 ? '1 recept är importerat' : `${tillstand.recept} recept är importerade`}.`}
            {tillstand.dagar > 0 && ` ${tillstand.dagar === 1 ? '1 dag' : `${tillstand.dagar} dagar`} i dagsloggen.`}
            {tillstand.maltider > 0 && ' Veckomenyn finns i Vecka.'}
            {tillstand.traningsprogram > 0 && ' Träningsprogrammets pass ligger i Vecka.'}
            {tillstand.recept === 0 && tillstand.dagar === 0 && tillstand.maltider === 0 && tillstand.traningsprogram === 0 && ' Inget behövde ändras.'}
          </p>
          <div className="knapprad">
            {tillstand.maltider > 0 || tillstand.traningsprogram > 0 ? (
              <a className="knapp knapp-primar" href={hashForVy('vecka')}>
                Visa veckan
              </a>
            ) : (
              <a className="knapp knapp-primar" href={hashForVy('recept')}>
                Visa recepten
              </a>
            )}
            <button type="button" className="knapp" onClick={() => setTillstand({ steg: 'skriv' })}>
              Importera mer
            </button>
          </div>
        </div>
      )}

      {tillstand.steg === 'skriv' && (
        <>
          <p className="brodtext">
            Klistra in svaret från din AI-coach – recept, veckomeny, träningsprogram eller dagslogg i radformat <span className="siffror">2027-01-05;80,4;6500</span>. Du får se
            allt innan något sparas.
          </p>
          <label className="falt" style={{ marginTop: 12 }}>
            <span className="dold">Text att importera</span>
            <textarea
              className="inmatning"
              rows={7}
              placeholder="Klistra in här"
              value={text}
              onChange={(e) => setText(e.target.value)}
              style={{ fontSize: 15 }}
            />
          </label>
          {fel && (
            <p className="felmeddelande" role="alert">
              {fel}
            </p>
          )}
          <div className="knapprad">
            {text.trim() === '' ? (
              <button type="button" className="knapp knapp-primar" onClick={() => void klistraIn()}>
                Klistra in och granska
              </button>
            ) : (
              <button type="button" className="knapp knapp-primar" onClick={() => void granska([text])}>
                Granska
              </button>
            )}
            <button type="button" className="knapp" onClick={() => filval.current?.click()}>
              Välj filer
            </button>
            <input
              ref={filval}
              className="dold"
              type="file"
              multiple
              accept=".json,.txt,.csv,application/json,text/plain,text/csv"
              onChange={(e) => void filerValda(e.target.files)}
            />
          </div>
          <section className="sektion" style={{ marginTop: 24 }} aria-labelledby="rubrik-coach">
            <h2 id="rubrik-coach" className="sektionsrubrik">
              Till AI-coachen
            </h2>
            <p className="brodtext" style={{ marginBottom: 12 }}>
              Instruktionen berättar för coachen hur recepten ska skrivas så att appen kan läsa dem.
            </p>
            <div className="knapprad" style={{ marginTop: 0 }}>
              <KopieraInstruktion />
            </div>
          </section>
        </>
      )}

      {tillstand.steg === 'granska' && (
        <Granskningsvy
          db={db}
          g={tillstand.granskning}
          standardval={standardval}
          onStandardval={(v) => {
            setStandardval(v)
            setEgnaVal(new Map())
          }}
          egnaVal={egnaVal}
          onEgetVal={(nummer, v) => setEgnaVal((m) => new Map(m).set(nummer, v))}
          arbetar={arbetar}
          fel={fel}
          receptKlara={importerade.recept > 0}
          dagarKlara={importerade.dagar > 0}
          menyKlar={importerade.maltider > 0}
          programKlart={importerade.traningsprogram > 0}
          idag={idag}
          onProgramKlart={(antal) => klar({ traningsprogram: Math.max(1, antal) })}
          onImporteraRecept={(plan) => void importeraReceptPlan(plan)}
          onDagarKlara={(antal) => klar({ dagar: antal })}
          onMenyKlar={(antal, andringar) => {
            visa('Veckomenyn är importerad', andringar)
            klar({ maltider: Math.max(1, antal) })
          }}
          onTillbaka={() => setTillstand({ steg: 'skriv' })}
        />
      )}
      {kvitto}
    </main>
  )
}

function Granskningsvy({
  db,
  g,
  standardval,
  onStandardval,
  egnaVal,
  onEgetVal,
  arbetar,
  fel,
  receptKlara,
  dagarKlara,
  menyKlar,
  programKlart,
  idag,
  onProgramKlart,
  onImporteraRecept,
  onDagarKlara,
  onMenyKlar,
  onTillbaka,
}: {
  programKlart: boolean
  idag: string
  onProgramKlart: (antal: number) => void
  db: StadigDatabas
  g: Granskning
  standardval: Dubblettval
  onStandardval: (v: Dubblettval) => void
  egnaVal: Map<number, Dubblettval>
  onEgetVal: (nummer: number, v: Dubblettval) => void
  arbetar: boolean
  fel: string | null
  receptKlara: boolean
  dagarKlara: boolean
  menyKlar: boolean
  onImporteraRecept: (plan: Receptpost[]) => void
  onDagarKlara: (antal: number) => void
  onMenyKlar: (antal: number, andringar: Andring[]) => void
  onTillbaka: () => void
}) {
  const { tolkning: t, plan } = g
  const laggsTill = plan.filter((p) => p.grupp === 'laggsTill')
  const dubbletter = plan.filter((p): p is Extract<Receptpost, { grupp: 'dubblett' }> => p.grupp === 'dubblett')
  const hoppasOver = plan.filter((p): p is Extract<Receptpost, { grupp: 'hoppasOver' }> => p.grupp === 'hoppasOver')
  const felposter = plan.filter((p) => p.grupp === 'fel')
  const valFor = (p: Receptpost) => egnaVal.get(p.validering.nummer) ?? standardval
  const antal = laggsTill.length + dubbletter.filter((p) => valFor(p) !== 'hoppaOver').length

  const okanda = new Map<string, number>()
  for (const p of plan) for (const f of p.validering.okandaFalt) okanda.set(f, (okanda.get(f) ?? 0) + 1)

  return (
    <div>
      <h2 className="sektionsrubrik">Granska innan du importerar</h2>
      {t.rattningar.length > 0 && (
        <div className="ruta ruta-info" style={{ marginBottom: 12 }}>
          <p>Texten har rättats för att kunna läsas:</p>
          {t.rattningar.map((r) => (
            <p key={r} className="svag">
              {r}
            </p>
          ))}
        </div>
      )}
      {[...t.fel, ...t.varningar].map((v, i) => (
        <p key={i} className={i < t.fel.length ? 'felmeddelande' : 'varning'} style={{ margin: '4px 0' }}>
          {v}
        </p>
      ))}
      {g.ovriga.map((o) => (
        <p key={o.typ} className="ruta" style={{ margin: '8px 0' }}>
          {TYPNAMN[o.typ]} ({o.antal}) kan importeras {SENARE[o.typ] ?? 'senare'}. Inget av det sparas nu.
        </p>
      ))}

      {plan.length > 0 && !receptKlara && (
        <section className="sektion" aria-labelledby="rubrik-receptimport">
          <h3 id="rubrik-receptimport" className="sektionsrubrik">
            Recept ({plan.length})
          </h3>
          <Grupp rubrik={`Läggs till (${laggsTill.length})`}>
            {laggsTill.map((p) => (
              <Receptrad key={p.validering.nummer} namn={p.validering.namn} varningar={p.validering.varningar} />
            ))}
          </Grupp>

          {dubbletter.length > 0 && (
            <div className="importgrupp">
              <p className="falt-etikett">Finns redan med annat innehåll ({dubbletter.length})</p>
              <fieldset className="val" style={{ marginBottom: 8 }}>
                <legend className="falt-hjalp" style={{ marginBottom: 6 }}>
                  För alla:
                </legend>
                <div className="segment segment-litet" role="group">
                  {VAL.map((v) => (
                    <button key={v.varde} type="button" className="segment-knapp" aria-pressed={standardval === v.varde && egnaVal.size === 0} onClick={() => onStandardval(v.varde)}>
                      {v.text}
                    </button>
                  ))}
                </div>
              </fieldset>
              <p className="falt-hjalp" style={{ marginTop: -8, marginBottom: 8 }}>
                Ersätt behåller betyg, favorit, egna anteckningar och bild. Planerade måltider som inte är lagade får de nya värdena; lagade och ätna måltider ändras aldrig. Kopia får ett nytt namn, t.ex. ”(2)”.
              </p>
              <ul className="lista">
                {dubbletter.map((p) => (
                  <li key={p.validering.nummer} className="importrad">
                    <span>{p.validering.namn}</span>
                    <span className="svag">Ändrat: {p.andradeFalt.join(', ')}</span>
                    {paverkanText(p.planerat) && <span className="svag">Vid Ersätt: {paverkanText(p.planerat)}</span>}
                    {p.validering.varningar.map((v) => (
                      <span key={v} className="varning">
                        {v}
                      </span>
                    ))}
                    <div className="segment segment-litet" role="group" aria-label={`Val för ${p.validering.namn}`} style={{ marginTop: 6 }}>
                      {VAL.map((v) => (
                        <button key={v.varde} type="button" className="segment-knapp" aria-pressed={valFor(p) === v.varde} onClick={() => onEgetVal(p.validering.nummer, v.varde)}>
                          {v.text}
                        </button>
                      ))}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <Grupp rubrik={`Hoppas över (${hoppasOver.length})`}>
            {hoppasOver.map((p) => (
              <li key={p.validering.nummer} className="importrad">
                <span>{p.validering.namn}</span>
                <span className="svag">{p.orsak}</span>
              </li>
            ))}
          </Grupp>
          <Grupp rubrik={`Fel – kan inte importeras (${felposter.length})`}>
            {felposter.map((p) => (
              <li key={p.validering.nummer} className="importrad">
                <span>{p.validering.namn}</span>
                {p.validering.fel.map((f) => (
                  <span key={f} className="felmeddelande" style={{ margin: 0 }}>
                    {f}
                  </span>
                ))}
              </li>
            ))}
          </Grupp>
          {okanda.size > 0 && (
            <p className="falt-hjalp" style={{ marginTop: 12 }}>
              Okända fält ignoreras: {[...okanda].map(([f, n]) => `${f} (${n})`).join(', ')}. Bilder hämtas aldrig från internet.
            </p>
          )}
          {fel && (
            <p className="felmeddelande" role="alert">
              {fel}
            </p>
          )}
          <div className="knapprad">
            <button type="button" className="knapp knapp-primar knapp-stor" disabled={antal === 0 || arbetar} onClick={() => onImporteraRecept(plan)}>
              {antal === 0 ? 'Inget att importera' : `Importera ${antal} recept`}
            </button>
          </div>
        </section>
      )}

      {g.veckomenyer.length > 0 && !menyKlar && <VeckomenyGranskning db={db} data={g.veckomenyer} importrecept={g.importrecept} onKlar={onMenyKlar} />}

      {g.traningsprogram.length > 0 && !programKlart && <TraningsprogramGranskning db={db} data={g.traningsprogram} idag={idag} onKlar={onProgramKlart} />}

      {(g.dagslogg.rader.length > 0 || g.dagslogg.fel.length > 0) && !dagarKlara && (
        <section className="sektion" aria-labelledby="rubrik-dagsimport">
          <h3 id="rubrik-dagsimport" className="sektionsrubrik">
            Dagslogg ({g.dagslogg.rader.length})
          </h3>
          <DagsloggGranskning db={db} rader={g.dagslogg.rader} fel={g.dagslogg.fel} onKlar={onDagarKlara} />
        </section>
      )}

      <div className="knapprad">
        <button type="button" className="knapp knapp-text" onClick={onTillbaka}>
          Tillbaka och ändra texten
        </button>
      </div>
    </div>
  )
}

function Receptrad({ namn, varningar }: { namn: string; varningar: string[] }) {
  return (
    <li className="importrad">
      <span>{namn}</span>
      {varningar.map((v) => (
        <span key={v} className="varning">
          {v}
        </span>
      ))}
    </li>
  )
}
