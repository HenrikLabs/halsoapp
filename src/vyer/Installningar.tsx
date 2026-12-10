import { useEffect, useRef, useState } from 'react'
import { ImportExport } from './ImportExport'
import { MorgonInstallning } from './MorgonInstallning'
import { gaTill, hashForVy, undervagFranHash, useHash } from '../app/navigering'
import { sokEfterUppdatering, uppdatera, useUppdatering } from '../app/uppdatering'
import { InkopInstallning } from './installningar/InkopInstallning'
import { MalInstallning } from './installningar/MalInstallning'
import { MatInstallning } from './installningar/MatInstallning'
import type { StadigDatabas } from '../db/databas'
import { begarBestandigLagring, lasLagringsstatus, type Lagringsstatus } from '../db/lagring'
import { bildstatistik } from '../db/recept'
import { IkonPil, IkonTillbaka } from '../komponenter/Ikoner'
import { datumForTidpunkt, formateraDatum } from '../lib/datum'
import { formateraBytes, formateraHeltal } from '../lib/tal'
import { tabellnamn } from '../lib/text'
import { SparaSakerhetskopia } from '../komponenter/SparaSakerhetskopia'
import { aterstallSakerhetskopia } from '../sakerhetskopia/databaskopia'
import {
  sammanfatta,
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
  const [aterstallning, setAterstallning] = useState<Aterstallning>({ steg: 'vila' })
  const [lagring, setLagring] = useState<Lagringsstatus | null>(null)
  const [bilder, setBilder] = useState<{ antal: number; bytes: number } | null>(null)
  const filval = useRef<HTMLInputElement>(null)

  useEffect(() => {
    void lasLagringsstatus().then(setLagring)
    void bildstatistik(db).then(setBilder)
  }, [db])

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
        <p className="brodtext">
          All data finns bara i den här telefonen. Spara en säkerhetskopia varje vecka, till exempel i Google Drive.
          Receptbilderna följer med i kopian.
        </p>
        <SparaSakerhetskopia db={db}>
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
        </SparaSakerhetskopia>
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
                  Energi, protein och steg per dag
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
        <Uppdateringsrad />
        <a className="knapp knapp-text" href={hashForVy('nytt')}>
          Vad är nytt
        </a>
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

/** Uppdatering: Uppdatera nu när en ny version väntar, annars Sök efter uppdatering. */
function Uppdateringsrad() {
  const u = useUppdatering()
  return (
    <>
      <div className="rad">
        <span className="etikett">Uppdatering</span>
        <span>{u.uppdaterar ? 'Uppdaterar …' : u.vantar ? 'Ny version väntar' : u.soker ? 'Söker …' : (u.sokSvar ?? '')}</span>
      </div>
      {u.vantar ? (
        <button type="button" className="knapp knapp-primar knapp-bred" disabled={u.uppdaterar} onClick={uppdatera}>
          Uppdatera nu
        </button>
      ) : (
        <button type="button" className="knapp knapp-tonal knapp-bred" disabled={u.soker} onClick={() => void sokEfterUppdatering()}>
          Sök efter uppdatering
        </button>
      )}
    </>
  )
}
