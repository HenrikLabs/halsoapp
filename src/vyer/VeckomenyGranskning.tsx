/** Förhandsgranskning av veckomenyer i importen. Inget sparas förrän du trycker Importera. */
import { useCallback, useState } from 'react'
import { useFraga } from '../app/hooks'
import type { StadigDatabas } from '../db/databas'
import { tidpunkt, formateraDatum } from '../lib/datum'
import { korPlanandring, lasPlanlage, type Andring } from '../plan/andringar'
import { MALTIDSNAMN } from '../plan/maltider'
import { saknarNaring } from '../plan/naring'
import { formateraKcal, formateraProtein, ungefar } from '../lib/tal'
import { raknaVeckomeny, tillampaVeckomeny, tolkaVeckomeny, vantarPaRecept, type Krockval, type Veckomenyplan } from '../plan/veckomeny'
import { Grupp } from './DagsloggGranskning'

const KROCKVAL: { varde: Krockval; text: string }[] = [
  { varde: 'behall', text: 'Behåll befintliga' },
  { varde: 'ersatt', text: 'Ersätt' },
]

async function lasUnderlag(db: StadigDatabas) {
  const [lage, recept, profil] = await Promise.all([lasPlanlage(db), db.recept.toArray(), db.profil.get('profil')])
  return { lage, recept, profil }
}

export function VeckomenyGranskning({
  db,
  data,
  importrecept,
  onKlar,
}: {
  db: StadigDatabas
  data: readonly unknown[]
  /** Namn på giltiga recept i samma import. */
  importrecept: readonly string[]
  onKlar: (antal: number, andringar: Andring[]) => void
}) {
  const underlag = useFraga(useCallback(() => lasUnderlag(db), [db]))
  const [krockval, setKrockval] = useState<Krockval>('behall')
  const [arbetar, setArbetar] = useState(false)
  const [fel, setFel] = useState<string | null>(null)
  if (!underlag) return null

  // Recept som redan finns i biblioteket matchas där först; resten väntar på receptimporten.
  const tolka = (u: Awaited<ReturnType<typeof lasUnderlag>>) => data.map((d) => tolkaVeckomeny(d, u.lage, u.recept, importrecept))
  const planer = tolka(underlag)
  const vantar = [...new Set(planer.flatMap(vantarPaRecept))]
  const summa = planer.map((p) => raknaVeckomeny(p, krockval)).reduce((a, b) => ({ tillagningar: a.tillagningar + b.tillagningar, maltider: a.maltider + b.maltider, nyaStandard: a.nyaStandard + b.nyaStandard }))
  const krockar = planer.some((p) => p.maltider.some((m) => m.krock && !m.fel && !m.hoppasOver))

  async function importera() {
    setArbetar(true)
    setFel(null)
    try {
      // Läs om allt, så att importen bygger på det som finns just nu.
      const u = await lasUnderlag(db)
      let antal = 0
      const andringar = await korPlanandring(db, tidpunkt(), (kopia) => {
        for (const p of tolka(u)) {
          const r = tillampaVeckomeny(kopia, p, krockval, u.recept, u.profil, () => crypto.randomUUID())
          antal += r.tillagningar + r.maltider
        }
      })
      onKlar(antal, andringar)
    } catch (e) {
      setFel(`Importen misslyckades. Ingenting har ändrats. (${(e as Error).message})`)
    } finally {
      setArbetar(false)
    }
  }

  return (
    <section className="sektion" aria-labelledby="rubrik-veckomeny">
      <h3 id="rubrik-veckomeny" className="sektionsrubrik">
        Veckomeny
      </h3>
      {planer.map((p, i) => (
        <Plan key={i} plan={p} krockval={krockval} />
      ))}

      {krockar && (
        <fieldset className="val">
          <legend className="falt-etikett">Där det redan finns en planerad måltid</legend>
          <div className="segment segment-litet" role="group">
            {KROCKVAL.map((v) => (
              <button key={v.varde} type="button" className="segment-knapp" aria-pressed={krockval === v.varde} onClick={() => setKrockval(v.varde)}>
                {v.text}
              </button>
            ))}
          </div>
        </fieldset>
      )}

      {vantar.length > 0 && (
        <p className="ruta ruta-info" style={{ marginTop: 12 }}>
          Importera först recepten ovan: {vantar.join(', ')}. Sedan kan veckomenyn importeras.
        </p>
      )}
      {fel && (
        <p className="felmeddelande" role="alert">
          {fel}
        </p>
      )}
      <div className="knapprad">
        <button
          type="button"
          className="knapp knapp-primar knapp-stor"
          disabled={arbetar || vantar.length > 0 || summa.tillagningar + summa.maltider === 0}
          onClick={() => void importera()}
        >
          {summa.tillagningar + summa.maltider === 0 ? 'Inget att importera' : 'Importera veckomenyn'}
        </button>
      </div>
    </section>
  )
}

