/**
 * Inställningar → Mål (designrunda 2): varje mål som en rad med aktuellt värde. Ett tryck öppnar ett
 * bottenark för just det målet. Energi, protein och steg per dag hör till det aktiva huvudprogrammet.
 */
import { useCallback, useState } from 'react'
import { useFraga, useIdag } from '../../app/hooks'
import { ersattMed, gaTill, undervagFranHash, useHash } from '../../app/navigering'
import type { StadigDatabas } from '../../db/databas'
import { skapaHuvudprogram, sparaNaringsmal } from '../../db/mal'
import { aktivtHuvudprogram, kommandeMal, maltext, malVid, naringsmal, tolkaMalfalt, type Malintervall, type Naringsmaltyp } from '../../db/program'
import { lasInsiktsinstallningar } from '../../db/forslag'
import { Blad } from '../../komponenter/Blad'
import { Avsnitt, Radlank } from '../../komponenter/Byggstenar'
import type { Program } from '../../db/typer'
import { IkonTillbaka } from '../../komponenter/Ikoner'
import { formateraDatum } from '../../lib/datum'
import { formateraDecimal, formateraHeltal, formateraKcal, formateraVikt, tolkaDecimal } from '../../lib/tal'
import { sparaStegmal } from '../../db/traning'
import { stegmalVid } from '../../traning/stegmal'
import { Forslagsinstallning, Kroppsinstallning, Programinstallning } from './Insiktsinstallning'

type Bladval = Naringsmaltyp | 'steg' | 'program' | 'forslag' | 'kropp'

