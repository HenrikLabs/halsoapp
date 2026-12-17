/**
 * Spara säkerhetskopia: dela via Androids delningsmeny, eller ladda ner.
 * Används i Inställningar och i söndagsgenomgångens sista steg (BESLUT.md, ”Säkerhetskopia: dela eller ladda ner”).
 */
import { useCallback, useEffect, useReducer, useRef, useState, type ReactNode } from 'react'
import { useFraga, useIdag } from '../app/hooks'
import type { StadigDatabas } from '../db/databas'
import { sedanText } from '../lib/text'
import { META_SENASTE_SAKERHETSKOPIA, markeraSakerhetskopiaSparad, skapaSakerhetskopia } from '../sakerhetskopia/databaskopia'
import { delaFil, laddaNer, skapaTextfil } from '../sakerhetskopia/dela'
import { filnamn, filstorlek, tillText, utanBilder } from '../sakerhetskopia/format'
import { STARTLAGE, innehallstext, kopiaReducer, type Kopialage } from '../sakerhetskopia/kopialage'
import { formateraBytes } from '../lib/tal'

/** Tidpunkten för senaste säkerhetskopian. null = aldrig. undefined medan den läses. */
export function useSenasteSakerhetskopia(db: StadigDatabas): string | null | undefined {
  return useFraga(useCallback(() => db.meta.get(META_SENASTE_SAKERHETSKOPIA).then((m) => (typeof m?.varde === 'string' ? m.varde : null)), [db]))
}

/** `kompakt`: bara knappen Spara nu och beskeden, utan raden Senaste säkerhetskopia (varningsraden överst i Inställningar). */
export function SparaSakerhetskopia({ db, onSparad, kompakt = false, children }: { db: StadigDatabas; onSparad?: () => void; kompakt?: boolean; children?: ReactNode }) {
  const datum = useIdag()
  const senaste = useSenasteSakerhetskopia(db)
  const [arbetar, setArbetar] = useState(false)
  /**
   * S16: med eller utan receptbilder (förvalt med; valet visas inte i den kompakta varianten).
   * S2: den väntande filen hör till ett bildläge. Byte av läge tömmer den, och svar från före bytet ignoreras.
   */
  const [lage, skicka] = useReducer(kopiaReducer<File>, STARTLAGE as Kopialage<File>)
  const { medBilder, vantande, meddelande } = lage
  /** Samma generation som i lage, men uppdaterad direkt i trycket, så att en gammal fil aldrig delas. */
  const generation = useRef(0)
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

  function valjLage(med: boolean) {
    if (med === medBilder) return
    generation.current++
    skicka({ typ: 'valjLage', medBilder: med })
  }

  async function sparad(gen: number, text: string) {
    await markeraSakerhetskopiaSparad(db)
    skicka({ typ: 'besked', generation: gen, meddelande: text })
    onSparad?.()
  }

  async function dela(gen: number, fil: File, med: boolean) {
    const innehall = innehallstext(med, fil.size)
    const resultat = await delaFil(fil)
    if (resultat === 'delad') {
      await sparad(gen, `Säkerhetskopian (${innehall}) är skickad. Kontrollera att den hamnade där du valde, t.ex. i Google Drive.`)
    } else if (resultat === 'avbruten') {
      skicka({ typ: 'vantar', generation: gen, vantande: { fil, kanDela: true, medBilder: med }, meddelande: null })
    } else if (resultat === 'nekad') {
      skicka({ typ: 'vantar', generation: gen, vantande: { fil, kanDela: true, medBilder: med }, meddelande: `Säkerhetskopian är klar (${innehall}). Tryck på Dela nu för att öppna delningsmenyn.` })
    } else {
      skicka({ typ: 'vantar', generation: gen, vantande: { fil, kanDela: false, medBilder: med }, meddelande: `Den här webbläsaren kan inte dela filer. Ladda ner säkerhetskopian (${innehall}) i stället.` })
    }
  }

  async function exportera() {
    const gen = ++generation.current
    const med = kompakt || medBilder
    skicka({ typ: 'start' })
    setArbetar(true)
    try {
      const kopia = await skapaSakerhetskopia(db, new Date(), med)
      // S2: läget byttes medan filen skapades – den här filen får inte delas.
      if (gen !== generation.current) return
      await dela(gen, skapaTextfil(filnamn(datum), tillText(kopia)), med)
    } catch (e) {
      skicka({ typ: 'besked', generation: gen, meddelande: `Det gick inte att skapa säkerhetskopian: ${(e as Error).message}` })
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
            <button type="button" className="segment-knapp" aria-pressed={medBilder} onClick={() => valjLage(true)}>
              Med bilder
            </button>
            <button type="button" className="segment-knapp" aria-pressed={!medBilder} onClick={() => valjLage(false)}>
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
          <button type="button" className="knapp knapp-primar" onClick={() => void dela(lage.generation, vantande.fil, vantande.medBilder)}>
            Dela nu
          </button>
        )}
        {vantande && (
          <button
            type="button"
            className="knapp knapp-text"
            onClick={() => {
              laddaNer(vantande.fil)
              void sparad(lage.generation, `Säkerhetskopian (${innehallstext(vantande.medBilder, vantande.fil.size)}) är nedladdad. Du hittar den i Nedladdningar.`)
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
