/**
 * Söndagsgenomgången (#/sondag): veckan som gått → rapport till coachen → planera nästa vecka →
 * inköpslista → säkerhetskopia. Varje steg sparas, så att den kan pausas och återupptas från Idag.
 */
import { useCallback, useRef, useState } from 'react'
import { useFraga, useIdag } from '../../app/hooks'
import { gaTill } from '../../app/navigering'
import type { StadigDatabas } from '../../db/databas'
import { lasInkopsindata, sattPeriod } from '../../db/inkop'
import { hoppaOverMidja, lasMidjaHoppad, sparaMidja } from '../../db/intag'
import { tolkaCm } from '../../db/kroppsmatt'
import { Ikon } from '../../komponenter/Ikoner'
import { Avsnitt, Matarblock, Radlank } from '../../komponenter/Byggstenar'
import { SparaSakerhetskopia, useSenasteSakerhetskopia } from '../../komponenter/SparaSakerhetskopia'
import { formateraDatum, laggTillDagar, type Datum } from '../../lib/datum'
import { formateraDecimal } from '../../lib/tal'
import { byggInkopslista } from '../../plan/inkopslista'
import { kopieraVecka, kopieringstext } from '../../plan/maltider'
import { veckonaring } from '../../plan/naring'
import {
  ANTAL_STEG,
  STEG,
  arAktuellt,
  avsluta,
  behoverSakerhetskopia,
  foreslaMidja,
  gaTillSteg,
  planeradeHuvudmaltider,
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
import { useInsikter } from '../insikter/stod'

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
      <div className="stegtopp">
        <button
          type="button"
          className="tillbaka"
          onClick={() => {
            void sparaFlode(db, flode)
            gaTill('idag')
          }}
        >
          <Ikon namn="stang" /> Pausa
        </button>
        <span className="svag siffror">
          Steg {flode.steg} av {ANTAL_STEG}
        </span>
      </div>
      <ol className="stegrad" aria-label="Söndagsgenomgångens steg">
        {STEG.map((s, i) => (
          <li key={s.id} className={i + 1 < flode.steg ? 'gjort' : i + 1 === flode.steg ? 'aktivt' : ''} aria-current={i + 1 === flode.steg ? 'step' : undefined}>
            <span aria-hidden="true">{s.kort}</span>
            <span className="dold">{s.namn}</span>
          </li>
        ))}
      </ol>
      {steg.id !== 'veckan' && (
        <header className="sidhuvud">
          <h1>{steg.namn}</h1>
        </header>
      )}

      {steg.id === 'veckan' && <StegVeckan db={db} flode={flode} />}
      {steg.id === 'rapport' && <StegRapport db={db} flode={flode} />}
      {steg.id === 'planera' && <StegPlanera db={db} flode={flode} />}
      {steg.id === 'inkop' && <StegInkop db={db} flode={flode} />}
      {steg.id === 'sakerhetskopia' && <StegSakerhetskopia db={db} />}

      <div className="stegknappar">
        {flode.steg > 1 && (
          <button type="button" className="knapp knapp-tonal" onClick={() => ga(flode.steg - 1)}>
            Tillbaka
          </button>
        )}
        {flode.steg < ANTAL_STEG ? (
          <button type="button" className="knapp knapp-primar" onClick={() => ga(flode.steg + 1)}>
            Nästa: {STEG[flode.steg]?.namn}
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
  const idag = useIdag()
  const rapport = useVeckorapport(db, flode.vecka)
  const lage = useInsikter(db, idag)
  if (!rapport) return null
  return (
    <>
      <header className="sidhuvud">
        <div>
          <h1>Vecka {rapport.vecka.vecka}</h1>
          <p className="underrubrik siffror">
            {formateraDatum(rapport.mandag, 'lang')} – {formateraDatum(rapport.sondag, 'lang')}
          </p>
        </div>
      </header>
      <Veckosammanfattning rapport={rapport} lage={lage} />
      {lage && <Sondagsinsikter db={db} vecka={flode.vecka} lage={lage} />}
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
      <RapportPanel db={db} rapport={rapport} iFlode />
    </>
  )
}

function StegPlanera({ db, flode }: { db: StadigDatabas; flode: Sondagsflode }) {
  const lage = usePlanlage(db)
  const profil = useProfil(db)
  const { kor, kvitto } = useAngra(db)
  const kopierar = useRef(false)
  if (!lage) return null
  const mandag = planeringsvecka(flode)
  const sondag = laggTillDagar(mandag, 6)
  const maltider = lage.maltider.filter((m) => m.datum >= mandag && m.datum <= sondag).length
  const tillagningar = lage.tillagningar.filter((t) => t.datum >= mandag && t.datum <= sondag && t.status !== 'struken').length

  async function kopiera() {
    // Ett andra tryck medan kopieringen pågår ignoreras, så att kvittot med Ångra står kvar (V1).
    if (kopierar.current) return
    kopierar.current = true
    let kvitto = ''
    await kor(
      () => kvitto,
      (k) => {
        const r = kopieringstext(kopieraVecka(k, flode.vecka, mandag, profil ?? undefined, nyttId), {
          klar: 'Veckan kopierad',
          redanPlanerad: 'Nästa vecka är redan planerad – inget kopierades.',
          ingenPlan: 'Veckan som gått har ingen plan att kopiera.',
        })
        kvitto = r.text
        if (!r.kopierat) return r.text
      },
    ).finally(() => {
      kopierar.current = false
    })
  }

  const huvud = planeradeHuvudmaltider(lage.maltider, mandag)

  return (
    <>
      <div className="kort kort-text">
        <p className="svag siffror">
          Nästa vecka · {formateraDatum(mandag, 'kort')} – {formateraDatum(sondag, 'kort')}
        </p>
        <Matarblock
          vanster={
            <>
              <b>{huvud.planerade}</b> av {huvud.av} måltider planerade
            </>
          }
          fyll={huvud.planerade}
          max={huvud.av}
          etikett={`${huvud.planerade} av ${huvud.av} måltider planerade`}
        />
        <p className="fotnot siffror">
          {maltider === 0 && tillagningar === 0 ? (
            'Ingenting planerat än.'
          ) : (
            <>
              {tillagningar} {tillagningar === 1 ? 'tillagning' : 'tillagningar'}, {maltider} {maltider === 1 ? 'måltid' : 'måltider'} · <Naringstext summa={veckonaring(lage, mandag)} kort />
            </>
          )}
        </p>
      </div>
      <Avsnitt id="planera-val" titel="Börja med">
        <ul className="lista kort radlista">
          <li>
            <Radlank ikon="kopia" handling titel="Kopiera veckan som gått" sub="Bara tomma platser fylls. Kan ångras." onClick={() => void kopiera()} />
          </li>
          <li>
            <Radlank ikon="importera" handling titel="Importera från coachen" sub="Klistra in coachens svar: recept och veckomeny" onClick={() => gaTill('importera')} />
          </li>
          <li>
            <Radlank ikon="vecka" handling titel="Planera själv" sub="Öppnar Vecka på nästa vecka" onClick={() => visaVecka(mandag)} />
          </li>
        </ul>
        <p className="fotnot">Raden överst i Vecka och Importera leder tillbaka hit.</p>
      </Avsnitt>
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