export function MalInstallning({ db }: { db: StadigDatabas }) {
  const datum = useIdag()
  const program = useFraga(useCallback(() => db.program.toArray(), [db]))
  const insikt = useFraga(useCallback(() => lasInsiktsinstallningar(db), [db]))
  const profil = useFraga(useCallback(() => db.profil.get('profil').then((p) => p ?? null), [db]))
  // #/installningar/mal/malvikt (från Målvikt-rutan i Vikt och Insikter) öppnar arket för program och målvikt direkt.
  const direkt = undervagFranHash(useHash())[1] === 'malvikt'
  const [blad, setBlad] = useState<Bladval | null>(direkt ? 'program' : null)
  if (!program || !insikt || profil === undefined) return null
  const aktivt = aktivtHuvudprogram(program, datum)
  const nu = aktivt ? naringsmal(aktivt, datum) : null
  const steg = aktivt ? stegmalVid(aktivt, datum) : null
  const malvikt = aktivt ? (malVid(aktivt, 'vikt', datum)?.varde ?? null) : null
  const stang = () => {
    setBlad(null)
    // Ersätt adressen, så att bakåt fortfarande leder dit man kom ifrån.
    if (direkt) ersattMed('installningar', 'mal')
  }
  const kort = (t: string) => t.replace(' kcal/dag', ' kcal').replace(' g protein/dag', ' g')
  const kropp = [profil?.kon === 'man' ? 'Man' : profil?.kon === 'kvinna' ? 'Kvinna' : null, profil?.fodelsear ?? null, profil?.langdCm ? `${profil.langdCm} cm` : null].filter(Boolean)

  return (
    <main className="sida">
      <button type="button" className="tillbaka" onClick={() => gaTill('installningar')}>
        <IkonTillbaka /> Inställningar
      </button>
      <header className="sidhuvud">
        <div>
          <h1>Mål</h1>
          {aktivt && (
            <p className="underrubrik siffror">
              {aktivt.namn}
              {aktivt.typ && ` · ${PROGRAMTYP_TEXT[aktivt.typ].toLowerCase()}`}
              {aktivt.startdatum && ` · sedan ${formateraDatum(aktivt.startdatum, 'kort')}`}
            </p>
          )}
        </div>
      </header>
      {aktivt && nu ? (
        <>
          <Avsnitt id="per-dag" titel="Per dag">
            <ul className="lista radlista radlista-kort">
              <li>
                <Radlank titel="Energi" varde={<b className="siffror">{kort(maltext('kcal', nu.kcal))}</b>} onClick={() => setBlad('kcal')} />
              </li>
              <li>
                <Radlank titel="Protein" varde={<b className="siffror">{kort(maltext('protein', nu.protein))}</b>} onClick={() => setBlad('protein')} />
              </li>
              <li>
                <Radlank titel="Steg" varde={<b className="siffror">{steg === null ? 'inget mål angivet' : `minst ${formateraHeltal(steg)}`}</b>} onClick={() => setBlad('steg')} />
              </li>
            </ul>
            <p className="fotnot">Ett ändrat mål gäller från i dag. Tidigare veckor behåller sitt mål. Appen ändrar aldrig målen själv.</p>
          </Avsnitt>
          <Avsnitt id="program" titel="Program">
            <ul className="lista radlista radlista-kort">
              <li>
                <Radlank titel="Programtyp" varde={<b>{aktivt.typ ? PROGRAMTYP_TEXT[aktivt.typ] : 'inte vald'}</b>} onClick={() => setBlad('program')} />
              </li>
              <li>
                <Radlank titel="Målvikt" varde={<b className="siffror">{malvikt === null ? 'ingen' : `${formateraVikt(malvikt)} kg`}</b>} onClick={() => setBlad('program')} />
              </li>
            </ul>
          </Avsnitt>
        </>
      ) : (
        <NyttProgram db={db} datum={datum} />
      )}
      <Avsnitt id="insikter" titel="Insikter och förslag">
        <ul className="lista radlista radlista-kort">
          <li>
            <Radlank titel="Golv för energimålet" varde={<b className="siffror">{formateraKcal(insikt.golvKcal)} kcal</b>} onClick={() => setBlad('forslag')} />
          </li>
          <li>
            <Radlank titel="Milstolpar" varde={<b>{insikt.milstolpar ? 'Visas' : 'Visas inte'}</b>} onClick={() => setBlad('forslag')} />
          </li>
        </ul>
      </Avsnitt>
      <Avsnitt id="kropp" titel="Kroppsuppgifter">
        <ul className="lista radlista radlista-kort">
          <li>
            <Radlank
              titel="Kön, födelseår och längd"
              sub="För förbränningens startvärde. Frivilligt."
              varde={<b className="siffror">{kropp.length > 0 ? kropp.join(' · ') : 'inte ifyllt'}</b>}
              onClick={() => setBlad('kropp')}
            />
          </li>
        </ul>
      </Avsnitt>

      {aktivt && nu && (blad === 'kcal' || blad === 'protein') && <Naringsblad db={db} program={aktivt} typ={blad} nu={nu[blad]} datum={datum} onStang={stang} />}
      {aktivt && blad === 'steg' && <Stegblad db={db} program={aktivt} nu={steg} datum={datum} onStang={stang} />}
      {aktivt && blad === 'program' && (
        <Blad rubrik="Program och målvikt" onStang={stang}>
          <Programinstallning db={db} program={aktivt} datum={datum} iBlad />
        </Blad>
      )}
      {blad === 'forslag' && (
        <Blad rubrik="Insikter och förslag" onStang={stang}>
          <Forslagsinstallning db={db} iBlad />
        </Blad>
      )}
      {blad === 'kropp' && (
        <Blad rubrik="Uppgifter för förbränningen" onStang={stang}>
          <Kroppsinstallning db={db} iBlad />
        </Blad>
      )}
    </main>
  )
}

const PROGRAMTYP_TEXT: Record<NonNullable<Program['typ']>, string> = { viktnedgang: 'Viktnedgång', stabilisering: 'Stabilisering', annat: 'Annat' }

const falttext = (v: number | null) => (v === null ? '' : formateraDecimal(v, 0).replace(/\s/g, ''))

