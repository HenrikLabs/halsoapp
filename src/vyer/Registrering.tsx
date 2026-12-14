/**
 * Morgonregistreringen och redigering av en enskild dag.
 * Morgon: *I morse* (vikt, sömn) sparas på dagens datum, *I går* (steg m.m.) på gårdagens.
 */
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import {
  byggDagsandring,
  byggMorgonregistrering,
  morgonDatum,
  sparaAndringar,
  tillAndringar,
  type Lagringsandring,
} from '../db/dagslogg'
import { korPlanandring, tillampa, type Andring } from '../plan/andringar'
import { bekraftaDag } from '../plan/maltider'
import type { StadigDatabas } from '../db/databas'
import { MORGONFALT, lasMorgonfalt, merText, type Morgonfalt } from '../db/morgonfalt'
import { vanandringar } from '../db/traning'
import type { Dagslogg, Dagstagg, Pass, Taggtyp, Vana } from '../db/typer'
import { omarkeradePass } from '../traning/pass'
import { aktivaVanor, harAlkohol } from '../traning/vanor'
import { TAGGTYPER, TAGG_NAMN, sattTagg, taBortTaggPaDag, taggarPa } from '../plan/taggar'
import { Blad } from '../komponenter/Blad'
import { SKALA, Val } from '../komponenter/Val'
import { formateraDatum, tidpunkt, type Datum } from '../lib/datum'
import { formularFran, tolkaFormular, type Dagsformular, type Formularfel } from './registreringValidering'

export type Registreringslage = { sort: 'morgon'; idag: Datum } | { sort: 'dag'; datum: Datum }

/** Följsamheten som sparades och för vilken dag – Delvis och Nej öppnar dagens måltider efteråt. */
export interface Sparadfoljsamhet {
  datum: Datum
  varde: 'ja' | 'delvis' | 'nej' | null
}

export type Sparadfunktion = (andringar: Andring[], foljsamhet: Sparadfoljsamhet) => void

const FOLJSAMHET = [
  { varde: 'ja', text: 'Ja' },
  { varde: 'delvis', text: 'Delvis' },
  { varde: 'nej', text: 'Nej' },
] as const

interface Laddat {
  formular: Dagsformular
  /** Frivilliga fält som visas direkt (Inställningar → Morgonregistrering). */
  synliga: Morgonfalt[]
  idag?: Dagslogg
  igar?: Dagslogg
  dag?: Dagslogg
  /** Aktiva vanor för dagen frågan gäller (i går vid morgonregistrering) och svaren som redan finns. */
  vanor: Vana[]
  vansvar: Record<string, boolean | null>
  /** Planerade pass den dagen som ännu inte är markerade. */
  pass: Pass[]
  /** Alla markerade dagar och om alkohol registrerats dagen frågan gäller. */
  taggar: Dagstagg[]
  alkohol: boolean
}

const JANEJ = [
  { varde: 'ja', text: 'Ja' },
  { varde: 'nej', text: 'Nej' },
] as const

type Janej = (typeof JANEJ)[number]['varde']

/** Vanor, gårdagens pass, markeringar och alkohol för en dag. */
async function lasVanorOchPass(db: StadigDatabas, datum: Datum): Promise<Pick<Laddat, 'vanor' | 'vansvar' | 'pass' | 'taggar' | 'alkohol'>> {
  const [vanor, svar, pass, taggar, extra] = await Promise.all([
    db.vana.toArray(),
    db.vanregistrering.where('datum').equals(datum).toArray(),
    db.pass.where('datum').equals(datum).toArray(),
    db.dagstagg.toArray(),
    db.extra.where('datum').equals(datum).toArray(),
  ])
  const aktiva = aktivaVanor(vanor, datum)
  const vansvar = Object.fromEntries(aktiva.map((v) => [v.id, svar.find((s) => s.vanaId === v.id)?.uppfylld ?? null]))
  return { vanor: aktiva, vansvar, pass: omarkeradePass(pass, datum), taggar, alkohol: harAlkohol(extra, datum) }
}

/** Markeringar som ändrats i formuläret: true = sätt, false = ta bort. ”Annat” har en text. */
type Taggval = Partial<Record<Taggtyp, boolean>>

