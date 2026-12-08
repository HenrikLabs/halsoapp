/** Inställningar → Import och export: importera, exportera receptbiblioteket, AI-instruktion och exempelrecept. */
import { useCallback, useState } from 'react'
import { useFraga, useIdag } from '../app/hooks'
import { hashForVy } from '../app/navigering'
import type { StadigDatabas } from '../db/databas'
import { taBortExempelrecept } from '../db/recept'
import { exporteraRecept } from '../recept/import'
import { delaFil, laddaNer, skapaTextfil } from '../sakerhetskopia/dela'
import { KopieraInstruktion } from './recept/KopieraInstruktion'

export function ImportExport({ db }: { db: StadigDatabas }) {
  const datum = useIdag()
  const recept = useFraga(useCallback(() => db.recept.toArray(), [db]))
  const [meddelande, setMeddelande] = useState<string | null>(null)
  const [vantande, setVantande] = useState<File | null>(null)

  if (!recept) return null
  const aktiva = recept.filter((r) => !r.arkiverad)
  const exempel = aktiva.filter((r) => r.arExempel).length

  async function exportera(fil?: File) {
    const f = fil ?? skapaTextfil(`stadig-recept-${datum}.txt`, exporteraRecept(recept ?? []))
    const resultat = await delaFil(f)
    if (resultat === 'delad') {
      setVantande(null)
      setMeddelande(`${aktiva.length} recept är exporterade (utan bilder).`)
    } else if (resultat === 'avbruten') {
      setVantande(null)
    } else {
      setVantande(f)
      setMeddelande(resultat === 'nekad' ? 'Filen är klar. Tryck på Dela nu.' : 'Den här webbläsaren kan inte dela filer. Ladda ner i stället.')
    }
  }

  async function taBortExempel() {
    const antal = await taBortExempelrecept(db)
    setMeddelande(antal === 1 ? 'Exempelreceptet är borttaget.' : `${antal} exempelrecept är borttagna.`)
  }

  return (
    <>
      <p className="brodtext">Recept från AI-coachen, dagslogg i radformat eller filer. Du granskar allt innan något sparas.</p>
      <div className="knapprad">
        <a className="knapp knapp-primar" href={hashForVy('importera')}>
          Importera
        </a>
        <KopieraInstruktion />
        <button type="button" className="knapp" disabled={aktiva.length === 0} onClick={() => void exportera()}>
          Exportera receptbiblioteket
        </button>
        {vantande && (
          <>
            <button type="button" className="knapp knapp-primar" onClick={() => void exportera(vantande)}>
              Dela nu
            </button>
            <button
              type="button"
              className="knapp knapp-text"
              onClick={() => {
                laddaNer(vantande)
                setVantande(null)
                setMeddelande('Filen är nedladdad. Du hittar den i Nedladdningar.')
              }}
            >
              Ladda ner i stället
            </button>
          </>
        )}
        {exempel > 0 && (
          <button type="button" className="knapp knapp-text" onClick={() => void taBortExempel()}>
            Ta bort exempelrecepten ({exempel})
          </button>
        )}
        {meddelande && (
          <p className="ruta ruta-info" role="status">
            {meddelande}
          </p>
        )}
      </div>
    </>
  )
}
