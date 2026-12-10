/**
 * Söndagsgenomgången (#/sondag): veckan som gått → rapport till coachen → planera nästa vecka →
 * inköpslista → säkerhetskopia. Varje steg sparas, så att den kan pausas och återupptas från Idag.
 */
import { useCallback, useState } from 'react'
import { useFraga, useIdag } from '../../app/hooks'
import { gaTill } from '../../app/navigering'
import type { StadigDatabas } from '../../db/databas'
import { lasInkopsindata, sattPeriod } from '../../db/inkop'
import { hoppaOverMidja, lasMidjaHoppad, sparaMidja } from '../../db/intag'
import { tolkaCm } from '../../db/kroppsmatt'
import { IkonTillbaka } from '../../komponenter/Ikoner'
import { SparaSakerhetskopia, useSenasteSakerhetskopia } from '../../komponenter/SparaSakerhetskopia'
import { formateraDatum, laggTillDagar, type Datum } from '../../lib/datum'
import { formateraDecimal } from '../../lib/tal'
import { byggInkopslista } from '../../plan/inkopslista'
import { kopieraVecka } from '../../plan/maltider'
import { veckonaring } from '../../plan/naring'
import {
  ANTAL_STEG,
  STEG,
  arAktuellt,
  avsluta,
  behoverSakerhetskopia,
  foreslaMidja,
  gaTillSteg,
  planeringsvecka,
  startaFlode,
  type Sondagsflode,
} from '../../sondag/flode'
import { RapportPanel, useVeckorapport } from '../rapport/stod'
import { visaVecka } from '../vecka/Veckoplan'
import { Naringstext, nyttId, useAngra, usePlanlage, useProfil } from '../vecka/stod'
import { sparaFlode, useSondagsflode } from './stod'
import { Veckosammanfattning } from './Veckosammanfattning'
import { Sondagsinsikter } from '../insikter/Sondagsinsikter'

export function Sondagsgenomgang({ db }: { db: StadigDatabas }) {
  const idag = useIdag()
  const sparat = useSondagsflode(db)
  if (sparat === undefined) return null
  // Öppnad utan pågående genomgång (t.ex. via en gammal länk): börja om för den här veckan.
  const flode = sparat && arAktuellt(sparat, idag) ? sparat : startaFlode(idag)
  return <Flode db={db} flode={flode} />
}

function Flode({ db, flode }: { db: StadigDatabas; flode: Sondagsflode }) {
  const steg = STEG[flode.steg - 1] ?? STEG[0]
  const ga = (nytt: number) => {
    void sparaFlode(db, gaTillSteg(flode, nytt))
    window.scrollTo(0, 0)
  }
  const klar = async () => {
    await sparaFlode(db, avsluta(flode))
    gaTill('idag')
  }

  return (
    <main className="sida">
      <button
        type="button"
        className="tillbaka"
        onClick={() => {
          void sparaFlode(db, flode)
          gaTill('idag')
        }}
      >
        <IkonTillbaka /> Pausa
      </button>
      <header className="sidhuvud">
        <div>
          <h1>{steg.namn}</h1>
          <p className="underrubrik siffror">
            Söndagsgenomgång · steg {flode.steg} av {ANTAL_STEG}
          </p>
        </div>
      </header>
      <ol className="stegrad" aria-label="Steg">
        {STEG.map((s, i) => (
          <li key={s.id} className={i + 1 < flode.steg ? 'gjort' : i + 1 === flode.steg ? 'aktivt' : ''} aria-current={i + 1 === flode.steg ? 'step' : undefined}>
            <span className="dold">{s.namn}</span>
          </li>
        ))}
      </ol>

      {steg.id === 'veckan' && <StegVeckan db={db} flode={flode} />}
      {steg.id === 'rapport' && <StegRapport db={db} flode={flode} />}
      {steg.id === 'planera' && <StegPlanera db={db} flode={flode} />}
      {steg.id === 'inkop' && <StegInkop db={db} flode={flode} />}
      {steg.id === 'sakerhetskopia' && <StegSakerhetskopia db={db} />}

      <div className="stegknappar">
        {flode.steg > 1 && (
          <button type="button" className="knapp" onClick={() => ga(flode.steg - 1)}>
            Tillbaka
          </button>
        )}
        {flode.steg < ANTAL_STEG ? (
          <button type="button" className="knapp knapp-primar" onClick={() => ga(flode.steg + 1)}>
            Nästa
          </button>
        ) : (
          <button type="button" className="knapp knapp-primar" onClick={() => void klar()}>
            Klar
          </button>
        )}
      </div>
    </main>
  )
}