export function Registrering({
  db,
  lage,
  onStang,
  onSparad,
}: {
  db: StadigDatabas
  lage: Registreringslage
  onStang: () => void
  onSparad: Sparadfunktion
}) {
  const [laddat, setLaddat] = useState<Laddat | null>(null)

  useEffect(() => {
    let aktiv = true
    if (lage.sort === 'morgon') {
      const { imorse, igar } = morgonDatum(lage.idag)
      void Promise.all([db.dagslogg.bulkGet([imorse, igar]), lasMorgonfalt(db), lasVanorOchPass(db, igar)]).then(([[i, g], synliga, ovrigt]) => {
        if (!aktiv) return
        const formular = formularFran({
          ...g,
          vikt: i?.vikt ?? null,
          sovnTimmar: i?.sovnTimmar ?? null,
          sovnKvalitet: i?.sovnKvalitet ?? null,
        })
        setLaddat({ formular, synliga, idag: i, igar: g, ...ovrigt })
      })
    } else {
      void Promise.all([db.dagslogg.get(lage.datum), lasMorgonfalt(db), lasVanorOchPass(db, lage.datum)]).then(
        ([d, synliga, ovrigt]) => aktiv && setLaddat({ formular: formularFran(d), synliga, dag: d, ...ovrigt }),
      )
    }
    return () => {
      aktiv = false
    }
  }, [db, lage])

  const rubrik = lage.sort === 'morgon' ? 'Registrera' : formateraDatum(lage.datum, 'kortMedAr')
  return (
    <Blad rubrik={rubrik} onStang={onStang}>
      {laddat && <Formular db={db} lage={lage} laddat={laddat} onSparad={onSparad} />}
    </Blad>
  )
}

/** Sant om fältet har ett värde i formuläret. */
function harVarde(f: Dagsformular, falt: Morgonfalt): boolean {
  switch (falt) {
    case 'sovn':
      return f.sovnTimmar !== '' || f.sovnKvalitet !== null
    case 'kommentar':
      return f.kommentar !== ''
    case 'taggar':
      return false
    default:
      return f[falt] !== null
  }
}

/** Dolda fält som redan har ett värde visas direkt, så att inget sparat göms. */
function harDoltVarde(f: Dagsformular, dolda: readonly Morgonfalt[]): boolean {
  return dolda.some((falt) => harVarde(f, falt))
}

