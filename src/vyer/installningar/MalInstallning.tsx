/** Inställningar → Mål: energi (kcal per dag), protein (gram per dag) och steg per dag i det aktiva huvudprogrammet. */
import { useCallback, useState, type ChangeEvent } from 'react'
import { useFraga, useIdag } from '../../app/hooks'
import { gaTill } from '../../app/navigering'
import type { StadigDatabas } from '../../db/databas'
import { skapaHuvudprogram, sparaNaringsmal } from '../../db/mal'
import { aktivtHuvudprogram, kommandeMal, maltext, naringsmal, tolkaMalfalt, type Malintervall, type Naringsmaltyp } from '../../db/program'
import type { Program } from '../../db/typer'
import { IkonTillbaka } from '../../komponenter/Ikoner'
import { formateraDatum } from '../../lib/datum'
import { formateraDecimal, formateraHeltal, tolkaDecimal } from '../../lib/tal'
import { sparaStegmal } from '../../db/traning'
import { stegmalVid } from '../../traning/stegmal'
import { Forslagsinstallning, Kroppsinstallning, Programinstallning } from './Insiktsinstallning'

export function MalInstallning({ db }: { db: StadigDatabas }) {
  const datum = useIdag()
  const program = useFraga(useCallback(() => db.program.toArray(), [db]))
  if (!program) return null
  const aktivt = aktivtHuvudprogram(program, datum)

  return (
    <main className="sida">
      <button type="button" className="tillbaka" onClick={() => gaTill('installningar')}>
        <IkonTillbaka /> Inställningar
      </button>
      <header className="sidhuvud">
        <h1>Mål</h1>
      </header>
      {aktivt ? (
        <>
          <Malformular key={aktivt.id} db={db} program={aktivt} datum={datum} />
          <Programinstallning key={`typ-${aktivt.id}`} db={db} program={aktivt} datum={datum} />
        </>
      ) : (
        <NyttProgram db={db} datum={datum} />
      )}
      <Forslagsinstallning db={db} />
      <Kroppsinstallning db={db} />
    </main>
  )
}

const falttext = (v: number | null) => (v === null ? '' : formateraDecimal(v, 0).replace(/\s/g, ''))

