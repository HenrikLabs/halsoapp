/** Inställningar → Import och export: importera, exportera receptbiblioteket, AI-instruktion och exempelrecept. */
import { useCallback, useState } from 'react'
import { useFraga, useIdag } from '../app/hooks'
import { hashForVy } from '../app/navigering'
import type { StadigDatabas } from '../db/databas'
import { lasTaggregler } from '../db/intag'
import { taBortExempelrecept } from '../db/recept'
import { exporteraRecept } from '../recept/import'
import { CSVTYP, delaFil, laddaNer, skapaTextfil } from '../sakerhetskopia/dela'
import { lasPlanlage } from '../plan/andringar'
import { historikCsv, kroppsmattCsv, traningCsv } from '../rapport/csv'
import { KopieraInstruktion } from './recept/KopieraInstruktion'

export function ImportExport({ db }: { db: StadigDatabas }) {
  const datum = useIdag()
  const recept = useFraga(useCallback(() => db.recept.toArray(), [db]))
  const [meddelande, setMeddelande] = useState<string | null>(null)
  const [vantande, setVantande] = useState<File[] | null>(null)

  if (!recept) return null
  const aktiva = recept.filter((r) => !r.arkiverad)
  const exempel = aktiva.filter((r) => r.arExempel).length

  async function dela(filer: File[], klart: string) {
    const resultat = await delaFil(filer)
    if (resultat === 'delad') {
      setVantande(null)
      setMeddelande(klart)
    } else if (resultat === 'avbruten') {
      setVantande(null)
    } else {
      setVantande(filer)
      setMeddelande(resultat === 'nekad' ? 'Filen är klar. Tryck på Dela nu.' : 'Den här webbläsaren kan inte dela filer. Ladda ner i stället.')
    }
  }

  async function exportera() {
    await dela([skapaTextfil(`stadig-recept-${datum}.txt`, exporteraRecept(recept ?? []))], `${aktiva.length} recept är exporterade (utan bilder).`)
  }

  async function exporteraHistorik() {
    const [dagsloggar, lage, matt, pass, taggar, regler] = await Promise.all([
      db.dagslogg.toArray(),
      lasPlanlage(db),
      db.kroppsmatt.toArray(),
      db.pass.toArray(),
      db.dagstagg.toArray(),
      lasTaggregler(db),
    ])
    const filer = [skapaTextfil(`stadig-historik-${datum}.csv`, historikCsv(dagsloggar, lage, datum, taggar, regler), CSVTYP)]
    const delar = ['Historiken']
    if (matt.length > 0) {
      filer.push(skapaTextfil(`stadig-kroppsmatt-${datum}.csv`, kroppsmattCsv(matt), CSVTYP))
      delar.push('kroppsmåtten')
    }
    if (pass.length > 0) {
      filer.push(skapaTextfil(`stadig-traning-${datum}.csv`, traningCsv(pass), CSVTYP))
      delar.push('träningspassen')
    }
    const text = delar.length === 1 ? delar[0] : `${delar.slice(0, -1).join(', ')} och ${delar.at(-1)}`
    await dela(filer, `${text} ${delar.length === 1 ? 'är exporterad' : 'är exporterade'}.`)
  }

  async function taBortExempel() {
    const antal = await taBortExempelrecept(db)
    setMeddelande(antal === 1 ? 'Exempelreceptet är borttaget.' : `${antal} exempelrecept är borttagna.`)
  }

  return (
    <>
      <p className="brodtext">Recept från AI-coachen, dagslogg i radformat eller filer. Du granskar allt innan något sparas. Historiken (en rad per dag), kroppsmåtten och träningspassen exporteras som CSV-filer som öppnas i Excel eller Google Kalkylark.</p>
      <div className="knapprad">
        <a className="knapp knapp-primar" href={hashForVy('importera')}>
          Importera
        </a>
        <KopieraInstruktion />
        <button type="button" className="knapp" disabled={aktiva.length === 0} onClick={() => void exportera()}>
          Exportera receptbiblioteket
        </button>
        <button type="button" className="knapp" onClick={() => void exporteraHistorik()}>
          Exportera historik (CSV)
        </button>
        {vantande && (
          <>
            <button type="button" className="knapp knapp-primar" onClick={() => void dela(vantande, 'Filen är delad.')}>
              Dela nu
            </button>
            <button
              type="button"
              className="knapp knapp-text"
              onClick={() => {
                vantande.forEach(laddaNer)
                setVantande(null)
                setMeddelande(vantande.length === 1 ? 'Filen är nedladdad. Du hittar den i Nedladdningar.' : 'Filerna är nedladdade. Du hittar dem i Nedladdningar.')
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
