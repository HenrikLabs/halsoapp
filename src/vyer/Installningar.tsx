import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { useFraga, useIdag } from '../app/hooks'
import { aktivtHuvudprogram, maltext, naringsmal } from '../db/program'
import { Avsnitt, Ikonruta, Radlank } from '../komponenter/Byggstenar'
import { behoverSakerhetskopia } from '../sondag/flode'
import { stegmalVid } from '../traning/stegmal'
import { sedanText } from '../lib/text'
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
import { listaOgonblicksbildinfo, type Ogonblicksbildinfo } from '../db/ogonblicksbild'
import { borttagningstext } from '../db/ogonblicksbildRegler'
import { IkonTillbaka } from '../komponenter/Ikoner'
import { datumForTidpunkt, formateraDatum } from '../lib/datum'
import { formateraBytes, formateraHeltal } from '../lib/tal'
import { tabellnamn } from '../lib/text'
import { SparaSakerhetskopia, useSenasteSakerhetskopia } from '../komponenter/SparaSakerhetskopia'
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
  const [sida, undersida] = undervagFranHash(useHash())
  if (sida === 'mat') return <MatInstallning db={db} />
  if (sida === 'mal') return <MalInstallning db={db} oppna={undersida} />
  if (sida === 'inkop') return <InkopInstallning db={db} />
  if (sida === 'kopia') return <Kopiasida db={db} />
  if (sida === 'morgon')
    return (
      <Undersida titel="Morgonregistrering">
        <MorgonInstallning db={db} />
      </Undersida>
    )
  if (sida === 'import')
    return (
      <Undersida titel="Import och export">
        <ImportExport db={db} />
      </Undersida>
    )
  if (sida === 'lagring') return <Lagringssida db={db} />
  if (sida === 'om') return <Omsida db={db} />
  return <Huvudsida db={db} />
}

/** En undersida till Inställningar: tillbaka, rubrik och innehållet. */
function Undersida({ titel, children }: { titel: string; children: ReactNode }) {
  return (
    <main className="sida">
      <button type="button" className="tillbaka" onClick={() => gaTill('installningar')}>
        <IkonTillbaka /> Inställningar
      </button>
      <header className="sidhuvud">
        <h1>{titel}</h1>
      </header>
      {children}
    </main>
  )
}

/**
 * Huvudsidan (designrunda 2): grupperade rader med ikon, aktuellt värde och pil.
 * Säkerhetskopian är en vanlig rad i Telefonen och appen. Efter 7 dagar utan kopia
 * flyttar den upp överst som en framhävd rad i varningsfärg med Spara nu.
 */
