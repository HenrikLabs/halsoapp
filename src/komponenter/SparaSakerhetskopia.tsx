/**
 * Spara säkerhetskopia: dela via Androids delningsmeny, eller ladda ner.
 * Används i Inställningar och i söndagsgenomgångens sista steg (BESLUT.md, ”Säkerhetskopia: dela eller ladda ner”).
 */
import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { useFraga, useIdag } from '../app/hooks'
import type { StadigDatabas } from '../db/databas'
import { sedanText } from '../lib/text'
import { META_SENASTE_SAKERHETSKOPIA, markeraSakerhetskopiaSparad, skapaSakerhetskopia } from '../sakerhetskopia/databaskopia'
import { delaFil, laddaNer, skapaTextfil } from '../sakerhetskopia/dela'
import { filnamn, filstorlek, tillText, utanBilder } from '../sakerhetskopia/format'
import { formateraBytes } from '../lib/tal'

/** Tidpunkten för senaste säkerhetskopian. null = aldrig. undefined medan den läses. */
export function useSenasteSakerhetskopia(db: StadigDatabas): string | null | undefined {
  return useFraga(useCallback(() => db.meta.get(META_SENASTE_SAKERHETSKOPIA).then((m) => (typeof m?.varde === 'string' ? m.varde : null)), [db]))
}

/** `kompakt`: bara knappen Spara nu och beskeden, utan raden Senaste säkerhetskopia (varningsraden överst i Inställningar). */
export function SparaSakerhetskopia({ db, onSparad, kompakt = false, children }: { db: StadigDatabas; onSparad?: () => void; kompakt?: boolean; children?: ReactNode }) {
  const datum = useIdag()
  const senaste = useSenasteSakerhetskopia(db)
  const [meddelande, setMeddelande] = useState<string | null>(null)
  const [arbetar, setArbetar] = useState(false)
  /** Färdig fil som väntar på ett nytt tryck, om delningen nekades eller inte stöds. */
  const [vantande, setVantande] = useState<{ fil: File; kanDela: boolean } | null>(null)
  /** S16: med eller utan receptbilder. Förvalt med. Valet visas inte i den kompakta varianten. */
  const [medBilder, setMedBilder] = useState(true)
  const [storlek, setStorlek] = useState<{ med: number; utan: number } | null>(null)

  // Storleken räknas när rutan visas, så att den stämmer med det som finns just nu.
  useEffect(() => {
    if (kompakt) return
    let aktuell = true
    void skapaSakerhetskopia(db).then(
      (kopia) => {
        if (aktuell) setStorlek({ med: filstorlek(kopia), utan: filstorlek(utanBilder(kopia)) })
      },
      () => undefined,
    )
    return () => {
      aktuell = false
    }
  }, [db, kompakt])

  async function sparad(text: string) {
    setVantande(null)
    await markeraSakerhetskopiaSparad(db)
    setMeddelande(text)
    onSparad?.()
  }

  async function dela(fil: File) {
    const resultat = await delaFil(fil)
    if (resultat === 'delad') {
      await sparad('Säkerhetskopian är skickad. Kontrollera att den hamnade där du valde, t.ex. i Google Drive.')
    } else if (resultat === 'avbruten') {
      setVantande({ fil, kanDela: true })
      setMeddelande(null)
    } else if (resultat === 'nekad') {
      setVantande({ fil, kanDela: true })
      setMeddelande('Säkerhetskopian är klar. Tryck på Dela nu för att öppna delningsmenyn.')
    } else {
      setVantande({ fil, kanDela: false })
      setMeddelande('Den här webbläsaren kan inte dela filer. Ladda ner säkerhetskopian i stället.')
    }
  }

  async function exportera() {
    setArbetar(true)
    setMeddelande(null)
    setVantande(null)
    try {
      const kopia = await skapaSakerhetskopia(db, new Date(), kompakt || medBilder)
      await dela(skapaTextfil(filnamn(datum), tillText(kopia)))
    } catch (e) {
      setMeddelande(`Det gick inte att skapa säkerhetskopian: ${(e as Error).message}`)
    } finally {
      setArbetar(false)
    }
  }

  return (
    <>
      {!kompakt && (
        <div className="rad">
          <span className="etikett">Senaste säkerhetskopia</span>
          <span>{senaste === undefined ? '' : sedanText(senaste, datum)}</span>
        </div>
      )}
      {!kompakt && (
        <div className="kopia-val">
          <div className="segment segment-litet" role="group" aria-label="Receptbilder i säkerhetskopian">
            <button type="button" className="segment-knapp" aria-pressed={medBilder} onClick={() => setMedBilder(true)}>
              Med bilder
            </button>
            <button type="button" className="segment-knapp" aria-pressed={!medBilder} onClick={() => setMedBilder(false)}>
              Utan bilder
            </button>
          </div>
          <p className="kopia-storlek siffror">
            {storlek ? (
              <>
                Med bilder <span className="obruten">≈ {formateraBytes(storlek.med)}</span>. Utan bilder <span className="obruten">≈ {formateraBytes(storlek.utan)}</span>.
              </>
            ) : (
              'Räknar ut storleken …'
            )}
            {!medBilder && ' Utan bilder behåller en återställning appens bilder för recepten i kopian.'}
          </p>
        </div>
      )}
      <div className="knapprad">
        {/* B7: högst en fylld knapp – medan Dela nu visas är den här tonad */}
        <button type="button" className={vantande?.kanDela ? 'knapp' : 'knapp knapp-primar'} disabled={arbetar} onClick={() => void exportera()}>
          {kompakt ? 'Spara nu' : 'Spara säkerhetskopia'}
        </button>
        {meddelande && (
          <p className="ruta ruta-info" role="status">
            {meddelande}
          </p>
        )}
        {vantande?.kanDela && (
          <button type="button" className="knapp knapp-primar" onClick={() => void dela(vantande.fil)}>
            Dela nu
          </button>
        )}
        {vantande && (
          <button
            type="button"
            className="knapp knapp-text"
            onClick={() => {
              laddaNer(vantande.fil)
              void sparad('Säkerhetskopian är nedladdad. Du hittar den i Nedladdningar.')
            }}
          >
            Ladda ner i stället
          </button>
        )}
        {children}
      </div>
    </>
  )
}
