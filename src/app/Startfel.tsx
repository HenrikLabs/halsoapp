/**
 * Felskärmen när databasen inte går att öppna (GRANSKNING.md, B1). Användaren kan alltid spara en
 * kopia av sin data: databasen eller den senaste ögonblicksbilden läses direkt, utan Dexie-schemat.
 */
import { useState } from 'react'
import { DATABASNAMN } from '../db/databas'
import { formateraDatum, idag, datumForTidpunkt } from '../lib/datum'
import { delaFil, kopieraText, laddaNer, skapaTextfil } from '../sakerhetskopia/dela'
import { tillText } from '../sakerhetskopia/format'
import { raddningskopia } from '../sakerhetskopia/raddning'

export interface Startfelinfo {
  namn: string
  text: string
}

export function raddningsfilnamn(datum: string): string {
  return `stadig-${datum}-raddning.backup.txt`
}

export function teknisktFel(fel: Startfelinfo, version: string): string {
  return [`${fel.namn}: ${fel.text}`, `Stadig ${version}`, `Webbläsare: ${navigator.userAgent}`].join('\n')
}

export function Startfel({ fel }: { fel: Startfelinfo }) {
  const [arbetar, setArbetar] = useState(false)
  const [besked, setBesked] = useState<string | null>(null)
  const [vantande, setVantande] = useState<File | null>(null)
  const [kopierat, setKopierat] = useState(false)
  const teknisk = teknisktFel(fel, __APPVERSION__)

  async function dela(fil: File, kalltext: string) {
    const resultat = await delaFil(fil)
    if (resultat === 'delad') {
      setVantande(null)
      setBesked(`${kalltext} Kopian är skickad. Kontrollera att den hamnade där du valde, t.ex. i Google Drive.`)
    } else if (resultat === 'ejStod') {
      laddaNer(fil)
      setVantande(null)
      setBesked(`${kalltext} Kopian är nedladdad. Du hittar den i Nedladdningar.`)
    } else {
      setVantande(fil)
      setBesked(`${kalltext} Kopian är klar. Tryck på Dela nu för att öppna delningsmenyn.`)
    }
  }

  async function spara() {
    setArbetar(true)
    setBesked(null)
    try {
      const r = await raddningskopia(DATABASNAMN)
      if (!r.ok) {
        setBesked(r.fel)
        return
      }
      const bilddag = r.kalla === 'ogonblicksbild' ? datumForTidpunkt(r.tidpunkt) : null
      const kalltext =
        r.kalla === 'databas'
          ? `Kopian innehåller ${r.poster} poster från databasen.`
          : `Databasen gick inte att läsa. Kopian kommer från ögonblicksbilden${bilddag ? ` ${formateraDatum(bilddag, 'kortMedAr')}` : ''} (${r.poster} poster).`
      await dela(skapaTextfil(raddningsfilnamn(idag()), tillText(r.kopia)), kalltext)
    } catch (e) {
      setBesked(`Det gick inte att spara en kopia: ${e instanceof Error ? e.message : String(e)}`)
    } finally {
      setArbetar(false)
    }
  }

  return (
    <main className="sida startfel">
      <h1>Appen kunde inte starta</h1>
      <p className="brodtext">Databasen gick inte att öppna. Din data ligger kvar i telefonen och har inte ändrats.</p>
      <p className="brodtext">Spara först en kopia av din data. Stäng sedan appen helt och öppna den igen. Hjälper inte det, skicka den tekniska informationen nedan till den som byggt appen.</p>
      <div className="knapprad">
        <button type="button" className="knapp knapp-primar knapp-bred" disabled={arbetar} onClick={() => void spara()}>
          {arbetar ? 'Sparar …' : 'Spara en kopia av min data'}
        </button>
        {besked && (
          <p className="ruta ruta-info" role="status">
            {besked}
          </p>
        )}
        {vantande && (
          <>
            <button type="button" className="knapp" onClick={() => void dela(vantande, '')}>
              Dela nu
            </button>
            <button
              type="button"
              className="knapp knapp-text"
              onClick={() => {
                laddaNer(vantande)
                setVantande(null)
                setBesked('Kopian är nedladdad. Du hittar den i Nedladdningar.')
              }}
            >
              Ladda ner i stället
            </button>
          </>
        )}
      </div>
      <details className="utfallbar">
        <summary>Teknisk information</summary>
        <pre className="teknisk-text">{teknisk}</pre>
        <button
          type="button"
          className="knapp knapp-text"
          onClick={() => void kopieraText(teknisk).then(setKopierat)}
        >
          {kopierat ? 'Kopierat' : 'Kopiera'}
        </button>
      </details>
    </main>
  )
}
