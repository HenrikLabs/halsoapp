/** Gemensamt för rapportsidan och söndagsgenomgången: läsa veckan och visa/dela rapporten. */
import { useCallback, useEffect, useRef, useState } from 'react'
import { useFraga, useIdag } from '../../app/hooks'
import { lasMeta, sattMeta, type StadigDatabas } from '../../db/databas'
import { lasTaggregler } from '../../db/intag'
import { beraknaInsikter } from '../../insikter/insikter'
import { lasInsiktsunderlag } from '../../insikter/underlag'
import { laggTillDagar, type Datum } from '../../lib/datum'
import { lasPlanlage } from '../../plan/andringar'
import { rapportinsikter } from '../../rapport/insikter'
import { veckorapportMarkdown } from '../../rapport/markdown'
import { samlaVecka, type Veckorapport } from '../../rapport/veckodata'
import { delaText, kopieraText } from '../../sakerhetskopia/dela'
import { rapporttextNyckel, tolkaRapporttext, type Rapporttext } from '../../sondag/flode'

/** Veckans sammanställning. Läses om när datan ändras. */
export function useVeckorapport(db: StadigDatabas, mandag: Datum): Veckorapport | undefined {
  const idag = useIdag()
  return useFraga(
    useCallback(async () => {
      const [dagsloggar, program, lage, handelser, recept, pass, tester, vanor, vanregistreringar, taggar, regler] = await Promise.all([
        db.dagslogg.toArray(),
        db.program.toArray(),
        lasPlanlage(db),
        db.handelse.toArray(),
        db.recept.toArray(),
        db.pass.where('datum').between(mandag, laggTillDagar(mandag, 6), true, true).toArray(),
        db.fysisktTest.where('datum').between(mandag, laggTillDagar(mandag, 6), true, true).toArray(),
        db.vana.toArray(),
        db.vanregistrering.toArray(),
        db.dagstagg.toArray(),
        lasTaggregler(db),
      ])
      const rapport = samlaVecka({ dagsloggar, program, lage, handelser, recept, pass, tester, vanor, vanregistreringar, taggar, regler }, mandag, idag)
      const sondag = laggTillDagar(mandag, 6)
      const { underlag, forslag } = await lasInsiktsunderlag(db)
      const i = beraknaInsikter(underlag, sondag < idag ? sondag : idag)
      return { ...rapport, insikter: rapportinsikter(i, forslag, mandag, sondag) }
    }, [db, mandag, idag]),
  )
}

/** Reflektion och frågor för en vecka, sparade medan man skriver. */
function useRapporttext(db: StadigDatabas, mandag: Datum) {
  const sparad = useFraga(useCallback(() => lasMeta(db, rapporttextNyckel(mandag)).then(tolkaRapporttext), [db, mandag]))
  /** Det som skrivs just nu – före det sparade, så att inget hoppar medan man skriver. */
  const [utkast, setUtkast] = useState<{ mandag: Datum; text: Rapporttext } | null>(null)
  const timer = useRef<number | undefined>(undefined)
  /** Text som ännu inte sparats. */
  const vantar = useRef<{ mandag: Datum; text: Rapporttext } | null>(null)
  const text = utkast?.mandag === mandag ? utkast.text : (sparad ?? null)

  const andra = useCallback(
    (ny: Rapporttext) => {
      setUtkast({ mandag, text: ny })
      vantar.current = { mandag, text: ny }
      window.clearTimeout(timer.current)
      timer.current = window.setTimeout(() => {
        vantar.current = null
        void sattMeta(db, rapporttextNyckel(mandag), ny)
      }, 400)
    },
    [db, mandag],
  )

  // Spara direkt om man lämnar sidan (eller byter vecka) innan tiden gått.
  useEffect(
    () => () => {
      window.clearTimeout(timer.current)
      const v = vantar.current
      vantar.current = null
      if (v) void sattMeta(db, rapporttextNyckel(v.mandag), v.text)
    },
    [db, mandag],
  )
  return { text, andra, sparaNu: (t: Rapporttext) => sattMeta(db, rapporttextNyckel(mandag), t) }
}

/**
 * Fält för reflektion och frågor, Dela och Kopiera, och förhandsvisning av rapporten.
 * `iFlode`: i söndagsgenomgången är Nästa stegets huvudknapp, så Dela blir tonad.
 */
export function RapportPanel({ db, rapport, iFlode = false }: { db: StadigDatabas; rapport: Veckorapport; iFlode?: boolean }) {
  const { text, andra, sparaNu } = useRapporttext(db, rapport.mandag)
  const [meddelande, setMeddelande] = useState<string | null>(null)
  const [visa, setVisa] = useState(false)
  if (!text) return null
  const markdown = veckorapportMarkdown(rapport, text.reflektion, text.fragor)
  const titel = `Veckorapport vecka ${rapport.vecka.vecka}`

  async function dela() {
    await sparaNu(text ?? { reflektion: '', fragor: '' })
    const r = await delaText(markdown, titel)
    if (r === 'delad') setMeddelande('Rapporten är delad.')
    else if (r === 'avbruten') setMeddelande(null)
    else if (await kopieraText(markdown)) setMeddelande('Delningsmenyn gick inte att öppna, så rapporten är kopierad i stället. Klistra in den hos coachen.')
    else setMeddelande('Det gick varken att dela eller kopiera. Öppna förhandsvisningen och markera texten.')
  }

  async function kopiera() {
    await sparaNu(text ?? { reflektion: '', fragor: '' })
    setMeddelande((await kopieraText(markdown)) ? 'Rapporten är kopierad. Klistra in den hos coachen.' : 'Det gick inte att kopiera. Använd Dela i stället.')
  }

  return (
    <>
      <section className="sektion">
        <label className="falt">
          <span className="falt-etikett">Egna reflektioner (valfritt)</span>
          <textarea
            className="inmatning"
            rows={3}
            value={text.reflektion}
            placeholder="Hur kändes veckan? Vad gick bra, vad var svårt?"
            onChange={(e) => andra({ ...text, reflektion: e.target.value })}
          />
        </label>
        <label className="falt">
          <span className="falt-etikett">Frågor till coachen (valfritt)</span>
          <textarea
            className="inmatning"
            rows={3}
            value={text.fragor}
            placeholder="T.ex. förslag på middagar till nästa vecka?"
            onChange={(e) => andra({ ...text, fragor: e.target.value })}
          />
        </label>
        <div className="knapprad">
          <button type="button" className={iFlode ? 'knapp knapp-tonal' : 'knapp knapp-primar'} onClick={() => void dela()}>
            Dela
          </button>
          <button type="button" className="knapp" onClick={() => void kopiera()}>
            Kopiera
          </button>
          <button type="button" className="knapp knapp-text" onClick={() => setVisa(!visa)} aria-expanded={visa}>
            {visa ? 'Dölj rapporten' : 'Visa rapporten'}
          </button>
        </div>
        {meddelande && (
          <p className="ruta ruta-info" role="status" style={{ marginTop: 12 }}>
            {meddelande}
          </p>
        )}
      </section>
      {visa && (
        <section className="sektion" aria-label="Förhandsvisning">
          <pre className="rapporttext">{markdown}</pre>
        </section>
      )}
    </>
  )
}