/** Bottenark för energi eller protein per dag: från och till. Sparar bara det här målet. */
function Naringsblad({
  db,
  program,
  typ,
  nu,
  datum,
  onStang,
}: {
  db: StadigDatabas
  program: Program
  typ: Naringsmaltyp
  nu: Malintervall | null
  datum: string
  onStang: () => void
}) {
  const [fran, setFran] = useState(falttext(nu?.min ?? null))
  const [till, setTill] = useState(falttext(nu?.max ?? null))
  const [fel, setFel] = useState<string | null>(null)
  const kommande = typ === 'kcal' ? kommandeMal(program, 'kcal', datum) : []
  const enhet = typ === 'kcal' ? 'kcal' : 'g'

  async function spara() {
    const r = tolkaMalfalt(typ, fran, till)
    if (!r.ok) return setFel(r.fel)
    const alla = naringsmal(program, datum)
    await sparaNaringsmal(db, program.id, { ...alla, [typ]: r.intervall }, datum)
    onStang()
  }

  return (
    <Blad rubrik={typ === 'kcal' ? 'Energi per dag' : 'Protein per dag'} onStang={onStang}>
      <p className="blad-text svag siffror">Nu {maltext(typ, nu)}. Ett nytt mål gäller från i dag.</p>
      <div className="faltpar">
        <label className="falt">
          <span className="falt-etikett">Från</span>
          <span className="inmatning-med-enhet">
            <input className="inmatning siffror" inputMode="decimal" value={fran} onChange={(e) => setFran(e.target.value)} />
            <span>{enhet}</span>
          </span>
        </label>
        <label className="falt">
          <span className="falt-etikett">Till</span>
          <span className="inmatning-med-enhet">
            <input className="inmatning siffror" inputMode="decimal" value={till} onChange={(e) => setTill(e.target.value)} />
            <span>{enhet}</span>
          </span>
        </label>
      </div>
      <p className="falt-hjalp">Fyll i båda för ett intervall, bara från för minst eller bara till för högst. Tomt = inget mål.</p>
      {kommande.length > 0 && (
        <p className="falt-hjalp siffror">
          Planerade steg: {kommande.map((m) => `från ${formateraDatum(m.fran ?? datum, 'kort')} ${maltext('kcal', { min: m.min, max: m.max })}`).join(' · ')}. Ändrar du
          energimålet här tas de planerade stegen bort.
        </p>
      )}
      {fel && (
        <p className="felmeddelande" role="alert">
          {fel}
        </p>
      )}
      <div className="blad-fot">
        <button type="button" className="knapp knapp-primar knapp-bred" onClick={() => void spara()}>
          Spara
        </button>
      </div>
    </Blad>
  )
}

function Stegblad({ db, program, nu, datum, onStang }: { db: StadigDatabas; program: Program; nu: number | null; datum: string; onStang: () => void }) {
  const [steg, setSteg] = useState(falttext(nu))
  const [fel, setFel] = useState<string | null>(null)
  async function spara() {
    const v = tolkaDecimal(steg)
    if (!v.ok || (v.varde !== null && (!Number.isInteger(v.varde) || v.varde < 500 || v.varde > 50_000))) return setFel('Ange stegmålet som ett heltal mellan 500 och 50 000.')
    await sparaStegmal(db, program.id, v.varde, datum)
    onStang()
  }
  return (
    <Blad rubrik="Steg per dag" onStang={onStang}>
      <p className="blad-text svag siffror">Nu {nu === null ? 'inget mål angivet' : `minst ${formateraHeltal(nu)} steg per dag`}.</p>
      <label className="falt">
        <span className="falt-etikett">Minst</span>
        <span className="inmatning-med-enhet">
          <input className="inmatning siffror" inputMode="numeric" value={steg} onChange={(e) => setSteg(e.target.value)} />
          <span>steg</span>
        </span>
      </label>
      <p className="falt-hjalp">När du nått stegmålet 10 av 14 dagar föreslår Idag en höjning med 500. Målet ändras bara om du trycker Höj. Tomt = inget mål.</p>
      {fel && (
        <p className="felmeddelande" role="alert">
          {fel}
        </p>
      )}
      <div className="blad-fot">
        <button type="button" className="knapp knapp-primar knapp-bred" onClick={() => void spara()}>
          Spara
        </button>
      </div>
    </Blad>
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