function StegVeckan({ db, flode }: { db: StadigDatabas; flode: Sondagsflode }) {
  const rapport = useVeckorapport(db, flode.vecka)
  if (!rapport) return null
  return (
    <>
      <p className="brodtext svag">
        Vecka {rapport.vecka.vecka} · {formateraDatum(rapport.mandag, 'kort')} – {formateraDatum(rapport.sondag, 'kort')}
      </p>
      <Veckosammanfattning rapport={rapport} />
      <Sondagsinsikter db={db} vecka={flode.vecka} />
      <Midjerad db={db} />
    </>
  )
}

/** Varannan vecka: ”Midja (cm)” med Spara och Hoppa över. */
function Midjerad({ db }: { db: StadigDatabas }) {
  const idag = useIdag()
  const datum = useFraga(useCallback(() => db.kroppsmatt.filter((m) => m.typ === 'midja').toArray(), [db]))
  const hoppad = useFraga(useCallback(() => lasMidjaHoppad(db), [db]))
  const { visa, kvitto } = useAngra(db)
  const [text, setText] = useState('')
  const [fel, setFel] = useState<string | null>(null)
  if (datum === undefined || hoppad === undefined) return null
  if (!foreslaMidja(datum.map((m) => m.datum), hoppad, idag)) return kvitto
  return (
    <section className="sektion" aria-labelledby="rubrik-midja">
      <h2 id="rubrik-midja" className="sektionsrubrik">
        Midjemått
      </h2>
      <p className="falt-hjalp">Varannan vecka. Mät på morgonen, i höjd med naveln.</p>
      <label className="falt">
        <span className="falt-etikett">Midja (cm)</span>
        <input className="inmatning siffror" inputMode="decimal" autoComplete="off" value={text} aria-invalid={fel ? true : undefined} onChange={(e) => setText(e.target.value)} />
      </label>
      {fel && (
        <p className="felmeddelande" role="alert">
          {fel}
        </p>
      )}
      <div className="knapprad">
        <button
          type="button"
          className="knapp knapp-tonal"
          onClick={async () => {
            const t = tolkaCm(text)
            if (!t.ok) return setFel(t.fel)
            setFel(null)
            visa(`Midja ${formateraDecimal(t.cm, 1)} cm sparad`, await sparaMidja(db, idag, t.cm))
            setText('')
          }}
        >
          Spara
        </button>
        <button type="button" className="knapp knapp-text" onClick={() => void hoppaOverMidja(db, idag)}>
          Hoppa över
        </button>
      </div>
    </section>
  )
}

function StegRapport({ db, flode }: { db: StadigDatabas; flode: Sondagsflode }) {
  const rapport = useVeckorapport(db, flode.vecka)
  if (!rapport) return null
  return (
    <>
      <p className="brodtext">
        Skriv gärna en rad om veckan och det du undrar över. Tryck sedan <strong>Dela</strong> och välj din AI-coach, eller <strong>Kopiera</strong> och klistra
        in.
      </p>
      <RapportPanel db={db} rapport={rapport} />
    </>
  )
}

