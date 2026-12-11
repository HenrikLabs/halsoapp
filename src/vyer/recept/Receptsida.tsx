/** Ett recept: bild, näring, portionsskalning, ingredienser, steg och handlingar. */
import { useCallback, useRef, useState } from 'react'
import { useFraga, useIdag } from '../../app/hooks'
import { gaTill, hashForVy, tillbaka } from '../../app/navigering'
import type { StadigDatabas } from '../../db/databas'
import {
  arkiveraRecept,
  dupliceraRecept,
  sparaReceptbild,
  taBortReceptbild,
  uppdateraRecept,
  type Komprimeradbild,
} from '../../db/recept'
import type { Recept, Receptbild, Receptminiatyr, Skala } from '../../db/typer'
import { Blad } from '../../komponenter/Blad'
import { IkonHjarta, IkonMinus, IkonPlus, IkonReceptsymbol, IkonStjarna, IkonTillbaka } from '../../komponenter/Ikoner'
import { Kvitto } from '../../komponenter/Kvitto'
import { formateraBytes, formateraKcal, formateraProtein, formateraDecimal, SAKNAS } from '../../lib/tal'
import { komprimeraBild } from '../../recept/bildkomprimering'
import { receptsymbol, SYMBOLNAMN } from '../../recept/kategori'
import { rimlighetskontroll, rimlighetstext } from '../../recept/naring'
import { formateraMangd, skalaIngredienser } from '../../recept/skalning'
import { Tillagningsblad } from '../vecka/Tillagningsblad'
import { nyttId, useAngra, usePlanlage, useProfil } from '../vecka/stod'
import { EgenMaltidFormular } from '../vecka/EgenMaltidFormular'
import { sparaSomMinMaltid } from '../../plan/maltider'
import { Exempelmarkering, tidText } from './delar'

type Kvittotext = { text: string; angra?: () => Promise<void> }

export function Receptsida({ db, id }: { db: StadigDatabas; id: string }) {
  const recept = useFraga(useCallback(() => db.recept.get(id).then((r) => r ?? null), [db, id]))
  const bild = useFraga(useCallback(() => db.receptbild.get(id).then((b) => b ?? null), [db, id]))

  if (recept === undefined || bild === undefined) return null
  if (recept === null) {
    return (
      <main className="sida">
        <button type="button" className="tillbaka" onClick={() => gaTill('recept')}>
          <IkonTillbaka /> Recept
        </button>
        <div className="tomt">
          <h2>Receptet finns inte</h2>
          <p>Det kan ha tagits bort.</p>
        </div>
      </main>
    )
  }
  return <Innehall key={recept.id} db={db} recept={recept} bild={bild} />
}

