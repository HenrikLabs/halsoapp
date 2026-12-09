import { useCallback, useEffect, useRef, useState } from 'react'
import { ImportExport } from './ImportExport'
import { MorgonInstallning } from './MorgonInstallning'
import { useIdag } from '../app/hooks'
import { gaTill, hashForVy, undervagFranHash, useHash } from '../app/navigering'
import { InkopInstallning } from './installningar/InkopInstallning'
import { MalInstallning } from './installningar/MalInstallning'
import { MatInstallning } from './installningar/MatInstallning'
import { lasMeta, type StadigDatabas } from '../db/databas'
import { begarBestandigLagring, lasLagringsstatus, type Lagringsstatus } from '../db/lagring'
import { bildstatistik } from '../db/recept'
import { IkonPil, IkonTillbaka } from '../komponenter/Ikoner'
import { datumForTidpunkt, formateraDatum } from '../lib/datum'
import { formateraBytes, formateraHeltal } from '../lib/tal'
import { sedanText, tabellnamn } from '../lib/text'
import {
  META_SENASTE_SAKERHETSKOPIA,
  aterstallSakerhetskopia,
  markeraSakerhetskopiaSparad,
  skapaSakerhetskopia,
} from '../sakerhetskopia/databaskopia'
import { delaFil, laddaNer, skapaTextfil } from '../sakerhetskopia/dela'
import {
  filnamn,
  sammanfatta,
  tillText,
  tolkaSakerhetskopia,
  type Sakerhetskopia,
  type Sammanfattning,
} from '../sakerhetskopia/format'

type Aterstallning =
  | { steg: 'vila' }
  | { steg: 'granska'; kopia: Sakerhetskopia; sammanfattning: Sammanfattning; varningar: string[] }
  | { steg: 'arbetar' }
  | { steg: 'klar' }
  | { steg: 'fel'; fel: string }

export function Installningar({ db }: { db: StadigDatabas }) {
  const [sida] = undervagFranHash(useHash())
  if (sida === 'mat') return <MatInstallning db={db} />
  if (sida === 'mal') return <MalInstallning db={db} />
  if (sida === 'inkop') return <InkopInstallning db={db} />
  return <Huvudsida db={db} />
}