function StegPlanera({ db, flode }: { db: StadigDatabas; flode: Sondagsflode }) {
  const lage = usePlanlage(db)
  const profil = useProfil(db)
  const { kor, kvitto } = useAngra(db)
  if (!lage) return null
  const mandag = planeringsvecka(flode)
  const sondag = laggTillDagar(mandag, 6)
  const maltider = lage.maltider.filter((m) => m.datum >= mandag && m.datum <= sondag).length
  const tillagningar = lage.tillagningar.filter((t) => t.datum >= mandag && t.datum <= sondag && t.status !== 'struken').length

  async function kopiera() {
    await kor('Veckan kopierad', (k) => {
      const r = kopieraVecka(k, flode.vecka, mandag, profil ?? undefined, nyttId)
      if (r.maltider === 0 && r.tillagningar === 0) return r.hoppadeOver > 0 ? 'Nästa vecka är redan planerad – inget kopierades.' : 'Veckan som gått har ingen plan att kopiera.'
    })
  }

  return (
    <>
      <section className="sektion">
        <p className="brodtext siffror">
          Nästa vecka: {formateraDatum(mandag, 'kort')} – {formateraDatum(sondag, 'kort')}
        </p>
        <p className="brodtext siffror">
          {maltider === 0 && tillagningar === 0 ? (
            <span className="svag">Ingenting planerat än.</span>
          ) : (
            <>
              {tillagningar} {tillagningar === 1 ? 'tillagning' : 'tillagningar'} och {maltider} {maltider === 1 ? 'måltid' : 'måltider'} planerade
              <span className="svag">
                {' '}
                · <Naringstext summa={veckonaring(lage, mandag)} kort />
              </span>
            </>
          )}
        </p>
      </section>
      <ul className="meny-lista">
        <li>
          <button type="button" onClick={() => void kopiera()}>
            <span>
              Kopiera veckan som gått
              <small>Bara tomma platser fylls. Kan ångras.</small>
            </span>
          </button>
        </li>
        <li>
          <button type="button" onClick={() => gaTill('importera')}>
            <span>
              Importera från coachen
              <small>Klistra in coachens svar: recept och veckomeny</small>
            </span>
          </button>
        </li>
        <li>
          <button type="button" onClick={() => visaVecka(mandag)}>
            <span>
              Planera själv
              <small>Öppnar Vecka på nästa vecka</small>
            </span>
          </button>
        </li>
      </ul>
      <p className="brodtext svag">Raden överst i Vecka och Importera leder tillbaka hit.</p>
      {kvitto}
    </>
  )
}

function StegInkop({ db, flode }: { db: StadigDatabas; flode: Sondagsflode }) {
  const idag = useIdag()
  const indata = useFraga(useCallback(() => lasInkopsindata(db, idag), [db, idag]))
  if (!indata) return null
  const lista = byggInkopslista(indata)
  const veckansSlut: Datum = laggTillDagar(planeringsvecka(flode), 6)
  const tackerVeckan = indata.till >= veckansSlut && indata.fran <= idag

  return (
    <section className="sektion">
      <p className="brodtext siffror">
        Inköpslistan gäller {formateraDatum(indata.fran, 'kort')} – {formateraDatum(indata.till, 'kort')}: {lista.kvar}{' '}
        {lista.kvar === 1 ? 'vara' : 'varor'} att handla
        {lista.kollaHemma.length > 0 && `, ${lista.kollaHemma.length} att kolla hemma`}.
      </p>
      {!tackerVeckan && (
        <>
          <p className="ruta" style={{ marginBottom: 12 }}>
            Perioden täcker inte hela nästa vecka.
          </p>
          <div className="knapprad">
            <button type="button" className="knapp" onClick={() => void sattPeriod(db, idag, veckansSlut)}>
              Ändra till {formateraDatum(idag, 'kort')} – {formateraDatum(veckansSlut, 'kort')}
            </button>
          </div>
        </>
      )}
      <p className="brodtext">Markera det som finns hemma och lägg till egna varor.</p>
      <div className="knapprad">
        <button type="button" className="knapp knapp-tonal" onClick={() => gaTill('handla')}>
          Öppna inköpslistan
        </button>
      </div>
    </section>
  )
}

function StegSakerhetskopia({ db }: { db: StadigDatabas }) {
  const idag = useIdag()
  const senaste = useSenasteSakerhetskopia(db)
  return (
    <section className="sektion">
      <p className="brodtext">
        All data finns bara i telefonen. Spara kopian där du hittar den igen, till exempel i Google Drive.
        {senaste !== undefined && behoverSakerhetskopia(senaste, idag) && ' Det är mer än en vecka sedan senaste kopian.'}
      </p>
      <SparaSakerhetskopia db={db} />
    </section>
  )
}