function Huvudsida({ db }: { db: StadigDatabas }) {
  const idag = useIdag()
  const senaste = useSenasteSakerhetskopia(db)
  const program = useFraga(useCallback(() => db.program.toArray(), [db]))
  const [lagring, setLagring] = useState<Lagringsstatus | null>(null)

  useEffect(() => {
    void lasLagringsstatus().then(setLagring)
  }, [])

  if (senaste === undefined || !program) return null
  const gammal = behoverSakerhetskopia(senaste, idag)
  const kopiatext = senaste ? `Senast ${sedanText(senaste, idag)}` : 'Ingen kopia sparad än'
  const aktivt = aktivtHuvudprogram(program, idag)
  const mal = aktivt ? naringsmal(aktivt, idag) : null
  const steg = aktivt ? stegmalVid(aktivt, idag) : null
  const kort = (t: string) => t.replace(' kcal/dag', '').replace(' g protein/dag', '')
  const malsub = !aktivt
    ? 'Inget aktivt program'
    : [
        mal?.kcal ? `Energi ${kort(maltext('kcal', mal.kcal))}` : null,
        mal?.protein ? `protein ${kort(maltext('protein', mal.protein))}` : null,
        steg !== null ? `steg ${formateraHeltal(steg)}` : null,
      ]
        .filter(Boolean)
        .join(' · ') || 'Energi, protein och steg per dag'

  return (
    <main className="sida">
      <button type="button" className="tillbaka" onClick={() => gaTill('idag')}>
        <IkonTillbaka /> Idag
      </button>
      <header className="sidhuvud">
        <h1>Inställningar</h1>
      </header>

      {gammal && (
        <section className="kopiavarning" aria-label="Säkerhetskopia">
          <div className="kopiavarning-huvud">
            <Ikonruta namn="sakerhet" />
            <span className="radlank-text">
              Säkerhetskopia
              <small>{kopiatext}. All data finns bara i den här telefonen.</small>
            </span>
          </div>
          <SparaSakerhetskopia db={db} kompakt />
        </section>
      )}

      <Avsnitt id="plan" titel="Plan och mål">
        <ul className="lista radlista radlista-kort">
          <li>
            <Radlank ikon="mal" titel="Mål" sub={malsub} href={hashForVy('installningar', 'mal')} />
          </li>
          <li>
            <Radlank ikon="mat" titel="Mat" sub="Mina måltider, veckomall, matsal och kyl" href={hashForVy('installningar', 'mat')} />
          </li>
          <li>
            <Radlank ikon="handla" titel="Inköp" sub="Kategorier, basvaror och återkommande varor" href={hashForVy('installningar', 'inkop')} />
          </li>
        </ul>
      </Avsnitt>

      <Avsnitt id="registrering" titel="Registrering och data">
        <ul className="lista radlista radlista-kort">
          <li>
            <Radlank ikon="morgon" titel="Morgonregistrering" sub="Vad som visas i registreringen" href={hashForVy('installningar', 'morgon')} />
          </li>
          <li>
            <Radlank ikon="importera" titel="Import och export" sub="Recept, veckomeny, dagslogg, program, historik och instruktion till AI-coach" href={hashForVy('installningar', 'import')} />
          </li>
        </ul>
      </Avsnitt>

      <Avsnitt id="telefonen" titel="Telefonen och appen">
        <ul className="lista radlista radlista-kort">
          {!gammal && (
            <li>
              <Radlank ikon="sakerhet" titel="Säkerhetskopia" sub={kopiatext} href={hashForVy('installningar', 'kopia')} />
            </li>
          )}
          <li>
            <Radlank
              ikon="lagring"
              titel="Lagring"
              sub={`Beständig lagring: ${lagring?.bestandig === true ? 'på' : lagring?.bestandig === false ? 'av' : 'okänt'} · ${formateraBytes(lagring?.anvant)}`}
              varde={lagring?.bestandig === false ? <span className="varningstext">Åtgärda</span> : undefined}
              href={hashForVy('installningar', 'lagring')}
            />
          </li>
          <li>
            <Radlank ikon="info" titel="Om appen" sub={`Version ${__APPVERSION__} · Vad är nytt`} href={hashForVy('installningar', 'om')} />
          </li>
        </ul>
      </Avsnitt>
    </main>
  )
}

/** Säkerhetskopia: spara och återställ från fil, med förhandsgranskning före återställning. */
function Kopiasida({ db }: { db: StadigDatabas }) {
  const [aterstallning, setAterstallning] = useState<Aterstallning>({ steg: 'vila' })
  const filval = useRef<HTMLInputElement>(null)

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

  return (
    <Undersida titel="Säkerhetskopia">
      <p className="brodtext">
        All data finns bara i den här telefonen. Spara en säkerhetskopia varje vecka, till exempel i Google Drive. Receptbilderna följer med, om du inte väljer Utan bilder.
      </p>
      <SparaSakerhetskopia db={db}>
        <button type="button" className="knapp knapp-tonal" onClick={() => filval.current?.click()}>
          Återställ från fil
        </button>
        <input ref={filval} className="dold" type="file" accept=".txt,.json,text/plain,application/json" onChange={(e) => void filVald(e.target.files?.[0])} />
      </SparaSakerhetskopia>
      <Aterstallningsvy tillstand={aterstallning} onBekrafta={(k) => void bekraftaAterstallning(k)} onAvbryt={() => setAterstallning({ steg: 'vila' })} />
    </Undersida>
  )
}