function Malformular({ db, program, datum }: { db: StadigDatabas; program: Program; datum: string }) {
  const nu = naringsmal(program, datum)
  const [falt, setFalt] = useState({
    kcalFran: falttext(nu.kcal?.min ?? null),
    kcalTill: falttext(nu.kcal?.max ?? null),
    proteinFran: falttext(nu.protein?.min ?? null),
    proteinTill: falttext(nu.protein?.max ?? null),
    steg: falttext(stegmalVid(program, datum)),
  })
  const stegNu = stegmalVid(program, datum)
  const kommande = kommandeMal(program, 'kcal', datum)
  const [fel, setFel] = useState<string | null>(null)
  const [meddelande, setMeddelande] = useState<string | null>(null)

  async function spara() {
    const kcal = tolkaMalfalt('kcal', falt.kcalFran, falt.kcalTill)
    const protein = tolkaMalfalt('protein', falt.proteinFran, falt.proteinTill)
    const steg = tolkaDecimal(falt.steg)
    const stegOk = steg.ok && (steg.varde === null || (Number.isInteger(steg.varde) && steg.varde >= 500 && steg.varde <= 50_000))
    const forsta = !kcal.ok ? kcal.fel : !protein.ok ? protein.fel : !stegOk ? 'Ange stegmålet som ett heltal mellan 500 och 50 000.' : null
    if (forsta || !kcal.ok || !protein.ok || !steg.ok) return setFel(forsta)
    setFel(null)
    const antal =
      (await sparaNaringsmal(db, program.id, { kcal: kcal.intervall, protein: protein.intervall }, datum)) +
      ((await sparaStegmal(db, program.id, steg.varde, datum)) ? 1 : 0)
    setMeddelande(antal === 0 ? 'Inget ändrades.' : `Sparat. Gäller från ${formateraDatum(datum, 'kort')}, och syns i veckorapporten.`)
  }

  const andra = (nyckel: keyof typeof falt) => (e: ChangeEvent<HTMLInputElement>) => {
    setFalt((f) => ({ ...f, [nyckel]: e.target.value }))
    setMeddelande(null)
  }

  return (
    <>
      <section className="sektion">
        <p className="brodtext svag">
          Program: <strong>{program.namn}</strong>. Målen står överst i veckorapporten så att coachen kan jämföra veckan med dem. Appen ändrar aldrig
          målen själv.
        </p>
      </section>
      <Malpar
        typ="kcal"
        rubrik="Energi"
        enhet="kcal per dag"
        nu={nu.kcal}
        fran={falt.kcalFran}
        till={falt.kcalTill}
        onFran={andra('kcalFran')}
        onTill={andra('kcalTill')}
      />
      {kommande.length > 0 && (
        <p className="brodtext svag siffror">
          Planerade steg: {kommande.map((m) => `från ${formateraDatum(m.fran ?? datum, 'kort')} ${maltext('kcal', { min: m.min, max: m.max })}`).join(' · ')}. Ändrar du
          energimålet här tas de planerade stegen bort.
        </p>
      )}
      <Malpar
        typ="protein"
        rubrik="Protein"
        enhet="gram per dag"
        nu={nu.protein}
        fran={falt.proteinFran}
        till={falt.proteinTill}
        onFran={andra('proteinFran')}
        onTill={andra('proteinTill')}
      />
      <section className="sektion" aria-label="Steg">
        <h2 className="sektionsrubrik">Steg</h2>
        <p className="brodtext svag siffror">Nu: {stegNu === null ? 'inget mål angivet' : `minst ${formateraHeltal(stegNu)} steg/dag`}</p>
        <label className="falt">
          <span className="falt-etikett">Minst (steg per dag)</span>
          <input className="inmatning siffror" inputMode="numeric" value={falt.steg} onChange={andra('steg')} />
        </label>
        <p className="brodtext svag">När du nått stegmålet 10 av 14 dagar föreslår Idag en höjning med 500. Målet ändras bara om du trycker Höj.</p>
      </section>
      <section className="sektion">
        <p className="brodtext svag">Fyll i båda fälten för ett intervall, bara ”från” för ”minst” eller bara ”till” för ”högst”. Tomt = inget mål.</p>
        {fel && (
          <p className="ruta" role="alert">
            {fel}
          </p>
        )}
        {meddelande && (
          <p className="ruta ruta-info" role="status">
            {meddelande}
          </p>
        )}
        <button type="button" className="knapp knapp-primar knapp-bred" onClick={() => void spara()}>
          Spara mål
        </button>
        <p className="brodtext svag" style={{ marginTop: 8 }}>
          Ett ändrat mål gäller från i dag. Tidigare veckor behåller det mål som gällde då.
        </p>
      </section>
    </>
  )
}

function Malpar(props: {
  typ: Naringsmaltyp
  rubrik: string
  enhet: string
  nu: Malintervall | null
  fran: string
  till: string
  onFran: (e: ChangeEvent<HTMLInputElement>) => void
  onTill: (e: ChangeEvent<HTMLInputElement>) => void
}) {
  return (
    <section className="sektion" aria-label={props.rubrik}>
      <h2 className="sektionsrubrik">{props.rubrik}</h2>
      <p className="brodtext svag siffror">Nu: {maltext(props.typ, props.nu)}</p>
      <div className="faltpar">
        <label className="falt">
          <span className="falt-etikett">Från ({props.enhet})</span>
          <input className="inmatning siffror" inputMode="decimal" value={props.fran} onChange={props.onFran} />
        </label>
        <label className="falt">
          <span className="falt-etikett">Till ({props.enhet})</span>
          <input className="inmatning siffror" inputMode="decimal" value={props.till} onChange={props.onTill} />
        </label>
      </div>
    </section>
  )
}

function NyttProgram({ db, datum }: { db: StadigDatabas; datum: string }) {
  const [namn, setNamn] = useState('')
  const [fel, setFel] = useState(false)
  return (
    <section className="sektion">
      <p className="brodtext">Målen hör till ett program, och du har inget aktivt program. Skapa ett här – det börjar i dag och gäller tills vidare.</p>
      <label className="falt">
        <span className="falt-etikett">Programmets namn</span>
        <input className="inmatning" value={namn} aria-invalid={fel} onChange={(e) => setNamn(e.target.value)} placeholder="T.ex. Vår 2027" />
        {fel && <span className="felmeddelande">Skriv ett namn.</span>}
      </label>
      <button
        type="button"
        className="knapp knapp-primar knapp-bred"
        onClick={() => {
          if (!namn.trim()) return setFel(true)
          void skapaHuvudprogram(db, namn.trim(), datum)
        }}
      >
        Skapa program
      </button>
    </section>
  )
}