function Innehall({ db, recept: r, bild }: { db: StadigDatabas; recept: Recept; bild: Receptbild | null }) {
  const [portioner, setPortioner] = useState(r.portioner)
  const [kvitto, setKvitto] = useState<Kvittotext | null>(null)
  const [nyBild, setNyBild] = useState<{ bild: Komprimeradbild } | { fel: string } | { arbetar: true } | null>(null)
  const filval = useRef<HTMLInputElement>(null)
  const stangKvitto = useCallback(() => setKvitto(null), [])
  const [planera, setPlanera] = useState(false)
  const [somEgen, setSomEgen] = useState(false)
  const idag = useIdag()
  const lage = usePlanlage(db)
  const profil = useProfil(db)
  const { kor, kvitto: planKvitto } = useAngra(db)

  const skalade = skalaIngredienser(r.ingredienser, r.portioner, portioner)
  const rimlighet = rimlighetskontroll(r.naringPerPortion)
  const symbol = receptsymbol(r)

  async function sattBetyg(b: Skala) {
    await uppdateraRecept(db, r.id, { betyg: r.betyg === b ? null : b })
  }

  async function arkivera(arkiverad: boolean) {
    await arkiveraRecept(db, r.id, arkiverad)
    setKvitto(arkiverad ? { text: 'Receptet är arkiverat.', angra: () => arkiveraRecept(db, r.id, false) } : { text: 'Receptet är tillbaka i listan.' })
  }

  async function duplicera() {
    const kopia = await dupliceraRecept(db, r.id)
    if (kopia) gaTill('recept', kopia.id, 'redigera')
  }

  async function bildVald(fil: File | undefined) {
    if (filval.current) filval.current.value = ''
    if (!fil) return
    setNyBild({ arbetar: true })
    try {
      setNyBild({ bild: await komprimeraBild(fil, fil.name) })
    } catch (e) {
      setNyBild({ fel: (e as Error).message })
    }
  }

  async function sparaBild(b: Komprimeradbild) {
    await sparaReceptbild(db, r.id, b)
    setNyBild(null)
    setKvitto({ text: `Bilden är sparad (${formateraBytes(b.bytes)}).` })
  }

  async function taBortBild() {
    const [stor, liten] = await Promise.all([db.receptbild.get(r.id), db.receptminiatyr.get(r.id)])
    await taBortReceptbild(db, r.id)
    setKvitto({
      text: 'Bilden är borttagen.',
      angra: async () => {
        if (stor) await db.receptbild.put(stor as Receptbild)
        if (liten) await db.receptminiatyr.put(liten as Receptminiatyr)
      },
    })
  }

  const n = r.naringPerPortion
  const tid = tidText(r.totalTidMin)
  const aktiv = tidText(r.aktivTidMin)
  const bra = (
    [
      ['Förvaring', r.forvaring],
      ['Infrysning', r.infrysning],
      ['Uppvärmning', r.uppvarmning],
      ['Alternativ', r.alternativ],
      ['Egna anteckningar', r.anteckningar],
    ] as const
  ).filter(([, t]) => t)

  return (
    <main className="sida">
      <button type="button" className="tillbaka" onClick={() => tillbaka('recept')}>
        <IkonTillbaka /> Recept
      </button>

      {bild && <img className="receptbild" src={bild.bild} alt="" />}

      <header className="recepthuvud">
        {!bild && (
          <div className="symbolruta" role="img" aria-label={SYMBOLNAMN[symbol]}>
            <IkonReceptsymbol symbol={symbol} />
          </div>
        )}
        <div>
          <h1>
            {r.namn}
            <Exempelmarkering recept={r} />
            {r.arkiverad && <span className="markering">Arkiverat</span>}
          </h1>
          {r.taggar.length > 0 && <p className="underrubrik">{r.taggar.join(' · ')}</p>}
        </div>
      </header>

      <div className="handlingsrad">
        <button
          type="button"
          className="favoritknapp"
          aria-pressed={r.favorit}
          aria-label={r.favorit ? 'Ta bort från favoriter' : 'Lägg till i favoriter'}
          onClick={() => void uppdateraRecept(db, r.id, { favorit: !r.favorit })}
        >
          <IkonHjarta fylld={r.favorit} />
        </button>
        <span className="avdelare" />
        {([1, 2, 3, 4, 5] as const).map((b) => (
          <button
            key={b}
            type="button"
            className="betygknapp"
            aria-pressed={r.betyg !== null && b <= r.betyg}
            aria-label={`Betyg ${b} av 5`}
            onClick={() => void sattBetyg(b)}
          >
            <IkonStjarna fylld={r.betyg !== null && b <= r.betyg} />
          </button>
        ))}
      </div>

      <div className="fakta">
        {tid && <span>{tid} totalt</span>}
        {aktiv && <span>{aktiv} aktiv tid</span>}
        {r.tillagningssatt && <span>{r.tillagningssatt}</span>}
      </div>
      {r.beskrivning && <p className="brodtext receptbeskrivning">{r.beskrivning}</p>}

      <section className="sektion" aria-labelledby="rubrik-naring">
        <h2 id="rubrik-naring" className="sektionsrubrik">
          Näring per portion · uppskattad
        </h2>
        <div className="naringstal">
          {(
            [
              ['kcal', n.kcal === null ? null : formateraKcal(n.kcal), ''],
              ['protein', n.protein === null ? null : formateraProtein(n.protein), ' g'],
              ['kolhydrater', n.kolhydrater === null ? null : formateraDecimal(n.kolhydrater, 0), ' g'],
              ['fett', n.fett === null ? null : formateraDecimal(n.fett, 0), ' g'],
            ] as const
          ).map(([etikett, varde, enhet]) => (
            <div key={etikett}>
              <strong>
                {varde === null ? (
                  SAKNAS
                ) : (
                  <>
                    <small>≈ </small>
                    {varde}
                    {enhet && <small>{enhet}</small>}
                  </>
                )}
              </strong>
              <span>{etikett}</span>
            </div>
          ))}
        </div>
        <p className="naringsrad">Fiber {n.fiber === null ? SAKNAS : `≈ ${formateraDecimal(n.fiber, 0)} g`}</p>
        {rimlighet.status === 'avviker' && (
          <p className="ruta" style={{ marginTop: 12 }}>
            Näringen ser inte ut att gå ihop. {rimlighetstext(rimlighet)} Kontrollera gärna med din AI-coach.
          </p>
        )}
      </section>

      <section className="sektion" aria-labelledby="rubrik-ingredienser">
        <div className="portionsvaljare">
          <h2 id="rubrik-ingredienser" className="sektionsrubrik" style={{ margin: 0 }}>
            Ingredienser
          </h2>
          <div className="stegare">
            <button type="button" className="knapp knapp-text" aria-label="Färre portioner" disabled={portioner <= 1} onClick={() => setPortioner((p) => Math.max(1, p - 1))}>
              <IkonMinus />
            </button>
            <output aria-live="polite">{formateraDecimal(portioner, portioner % 1 === 0 ? 0 : 1)}</output>
            <button type="button" className="knapp knapp-text" aria-label="Fler portioner" disabled={portioner >= 50} onClick={() => setPortioner((p) => Math.min(50, p + 1))}>
              <IkonPlus />
            </button>
          </div>
        </div>
        <p className="falt-hjalp" style={{ marginTop: -4, marginBottom: 8, textAlign: 'right' }}>
          {portioner === r.portioner ? 'portioner' : `portioner, omräknat från ${formateraDecimal(r.portioner, r.portioner % 1 === 0 ? 0 : 1)}`}
        </p>
        <ul className="ingredienslista">
          {skalade.map((i, index) => (
            <li key={index}>
              <span className="mangd">{formateraMangd(i.mangd, i.enhet)}</span>
              <span>
                {i.namn}
                {i.anteckning && <span className="svag">, {i.anteckning}</span>}
              </span>
            </li>
          ))}
        </ul>
      </section>

      {r.instruktioner.length > 0 && (
        <section className="sektion" aria-labelledby="rubrik-steg">
          <h2 id="rubrik-steg" className="sektionsrubrik">
            Gör så här
          </h2>
          <ol className="steglista">
            {r.instruktioner.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ol>
        </section>
      )}

      {(bra.length > 0 || r.kalla) && (
        <section className="sektion" aria-labelledby="rubrik-bra">
          <h2 id="rubrik-bra" className="sektionsrubrik">
            Bra att veta
          </h2>
          {bra.map(([etikett, text]) => (
            <div key={etikett} className="textblock">
              <span className="falt-etikett">{etikett}</span>
              <p>{text}</p>
            </div>
          ))}
          {r.kalla && <p className="falt-hjalp">Källa: {r.kalla}</p>}
        </section>
      )}

      <section className="sektion" aria-label="Ändra receptet">
        <div className="knapprad" style={{ marginTop: 0 }}>
          {!r.arkiverad && (
            <button type="button" className="knapp knapp-tonal" onClick={() => setPlanera(true)} disabled={!lage}>
              <IkonPlus /> Planera
            </button>
          )}
          <a className="knapp" href={hashForVy('recept', r.id, 'redigera')}>
            Redigera
          </a>
          <button type="button" className="knapp" onClick={() => filval.current?.click()}>
            {bild ? 'Byt bild' : 'Lägg till bild'}
          </button>
          <input ref={filval} className="dold" type="file" accept="image/*" onChange={(e) => void bildVald(e.target.files?.[0])} />
          {bild && (
            <button type="button" className="knapp knapp-text" onClick={() => void taBortBild()}>
              Ta bort bilden
            </button>
          )}
          <button type="button" className="knapp knapp-text" onClick={() => void duplicera()}>
            Duplicera
          </button>
          <button type="button" className="knapp knapp-text" onClick={() => setSomEgen(true)}>
            Spara som min måltid
          </button>
          <button type="button" className="knapp knapp-text" onClick={() => void arkivera(!r.arkiverad)}>
            {r.arkiverad ? 'Ta tillbaka från arkivet' : 'Arkivera'}
          </button>
        </div>
      </section>

      {r.instruktioner.length > 0 && (
        <div className="fast-fot">
          <a className="knapp knapp-primar knapp-bred knapp-stor" href={hashForVy('recept', r.id, 'laga', String(portioner))}>
            Börja laga
          </a>
        </div>
      )}

      {planera && lage && (
        <Tillagningsblad
          db={db}
          lage={lage}
          profil={profil}
          idag={idag}
          startdatum={idag}
          receptId={r.id}
          kor={kor}
          onStang={() => setPlanera(false)}
        />
      )}
      {somEgen && (
        <Blad rubrik="Spara som min måltid" onStang={() => setSomEgen(false)}>
          <p className="blad-text svag">En portion av receptet blir en egen måltid som du väljer med ett tryck i veckan, utan att planera en tillagning.</p>
          <EgenMaltidFormular
            namn={r.namn}
            typ="middag"
            naring={r.naringPerPortion}
            onSpara={async (falt) => {
              const fel = await kor(`Sparad: ${falt.namn}`, (k) => (sparaSomMinMaltid(k, falt, nyttId) ? null : 'Skriv ett namn.'))
              if (!fel) setSomEgen(false)
            }}
          />
        </Blad>
      )}
      {planKvitto}

      {nyBild && (
        <Blad rubrik={bild ? 'Byt bild' : 'Ny bild'} onStang={() => setNyBild(null)}>
          {'arbetar' in nyBild && <p className="brodtext" role="status">Komprimerar bilden …</p>}
          {'fel' in nyBild && (
            <p className="felmeddelande" role="alert">
              {nyBild.fel}
            </p>
          )}
          {'bild' in nyBild && (
            <>
              <img className="bildforhandsvisning" src={nyBild.bild.bild} alt="Förhandsvisning" />
              <p className="brodtext siffror">
                {nyBild.bild.bredd} × {nyBild.bild.hojd} px, {formateraBytes(nyBild.bild.bytes)}. Sparas bara i telefonen.
              </p>
              {bild && <p className="ruta" style={{ marginTop: 12 }}>Bilden ersätter receptets nuvarande bild.</p>}
              <div className="blad-fot">
                <button type="button" className="knapp knapp-primar knapp-bred" onClick={() => void sparaBild(nyBild.bild)}>
                  Spara bild
                </button>
              </div>
            </>
          )}
        </Blad>
      )}
      {kvitto && (
        <Kvitto
          text={kvitto.text}
          atgard={kvitto.angra ? 'Ångra' : undefined}
          onAtgard={
            kvitto.angra
              ? () => {
                  void kvitto.angra?.()
                  setKvitto(null)
                }
              : undefined
          }
          onKlar={stangKvitto}
        />
      )}
    </main>
  )
}
