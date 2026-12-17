/**
 * Ett recept (designrunda 4, del 2): fotot i 4:3 överst, eller ett lägre sidhuvud med kategorins illustration.
 * Under namnet bara källan, betyg, frysvänlig och tid. Nyckeltal, ingredienser och steg med rubriker som
 * stannar kvar, Bra att veta hopfällt, och Planera och Börja laga i en knapprad som alltid syns.
 * Övriga handlingar ligger i menyn ⋮.
 */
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
import { Ikon, IkonHjarta, IkonMinus, IkonPlus, IkonTillbaka } from '../../komponenter/Ikoner'
import { Receptbild as Bild } from '../../komponenter/Illustration'
import { Ikonruta, Nyckeltal, Radlank, Status, Statusrad } from '../../komponenter/Byggstenar'
import type { Ikonnamn } from '../../komponenter/ikondata'
import { Litentopp } from '../../komponenter/Litentopp'
import { Stjarnor } from '../../komponenter/Stjarnor'
import { Kvitto } from '../../komponenter/Kvitto'
import { formateraBytes, formateraKcal, formateraProtein, formateraDecimal, SAKNAS } from '../../lib/tal'
import { komprimeraBild } from '../../recept/bildkomprimering'
import { KATEGORINAMN, visadKategori } from '../../recept/kategori'
import { taggnamn } from '../../recept/taggar'
import { NARINGSSTATUSTEXT } from '../../recept/status'
import { rimlighetskontroll, rimlighetstext } from '../../recept/naring'
import { formateraMangd, skalaIngredienser } from '../../recept/skalning'
import { harMangdITexten } from '../../recept/steg'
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
  const [menyOppen, setMenyOppen] = useState(false)
  const [betyg, setBetyg] = useState(false)
  const lagade = useFraga(useCallback(() => db.tillagning.where('receptId').equals(r.id).filter((t) => t.status === 'lagad').count(), [db, r.id]))
  const huvud = useRef<HTMLElement>(null)
  const idag = useIdag()
  const lage = usePlanlage(db)
  const profil = useProfil(db)
  const { kor, kvitto: planKvitto } = useAngra(db)

  const skalade = skalaIngredienser(r.ingredienser, r.portioner, portioner)
  const rimlighet = rimlighetskontroll(r.naringPerPortion)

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
  const antalLagade = lagade ?? 0
  const taggar = r.taggar.map(taggnamn)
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

  const ingredienser = skalade.length
  type Menyval = 'betyg' | 'redigera' | 'bild' | 'taBortBild' | 'duplicera' | 'somEgen' | 'arkivera'
  const meny: { val: Menyval; ikon: Ikonnamn; titel: string }[] = [
    { val: 'betyg', ikon: 'stjarna', titel: r.betyg ? `Betyg ${r.betyg} av 5` : 'Sätt betyg' },
    { val: 'redigera', ikon: 'redigera', titel: 'Redigera' },
    { val: 'bild', ikon: 'bild', titel: bild ? 'Byt bild' : 'Lägg till bild' },
    ...(bild ? [{ val: 'taBortBild' as const, ikon: 'stang' as const, titel: 'Ta bort bilden' }] : []),
    { val: 'duplicera', ikon: 'duplicera', titel: 'Duplicera' },
    { val: 'somEgen', ikon: 'hjarta', titel: 'Spara som min måltid' },
    { val: 'arkivera', ikon: 'arkiv', titel: r.arkiverad ? 'Ta tillbaka från arkivet' : 'Arkivera' },
  ]

  function valj(val: Menyval) {
    setMenyOppen(false)
    if (val === 'betyg') setBetyg(true)
    else if (val === 'redigera') gaTill('recept', r.id, 'redigera')
    else if (val === 'bild') filval.current?.click()
    else if (val === 'taBortBild') void taBortBild()
    else if (val === 'duplicera') void duplicera()
    else if (val === 'somEgen') setSomEgen(true)
    else void arkivera(!r.arkiverad)
  }

  return (
    <main className="sida receptsida">
      <div className={`recepthero${bild ? ' recepthero-foto' : ''}`}>
        <Bild recept={r} bild={bild?.bild} form={bild ? '4:3' : 'sidhuvud'} />
        <div className="recepthero-knappar">
          <button type="button" className="pabild" aria-label="Tillbaka" onClick={() => tillbaka('recept')}>
            <IkonTillbaka />
          </button>
          <button
            type="button"
            className="pabild pabild-favorit"
            aria-pressed={r.favorit}
            aria-label={r.favorit ? 'Ta bort från favoriter' : 'Lägg till i favoriter'}
            onClick={() => void uppdateraRecept(db, r.id, { favorit: !r.favorit })}
          >
            <IkonHjarta fylld={r.favorit} />
          </button>
          <button type="button" className="pabild" aria-label="Fler val" onClick={() => setMenyOppen(true)}>
            <Ikon namn="mer" />
          </button>
        </div>
      </div>
      <Litentopp mal={huvud} titel={r.namn} />

      <div className="receptinnehall">
        <header className="recepthuvud" ref={huvud}>
          <h1>
            {r.namn}
            <Exempelmarkering recept={r} />
            {r.arkiverad && <span className="markering">Arkiverat</span>}
          </h1>
        </header>
        {(r.upphovsperson || r.kalla || r.receptUrl) && (
          <p className="receptkalla">
            {[r.upphovsperson ? `Efter ${r.upphovsperson}` : null, r.kalla].filter(Boolean).join(' · ')}
            {r.receptUrl && (
              <a className="lank receptkalla-lank" href={r.receptUrl} target="_blank" rel="noopener noreferrer">
                Originalet ↗
              </a>
            )}
          </p>
        )}

        <Statusrad>
          <button type="button" className="status status-knapp" onClick={() => setBetyg(true)} aria-label={r.betyg ? `Betyg ${r.betyg} av 5. Ändra.` : 'Sätt betyg'}>
            <Ikon namn="stjarna" fylld={r.betyg !== null} />
            {r.betyg ? `${r.betyg} av 5` : 'Inget betyg'}
          </button>
          {r.taggar.includes('frysvänligt') && <Status ikon="frys">Frysvänlig</Status>}
          {tid && <Status ikon="tid">{tid}</Status>}
        </Statusrad>
      {r.beskrivning && <p className="brodtext receptbeskrivning">{r.beskrivning}</p>}

      <Nyckeltal
        centrerad
        className="receptnyckeltal"
        celler={[
          { varde: n.kcal === null ? null : `≈ ${formateraKcal(n.kcal)}`, etikett: 'kcal' },
          { varde: n.protein === null ? null : `≈ ${formateraProtein(n.protein)} g`, etikett: 'protein' },
          { varde: tid ?? null, etikett: aktiv ? `${aktiv} aktiv` : 'tid' },
          { varde: formateraDecimal(r.portioner, r.portioner % 1 === 0 ? 0 : 1), etikett: 'portioner' },
        ]}
      />
      <p className="fotnot">Per portion · {NARINGSSTATUSTEXT[r.naringsstatus] ?? NARINGSSTATUSTEXT.uppskattat}</p>
      {rimlighet.status === 'avviker' && (
        <p className="ruta" style={{ marginTop: 12 }}>
          Näringen ser inte ut att gå ihop. {rimlighetstext(rimlighet)} Kontrollera gärna med din AI-coach.
        </p>
      )}

      <section aria-labelledby="rubrik-ingredienser">
        <div className="klisterrubrik">
          <h2 id="rubrik-ingredienser" className="sektionsrubrik">
            Ingredienser<span className="antal">{ingredienser}</span>
          </h2>
          <div className="stegare">
            <button type="button" className="knapp knapp-text" aria-label="Färre portioner" disabled={portioner <= 1} onClick={() => setPortioner((p) => Math.max(1, p - 1))}>
              <IkonMinus />
            </button>
            <output aria-live="polite" className="siffror">
              {formateraDecimal(portioner, portioner % 1 === 0 ? 0 : 1)} port.
            </output>
            <button type="button" className="knapp knapp-text" aria-label="Fler portioner" disabled={portioner >= 50} onClick={() => setPortioner((p) => Math.min(50, p + 1))}>
              <IkonPlus />
            </button>
          </div>
        </div>
        {portioner !== r.portioner && <p className="fotnot fotnot-over">Omräknat från {formateraDecimal(r.portioner, r.portioner % 1 === 0 ? 0 : 1)} portioner</p>}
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
        <section aria-labelledby="rubrik-steg">
          <div className="klisterrubrik">
            <h2 id="rubrik-steg" className="sektionsrubrik">
              Gör så här<span className="antal">{r.instruktioner.length} steg</span>
            </h2>
          </div>
          {portioner !== r.portioner && r.instruktioner.some(harMangdITexten) && (
            <p className="fotnot fotnot-over">Mängderna i stegen gäller grundreceptet, {formateraDecimal(r.portioner, r.portioner % 1 === 0 ? 0 : 1)} portioner.</p>
          )}
          <ol className="steglista">
            {r.instruktioner.map((st, i) => (
              <li key={i}>{st}</li>
            ))}
          </ol>
        </section>
      )}

      <details className="kort bra-att-veta">
        <summary>
          <Ikonruta namn="info" />
          <span className="radlank-text">
            Bra att veta
            <small>Kategori, taggar, näring{bra.length > 0 ? ', förvaring och anteckningar' : ''}</small>
          </span>
          <Ikon namn="nerat" />
        </summary>
        <div className="bra-att-veta-innehall">
          <div className="grupp">
            <div className="rad">
              <span className="etikett">Kategori</span>
              <span>{KATEGORINAMN[visadKategori(r)]}</span>
            </div>
            <div className="rad">
              <span className="etikett">Taggar</span>
              <span>{taggar.length > 0 ? taggar.join(', ') : 'Inga'}</span>
            </div>
            <div className="rad">
              <span className="etikett">Provlagat</span>
              <span className="siffror">{antalLagade === 0 ? 'Inte än' : antalLagade === 1 ? '1 gång' : `${antalLagade} gånger`}</span>
            </div>
          </div>
          {r.anpassning && (
            <div className="textblock">
              <span className="falt-etikett">Anpassat efter originalet</span>
              <p>{r.anpassning}</p>
            </div>
          )}
          <div className="grupp">
            {(
              [
                ['Kolhydrater', n.kolhydrater],
                ['Fett', n.fett],
                ['Fiber', n.fiber],
              ] as const
            ).map(([etikett, v]) => (
              <div key={etikett} className="rad siffror">
                <span className="etikett">{etikett} per portion</span>
                <span>{v === null ? SAKNAS : `≈ ${formateraDecimal(v, 0)} g`}</span>
              </div>
            ))}
          </div>
          {bra.map(([etikett, text]) => (
            <div key={etikett} className="textblock">
              <span className="falt-etikett">{etikett}</span>
              <p>{text}</p>
            </div>
          ))}
          {(
            [
              ['Källa', [r.kalla, r.upphovsperson ? `efter ${r.upphovsperson}` : null].filter(Boolean).join(', ')],
              ['Näringskälla', r.naringskalla],
              ['Bildkälla', r.bildkalla],
              ['Bildfil', r.bildfil],
            ] as const
          )
            .filter(([, t]) => t)
            .map(([etikett, t]) => (
              <p key={etikett} className="fotnot">
                {etikett}: {t}
              </p>
            ))}
        </div>
      </details>

      <input ref={filval} className="dold" type="file" accept="image/*" onChange={(e) => void bildVald(e.target.files?.[0])} />

      </div>

      {(!r.arkiverad || r.instruktioner.length > 0) && (
        <div className="fast-fot fast-fot-tva receptknappar">
          {!r.arkiverad && (
            <button type="button" className="knapp knapp-tonal knapp-stor" onClick={() => setPlanera(true)} disabled={!lage}>
              <IkonPlus /> Planera
            </button>
          )}
          {r.instruktioner.length > 0 && (
            <a className="knapp knapp-primar knapp-stor" href={hashForVy('recept', r.id, 'laga', String(portioner))}>
              <Ikon namn="laga" /> Börja laga
            </a>
          )}
        </div>
      )}

      {menyOppen && (
        <Blad rubrik={r.namn} onStang={() => setMenyOppen(false)}>
          <ul className="lista radlista blad-val">
            {meny.map((m) => (
              <li key={m.val}>
                <Radlank ikon={m.ikon} titel={m.titel} pil="ingen" onClick={() => valj(m.val)} />
              </li>
            ))}
          </ul>
        </Blad>
      )}
      {betyg && (
        <Blad rubrik="Betyg" onStang={() => setBetyg(false)}>
          <p className="blad-text svag">Tryck på samma stjärna igen för att ta bort betyget.</p>
          <Stjarnor
            varde={r.betyg}
            onValj={(b) => {
              void sattBetyg(b)
              setBetyg(false)
            }}
          />
        </Blad>
      )}
      {planera && lage && (
        <Tillagningsblad
          db={db}
          lage={lage}
          profil={profil}
          idag={idag}
          startdatum={idag}
          receptId={r.id}
          portioner={portioner}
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