function Lagringssida({ db }: { db: StadigDatabas }) {
  const [lagring, setLagring] = useState<Lagringsstatus | null>(null)
  const [bilder, setBilder] = useState<{ antal: number; bytes: number } | null>(null)
  const [ogonblick, setOgonblick] = useState<Ogonblicksbildinfo[] | null>(null)

  useEffect(() => {
    void lasLagringsstatus().then(setLagring)
    void bildstatistik(db).then(setBilder)
    void listaOgonblicksbildinfo(db.name).then(setOgonblick, () => setOgonblick([]))
  }, [db])

  async function bestandig() {
    await begarBestandigLagring()
    setLagring(await lasLagringsstatus())
  }

  return (
    <Undersida titel="Lagring">
      <div className="grupp">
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
      </div>
      {lagring?.bestandig !== true && (
        <>
          <p className="brodtext">
            Med beständig lagring rensar Chrome inte appens data när telefonen får ont om utrymme. Det beviljas oftast när appen är installerad på hemskärmen.
          </p>
          <div className="knapprad">
            <button type="button" className="knapp knapp-tonal" onClick={() => void bestandig()}>
              Be om beständig lagring
            </button>
          </div>
        </>
      )}
      <Avsnitt id="ogonblicksbilder" titel="Ögonblicksbilder" antal={ogonblick?.length ?? null}>
        <p className="brodtext">
          En kopia av all data som appen sparar själv före en uppgradering eller återställning. Den tas bort 30 dagar efter att uppgraderingen lyckades. Den senaste sparas alltid.
        </p>
        {ogonblick && ogonblick.length > 0 && (
          <div className="grupp">
            {ogonblick.map((b, i) => {
              const dag = datumForTidpunkt(b.tidpunkt)
              return (
                <div key={b.id} className="rad siffror">
                  <span>
                    {dag ? formateraDatum(dag, 'kortMedAr') : 'Okänt datum'} · {b.orsak === 'fore-migrering' ? 'före uppgradering' : 'före återställning'}
                    <small className="ogonblick-under">
                      Databasversion {b.schemaversion} · {borttagningstext(b, i === 0, db.verno)}
                    </small>
                  </span>
                  <span>≈ {formateraBytes(b.bytes)}</span>
                </div>
              )
            })}
          </div>
        )}
        {ogonblick?.length === 0 && <p className="brodtext svag">Inga ögonblicksbilder sparade.</p>}
      </Avsnitt>
      <p className="ruta" style={{ marginTop: 16 }}>
        Om du rensar webbplatsdata för appen i Chrome, eller avinstallerar den, raderas all data. Bara en säkerhetskopia kan få tillbaka den.
      </p>
    </Undersida>
  )
}

function Omsida({ db }: { db: StadigDatabas }) {
  return (
    <Undersida titel="Om appen">
      <div className="grupp">
        <div className="rad siffror">
          <span className="etikett">Version</span>
          <span>{__APPVERSION__}</span>
        </div>
        <div className="rad siffror">
          <span className="etikett">Databasversion</span>
          <span>{db.verno}</span>
        </div>
      </div>
      <div className="sektion">
        <Uppdateringsrad />
      </div>
      <div className="sektion">
        <ul className="lista radlista radlista-kort">
          <li>
            <Radlank ikon="info" titel="Vad är nytt" sub="Ändringar i varje version" href={hashForVy('nytt')} />
          </li>
        </ul>
      </div>
    </Undersida>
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
          {s.utanBilder && (
            <p className="ruta ruta-info">
              Kopian sparades utan receptbilder. Appens bilder behålls för recepten som finns i kopian. Bilder till andra recept tas bort.
            </p>
          )}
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