function Huvudsida({ db }: { db: StadigDatabas }) {
  const datum = useIdag()
  const [senaste, setSenaste] = useState<string | null>(null)
  const [exportmeddelande, setExportmeddelande] = useState<string | null>(null)
  const [exporterar, setExporterar] = useState(false)
  /** Färdig fil som väntar på ett nytt tryck, om delningen nekades eller inte stöds. */
  const [vantandeFil, setVantandeFil] = useState<{ fil: File; kanDela: boolean } | null>(null)
  const [aterstallning, setAterstallning] = useState<Aterstallning>({ steg: 'vila' })
  const [lagring, setLagring] = useState<Lagringsstatus | null>(null)
  const [bilder, setBilder] = useState<{ antal: number; bytes: number } | null>(null)
  const filval = useRef<HTMLInputElement>(null)

  const lasSenaste = useCallback(
    () => lasMeta<string>(db, META_SENASTE_SAKERHETSKOPIA).then((v) => setSenaste(v ?? null)),
    [db],
  )

  useEffect(() => {
    void lasSenaste()
    void lasLagringsstatus().then(setLagring)
    void bildstatistik(db).then(setBilder)
  }, [lasSenaste, db])

  async function sparad(meddelande: string) {
    setVantandeFil(null)
    await markeraSakerhetskopiaSparad(db)
    await lasSenaste()
    setExportmeddelande(meddelande)
  }

  async function dela(fil: File) {
    const resultat = await delaFil(fil)
    if (resultat === 'delad') {
      await sparad('Säkerhetskopian är skickad. Kontrollera att den hamnade där du valde, t.ex. i Google Drive.')
    } else if (resultat === 'avbruten') {
      setVantandeFil({ fil, kanDela: true })
      setExportmeddelande(null)
    } else if (resultat === 'nekad') {
      setVantandeFil({ fil, kanDela: true })
      setExportmeddelande('Säkerhetskopian är klar. Tryck på Dela nu för att öppna delningsmenyn.')
    } else {
      setVantandeFil({ fil, kanDela: false })
      setExportmeddelande('Den här webbläsaren kan inte dela filer. Ladda ner säkerhetskopian i stället.')
    }
  }

  async function exportera() {
    setExporterar(true)
    setExportmeddelande(null)
    setVantandeFil(null)
    try {
      const kopia = await skapaSakerhetskopia(db)
      await dela(skapaTextfil(filnamn(datum), tillText(kopia)))
    } catch (e) {
      setExportmeddelande(`Det gick inte att skapa säkerhetskopian: ${(e as Error).message}`)
    } finally {
      setExporterar(false)
    }
  }

  async function laddaNerVantande(fil: File) {
    laddaNer(fil)
    await sparad('Säkerhetskopian är nedladdad. Du hittar den i Nedladdningar.')
  }

  async function filVald(fil: File | undefined) {
    if (!fil) return
    const resultat = tolkaSakerhetskopia(await fil.text())
    if (filval.current) filval.current.value = ''
    if (!resultat.ok) {
      setAterstallning({ steg: 'fel', fel: resultat.fel })
      return
    }
    setAterstallning({
      steg: 'granska',
      kopia: resultat.kopia,
      sammanfattning: sammanfatta(resultat.kopia),
      varningar: resultat.varningar,
    })
  }

  async function bekraftaAterstallning(kopia: Sakerhetskopia) {
    setAterstallning({ steg: 'arbetar' })
    try {
      await aterstallSakerhetskopia(db, kopia)
      setAterstallning({ steg: 'klar' })
    } catch (e) {
      setAterstallning({ steg: 'fel', fel: `Återställningen misslyckades. Ingenting har ändrats. (${(e as Error).message})` })
    }
  }

  async function bestandig() {
    await begarBestandigLagring()
    setLagring(await lasLagringsstatus())
  }

  return (
    <main className="sida">
      <button type="button" className="tillbaka" onClick={() => gaTill('idag')}>
        <IkonTillbaka /> Idag
      </button>
      <header className="sidhuvud">
        <h1>Inställningar</h1>
      </header>

      <section className="sektion" aria-labelledby="rubrik-kopia">
        <h2 id="rubrik-kopia" className="sektionsrubrik">
          Säkerhetskopia
        </h2>
        <div className="rad">
          <span className="etikett">Senaste säkerhetskopia</span>
          <span>{sedanText(senaste, datum)}</span>
        </div>
        <p className="brodtext">
          All data finns bara i den här telefonen. Spara en säkerhetskopia varje vecka, till exempel i Google Drive.
          Receptbilderna följer med i kopian.
        </p>
        <div className="knapprad">
          <button type="button" className="knapp knapp-primar" disabled={exporterar} onClick={() => void exportera()}>
            Spara säkerhetskopia
          </button>
          {exportmeddelande && (
            <p className="ruta ruta-info" role="status">
              {exportmeddelande}
            </p>
          )}
          {vantandeFil?.kanDela && (
            <button type="button" className="knapp knapp-primar" onClick={() => void dela(vantandeFil.fil)}>
              Dela nu
            </button>
          )}
          {vantandeFil && (
            <button type="button" className="knapp knapp-text" onClick={() => void laddaNerVantande(vantandeFil.fil)}>
              Ladda ner i stället
            </button>
          )}
          <button type="button" className="knapp" onClick={() => filval.current?.click()}>
            Återställ från fil
          </button>
          <input
            ref={filval}
            className="dold"
            type="file"
            accept=".txt,.json,text/plain,application/json"
            onChange={(e) => void filVald(e.target.files?.[0])}
          />
        </div>
        <Aterstallningsvy
          tillstand={aterstallning}
          onBekrafta={(k) => void bekraftaAterstallning(k)}
          onAvbryt={() => setAterstallning({ steg: 'vila' })}
        />
      </section>

      <section className="sektion" aria-labelledby="rubrik-plan">
        <h2 id="rubrik-plan" className="sektionsrubrik">
          Mål, mat och inköp
        </h2>
        <ul className="lista">
          <li>
            <a className="listrad" href={hashForVy('installningar', 'mal')}>
              <span>
                Mål
                <small className="svag" style={{ display: 'block' }}>
                  Energi och protein per dag
                </small>
              </span>
              <IkonPil />
            </a>
          </li>
          <li>
            <a className="listrad" href={hashForVy('installningar', 'mat')}>
              <span>
                Mat
                <small className="svag" style={{ display: 'block' }}>
                  Standardmåltider, veckomall, matsal och kyl
                </small>
              </span>
              <IkonPil />
            </a>
          </li>
          <li>
            <a className="listrad" href={hashForVy('installningar', 'inkop')}>
              <span>
                Inköp
                <small className="svag" style={{ display: 'block' }}>
                  Kategorier, basvaror och återkommande varor
                </small>
              </span>
              <IkonPil />
            </a>
          </li>
        </ul>
      </section>

      <section className="sektion" aria-labelledby="rubrik-morgon">
        <h2 id="rubrik-morgon" className="sektionsrubrik">
          Morgonregistrering
        </h2>
        <MorgonInstallning db={db} />
      </section>

      <section className="sektion" aria-labelledby="rubrik-import">
        <h2 id="rubrik-import" className="sektionsrubrik">
          Import och export
        </h2>
        <ImportExport db={db} />
      </section>

      <section className="sektion" aria-labelledby="rubrik-lagring">
        <h2 id="rubrik-lagring" className="sektionsrubrik">
          Lagring
        </h2>
        <div className="rad">
          <span className="etikett">Beständig lagring</span>
          <span>{lagring?.bestandig === true ? 'På' : lagring?.bestandig === false ? 'Av' : 'Okänt'}</span>
        </div>
        <div className="rad siffror">
          <span className="etikett">Använt utrymme</span>
          <span>{formateraBytes(lagring?.anvant)}</span>
        </div>
        <div className="rad siffror">
          <span className="etikett">Receptbilder</span>
          <span>{bilder ? (bilder.antal === 0 ? 'inga' : `${formateraHeltal(bilder.antal)} st, ${formateraBytes(bilder.bytes)}`) : ''}</span>
        </div>
        {lagring?.bestandig !== true && (
          <>
            <p className="brodtext">
              Med beständig lagring rensar Chrome inte appens data när telefonen får ont om utrymme. Det beviljas oftast
              när appen är installerad på hemskärmen.
            </p>
            <div className="knapprad">
              <button type="button" className="knapp" onClick={() => void bestandig()}>
                Be om beständig lagring
              </button>
            </div>
          </>
        )}
        <p className="ruta" style={{ marginTop: 16 }}>
          Om du rensar webbplatsdata för appen i Chrome, eller avinstallerar den, raderas all data. Bara en
          säkerhetskopia kan få tillbaka den.
        </p>
      </section>

      <section className="sektion" aria-labelledby="rubrik-om">
        <h2 id="rubrik-om" className="sektionsrubrik">
          Om appen
        </h2>
        <div className="rad siffror">
          <span className="etikett">Version</span>
          <span>{__APPVERSION__}</span>
        </div>
        <div className="rad siffror">
          <span className="etikett">Databasversion</span>
          <span>{db.verno}</span>
        </div>
      </section>
    </main>
  )
}