const dag = (datum: string) => formateraDatum(datum, 'kort')

function Plan({ plan, krockval }: { plan: Veckomenyplan; krockval: Krockval }) {
  const nyaTillagningar = plan.tillagningar.filter((t) => !t.fel && !t.finnsRedan)
  const nyaMaltider = plan.maltider.filter((m) => !m.fel && !m.hoppasOver && !m.krock)
  const krockar = plan.maltider.filter((m) => !m.fel && !m.hoppasOver && m.krock)
  const hoppas = [
    ...plan.tillagningar.filter((t) => !t.fel && t.finnsRedan).map((t) => `${t.receptNamn} ${dag(t.datum)}: finns redan`),
    ...plan.maltider.filter((m) => !m.fel && m.hoppasOver).map((m) => `${dag(m.plats.datum)} ${MALTIDSNAMN[m.plats.typ].toLowerCase()}: ${m.hoppasOver}`),
  ]
  const fel = [
    ...plan.fel,
    ...plan.tillagningar.filter((t) => t.fel).map((t) => `${t.receptNamn || t.ref || 'Tillagning'}: ${t.fel}`),
    ...plan.maltider.filter((m) => m.fel).map((m) => `Måltid ${m.nummer}${m.plats.datum ? ` (${dag(m.plats.datum)})` : ''}: ${m.fel}`),
  ]

  return (
    <div>
      <p className="brodtext">{plan.namn}</p>
      <Grupp rubrik={`Läggs till (${nyaTillagningar.length + nyaMaltider.length + plan.nyaStandard.length})`}>
        {nyaTillagningar.map((t) => (
          <li key={t.ref} className="importrad">
            <span>
              Laga {t.receptNamn} <span className="svag siffror">{dag(t.datum)}</span>
            </span>
            <span className="svag siffror">
              {t.portioner} portioner{t.frys > 0 && `, ${t.frys} i frysen`}
            </span>
          </li>
        ))}
        {nyaMaltider.map((m) => (
          <li key={m.nummer} className="importrad">
            <span>
              <span className="siffror">{dag(m.plats.datum)}</span> <span className="svag">{MALTIDSNAMN[m.plats.typ].toLowerCase()}</span> {m.text}
            </span>
          </li>
        ))}
        {plan.nyaStandard.map((n) => (
          <li key={n.namn} className="importrad">
            <span>
              Ny standardmåltid: {n.namn} <span className="svag">({MALTIDSNAMN[n.typ].toLowerCase()})</span>
            </span>
            {saknarNaring(n.naring) ? (
              <span className="varningstext">Näring saknas – fyll i under Inställningar → Mat.</span>
            ) : (
              <span className="svag siffror">
                ≈ {formateraKcal(n.naring.kcal)} kcal · {ungefar(formateraProtein(n.naring.protein))} g protein
              </span>
            )}
            {n.varningar.map((v) => (
              <span key={v} className="varning">
                {v}
              </span>
            ))}
          </li>
        ))}
      </Grupp>
      {plan.befintligaStandard.length > 0 && (
        <p className="falt-hjalp">Finns redan, din version behålls: {plan.befintligaStandard.join(', ')}.</p>
      )}
      {krockar.length > 0 && (
        <Grupp rubrik={`Det finns redan en planerad måltid (${krockar.length}) – ${krockval === 'ersatt' ? 'ersätts' : 'behålls'}`}>
          {krockar.map((m) => (
            <li key={m.nummer} className="importrad">
              <span>
                <span className="siffror">{dag(m.plats.datum)}</span> <span className="svag">{MALTIDSNAMN[m.plats.typ].toLowerCase()}</span> {m.text}
              </span>
            </li>
          ))}
        </Grupp>
      )}
      {hoppas.length > 0 && (
        <Grupp rubrik={`Hoppas över (${hoppas.length})`}>
          {hoppas.map((h) => (
            <li key={h} className="importrad svag">
              {h}
            </li>
          ))}
        </Grupp>
      )}
      {fel.length > 0 && (
        <Grupp rubrik={`Fel – kan inte importeras (${fel.length})`}>
          {fel.map((f) => (
            <li key={f} className="importrad felmeddelande" style={{ margin: 0 }}>
              {f}
            </li>
          ))}
        </Grupp>
      )}
    </div>
  )
}