function Formular({
  db,
  lage,
  laddat,
  onSparad,
}: {
  db: StadigDatabas
  lage: Registreringslage
  laddat: Laddat
  onSparad: Sparadfunktion
}) {
  const [f, setF] = useState<Dagsformular>(laddat.formular)
  const [fel, setFel] = useState<Formularfel>({})
  const [sparfel, setSparfel] = useState<string | null>(null)
  const dolda = MORGONFALT.filter((falt) => !laddat.synliga.includes(falt))
  const [visaMer, setVisaMer] = useState(() => harDoltVarde(laddat.formular, dolda))
  const visas = (falt: Morgonfalt) => visaMer || laddat.synliga.includes(falt)
  const [sparar, setSparar] = useState(false)
  const [vansvar, setVansvar] = useState(laddat.vansvar)
  const [passvar, setPassvar] = useState<Record<string, Janej | null>>({})
  const [taggval, setTaggval] = useState<Taggval>({})
  const [annatText, setAnnatText] = useState('')
  const viktRef = useRef<HTMLInputElement>(null)
  const stegRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    viktRef.current?.focus()
  }, [])

  const satt = <K extends keyof Dagsformular>(nyckel: K, varde: Dagsformular[K]) => setF((x) => ({ ...x, [nyckel]: varde }))

  async function spara(e: FormEvent) {
    e.preventDefault()
    const tolkning = tolkaFormular(f)
    if (!tolkning.ok) {
      setFel(tolkning.fel)
      if (tolkning.fel.sovnTimmar) setVisaMer(true)
      return
    }
    setFel({})
    setSparar(true)
    try {
      const nu = tidpunkt()
      let andringar: Lagringsandring[]
      if (lage.sort === 'morgon') {
        andringar = byggMorgonregistrering(lage.idag, laddat.idag, laddat.igar, tolkning.falt, nu)
      } else {
        const a = byggDagsandring(lage.datum, laddat.dag, tolkning.falt, nu)
        andringar = a ? [a] : []
      }
      await sparaAndringar(db, andringar)
      // Ja på kostplanen bekräftar dagens planerade måltider (BESLUT.md). Ångra tar tillbaka båda.
      const foljsamhetsdag = lage.sort === 'morgon' ? morgonDatum(lage.idag).igar : lage.datum
      const varde = tolkning.falt.foljsamhet ?? null
      const maltider = varde === 'ja' ? await korPlanandring(db, nu, (k) => bekraftaDag(k, foljsamhetsdag)) : []
      // Vanor och gårdagens pass gäller samma dag som kostplanen. Ångra tar tillbaka allt.
      const vanor = await vanandringar(db, foljsamhetsdag, vansvar, nu)
      const pass: Andring[] = laddat.pass.flatMap((p) => {
        const svar = passvar[p.id]
        if (!svar) return []
        return [{ tabell: 'pass', nyckel: p.id, fore: p, efter: { ...p, status: svar === 'ja' ? 'genomford' : 'ej_genomford', andrad: nu } }]
      })
      // Markeringar (sjuk, resa …) gäller också samma dag.
      let taggar = laddat.taggar
      const taggandringar: Andring[] = []
      for (const [typ, satt] of Object.entries(taggval) as [Taggtyp, boolean][]) {
        const a = satt
          ? sattTagg(taggar, typ, foljsamhetsdag, foljsamhetsdag, typ === 'annat' ? annatText : null, nu, () => crypto.randomUUID())
          : taBortTaggPaDag(taggar, typ, foljsamhetsdag, nu, () => crypto.randomUUID())
        taggandringar.push(...a)
        const per = new Map(taggar.map((t) => [t.id, t]))
        for (const x of a) {
          if (x.efter === undefined) per.delete(x.nyckel as string)
          else per.set(x.nyckel as string, x.efter as Dagstagg)
        }
        taggar = [...per.values()]
      }
      await tillampa(db, [...vanor, ...pass, ...taggandringar])
      onSparad([...tillAndringar(andringar), ...maltider, ...vanor, ...pass, ...taggandringar], { datum: foljsamhetsdag, varde })
    } catch (err) {
      setSparfel(`Det gick inte att spara: ${(err as Error).message}`)
      setSparar(false)
    }
  }

  const morgon = lage.sort === 'morgon'
  const { imorse, igar } = morgon ? morgonDatum(lage.idag) : { imorse: lage.datum, igar: lage.datum }

  const viktfalt = (
    <Faltrad etikett="Vikt" enhet="kg" fel={fel.vikt} id="reg-vikt">
      <input
        id="reg-vikt"
        ref={viktRef}
        className="inmatning siffror"
        inputMode="decimal"
        enterKeyHint="next"
        autoComplete="off"
        value={f.vikt}
        aria-invalid={fel.vikt ? true : undefined}
        onChange={(e) => satt('vikt', e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault()
            stegRef.current?.focus()
          }
        }}
      />
    </Faltrad>
  )
  const stegfalt = (
    <>
      <Faltrad etikett="Steg" enhet="steg" fel={fel.steg} id="reg-steg">
        <input
          id="reg-steg"
          ref={stegRef}
          className="inmatning siffror"
          inputMode="numeric"
          enterKeyHint="done"
          autoComplete="off"
          value={f.steg}
          aria-invalid={fel.steg ? true : undefined}
          onChange={(e) => satt('steg', e.target.value)}
        />
      </Faltrad>
      {f.steg.trim() !== '' && (
        <label className="kryss">
          <input type="checkbox" checked={f.stegUppskattat} onChange={(e) => satt('stegUppskattat', e.target.checked)} />
          Uppskattat antal
        </label>
      )}
    </>
  )
  const sovnfalt = (
    <>
      <Faltrad etikett="Sömn" enhet="tim" fel={fel.sovnTimmar} id="reg-sovn">
        <input
          id="reg-sovn"
          className="inmatning siffror"
          inputMode="decimal"
          autoComplete="off"
          value={f.sovnTimmar}
          onChange={(e) => satt('sovnTimmar', e.target.value)}
        />
      </Faltrad>
      <Val etikett="Hur sov du?" beskrivning="1 = dåligt, 5 = bra" alternativ={SKALA} varde={f.sovnKvalitet} onAndra={(v) => satt('sovnKvalitet', v)} />
    </>
  )
  const taggdag = morgon ? morgonDatum(lage.idag).igar : lage.datum
  const befintliga = taggarPa(laddat.taggar, taggdag)
  const harTagg = (t: Taggtyp) => taggval[t] ?? befintliga.some((x) => x.typ === t)
  const taggfalt = (
    <fieldset className="val">
      <legend className="falt-etikett">{morgon ? 'Markera i går' : 'Markera dagen'}</legend>
      <div className="val-knappar">
        {TAGGTYPER.map((t) => (
          <button key={t} type="button" className="val-knapp" aria-pressed={harTagg(t)} onClick={() => setTaggval((x) => ({ ...x, [t]: !harTagg(t) }))}>
            {TAGG_NAMN[t]}
          </button>
        ))}
      </div>
      {taggval.annat === true && (
        <input className="inmatning" style={{ marginTop: 8 }} value={annatText} placeholder="Vad? (valfritt)" aria-label="Vad annat?" onChange={(e) => setAnnatText(e.target.value)} />
      )}
    </fieldset>
  )
  const igarFrivilligt = (
    <>
      {visas('foljsamhet') && (
        <Val etikett={morgon ? 'Följde du kostplanen i går?' : 'Följde du kostplanen?'} alternativ={FOLJSAMHET} varde={f.foljsamhet} onAndra={(v) => satt('foljsamhet', v)} />
      )}
      {laddat.pass.map((p) => (
        <Val
          key={p.id}
          etikett={morgon ? `Blev passet av i går? ${p.namn}` : `Blev passet av? ${p.namn}`}
          alternativ={JANEJ}
          varde={passvar[p.id] ?? null}
          onAndra={(v) => setPassvar((x) => ({ ...x, [p.id]: v }))}
        />
      ))}
      {laddat.vanor.map((v) => {
        const svar = vansvar[v.id] ?? null
        return (
          <Val
            key={v.id}
            etikett={v.fraga}
            alternativ={JANEJ}
            varde={svar === null ? null : svar ? 'ja' : 'nej'}
            onAndra={(nytt) => setVansvar((x) => ({ ...x, [v.id]: nytt === null ? null : nytt === 'ja' }))}
            beskrivning={v.koppling === 'alkoholfri' && laddat.alkohol ? `Alkohol är registrerad ${morgon ? 'i går' : 'den dagen'}.` : undefined}
          />
        )
      })}
      {visas('energi') && (
        <Val etikett="Energi" beskrivning="1 = låg, 5 = hög" alternativ={SKALA} varde={f.energi} onAndra={(v) => satt('energi', v)} />
      )}
      {visas('hunger') && (
        <Val etikett="Hunger" beskrivning="1 = lite, 5 = mycket" alternativ={SKALA} varde={f.hunger} onAndra={(v) => satt('hunger', v)} />
      )}
      {visas('mattnad') && (
        <Val etikett="Mättnad efter måltiderna" beskrivning="1 = lite, 5 = mycket" alternativ={SKALA} varde={f.mattnad} onAndra={(v) => satt('mattnad', v)} />
      )}
      {visas('kommentar') && (
        <label className="falt">
          <span className="falt-etikett">Kommentar</span>
          <textarea className="inmatning" rows={2} value={f.kommentar} onChange={(e) => satt('kommentar', e.target.value)} />
        </label>
      )}
      {visas('taggar') && taggfalt}
    </>
  )

  return (
    <form onSubmit={(e) => void spara(e)} noValidate>
      {morgon ? (
        <>
          <p className="datumrubrik">
            I morse <span>· {formateraDatum(imorse, 'kort')}</span>
          </p>
          {viktfalt}
          {visas('sovn') && sovnfalt}
          <p className="datumrubrik">
            I går <span>· {formateraDatum(igar, 'kort')}</span>
          </p>
          {stegfalt}
          {igarFrivilligt}
        </>
      ) : (
        <>
          {viktfalt}
          {stegfalt}
          {visas('sovn') && sovnfalt}
          {igarFrivilligt}
        </>
      )}
      {!visaMer && dolda.length > 0 && (
        <button type="button" className="knapp knapp-text mer" onClick={() => setVisaMer(true)}>
          {merText(dolda)}
        </button>
      )}
      {sparfel && (
        <p className="felmeddelande" role="alert">
          {sparfel}
        </p>
      )}
      <div className="blad-fot">
        <button type="submit" className="knapp knapp-primar knapp-bred knapp-stor" disabled={sparar}>
          Spara
        </button>
      </div>
    </form>
  )
}

export function Faltrad({
  etikett,
  enhet,
  fel,
  id,
  children,
}: {
  etikett: string
  enhet?: string
  fel?: string
  id: string
  children: ReactNode
}) {
  return (
    <div className="faltrad">
      <label className="faltrad-etikett" htmlFor={id}>
        {etikett}
      </label>
      <div className="faltrad-inmatning">
        {children}
        {enhet && <span className="enhet">{enhet}</span>}
      </div>
      {fel && (
        <p className="felmeddelande faltrad-fel" role="alert">
          {fel}
        </p>
      )}
    </div>
  )
}