function Aterstallningsvy({
  tillstand,
  onBekrafta,
  onAvbryt,
}: {
  tillstand: Aterstallning
  onBekrafta: (kopia: Sakerhetskopia) => void
  onAvbryt: () => void
}) {
  switch (tillstand.steg) {
    case 'vila':
      return null
    case 'arbetar':
      return <p className="brodtext" role="status">Återställer …</p>
    case 'fel':
      return (
        <div style={{ marginTop: 16 }}>
          <p className="felmeddelande" role="alert">
            {tillstand.fel}
          </p>
          <button type="button" className="knapp knapp-text" onClick={onAvbryt}>
            Stäng
          </button>
        </div>
      )
    case 'klar':
      return (
        <div className="ruta ruta-info" role="status" style={{ marginTop: 16 }}>
          <p>Klart. Säkerhetskopian är återställd.</p>
          <div className="knapprad">
            <button type="button" className="knapp knapp-primar" onClick={() => window.location.reload()}>
              Starta om appen
            </button>
          </div>
        </div>
      )
    case 'granska': {
      const { sammanfattning: s, varningar, kopia } = tillstand
      const exportdag = datumForTidpunkt(s.exporterad)
      return (
        <div style={{ marginTop: 24 }} aria-labelledby="rubrik-granska" role="group">
          <h3 id="rubrik-granska" className="sektionsrubrik">
            Granska innan du återställer
          </h3>
          <div className="rad">
            <span className="etikett">Sparad</span>
            <span>{exportdag ? formateraDatum(exportdag, 'medAr') : 'okänt'}</span>
          </div>
          <div className="rad">
            <span className="etikett">Datum</span>
            <span>
              {!s.datumintervall
                ? 'inga datum'
                : s.datumintervall.fran === s.datumintervall.till
                  ? formateraDatum(s.datumintervall.fran, 'kortMedAr')
                  : `${formateraDatum(s.datumintervall.fran, 'kortMedAr')} – ${formateraDatum(s.datumintervall.till, 'kortMedAr')}`}
            </span>
          </div>
          {s.tabeller
            .map((t) => ({ ...t, svensktNamn: tabellnamn(t.namn) }))
            .sort((a, b) => a.svensktNamn.localeCompare(b.svensktNamn, 'sv'))
            .map((t) => (
              <div className="rad siffror" key={t.namn}>
                <span className="etikett">{t.svensktNamn}</span>
                <span>{formateraHeltal(t.antal)}</span>
              </div>
            ))}
          {s.totalt === 0 && <p className="brodtext">Säkerhetskopian är tom.</p>}
          {varningar.map((v) => (
            <p key={v} className="brodtext">
              {v}
            </p>
          ))}
          <p className="ruta" style={{ marginTop: 16 }}>
            Allt som finns i appen nu ersätts med innehållet i säkerhetskopian. En kopia av nuvarande data sparas först i
            telefonen.
          </p>
          <div className="knapprad">
            <button type="button" className="knapp knapp-fara" onClick={() => onBekrafta(kopia)}>
              Ersätt min data
            </button>
            <button type="button" className="knapp knapp-text" onClick={onAvbryt}>
              Avbryt
            </button>
          </div>
        </div>
      )
    }
  }
}
