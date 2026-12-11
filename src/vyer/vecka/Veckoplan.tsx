/** Vecka-fliken: måndag–söndag med måltider och tillagningar, näring per dag och vecka. */
import { useCallback, useRef, useState } from 'react'
import { useFraga, useIdag } from '../../app/hooks'
import { gaTill, hashForVy } from '../../app/navigering'
import type { StadigDatabas } from '../../db/databas'
import type { Maltid, Maltidstyp, Pass } from '../../db/typer'
import { PASSTYP_TEXT, passdetaljer, sorteraPass } from '../../traning/pass'
import type { Dagslogg, Dagstagg } from '../../db/typer'
import { Kvalitetspunkt } from '../../komponenter/Kvalitetspunkt'
import { formateraKcal } from '../../lib/tal'
import { dagkvalitet, dagkvalitetText } from '../../plan/datakvalitet'
import type { Taggregler } from '../../plan/taggar'
import { Taggblad, Taggtext, useTaggar, useTaggregler } from '../Taggblad'
import { ExtraKnappar, ExtraLista } from './Extra'
import { Passblad } from '../traning/Passblad'
import { passmarkor, usePassutlaggning } from '../traning/stod'
import { Blad } from '../../komponenter/Blad'
import { Ikon, IkonPil, IkonPlus, IkonVanster } from '../../komponenter/Ikoner'
import { Litentopp } from '../../komponenter/Litentopp'
import { Markor, type Markorstatus } from '../../komponenter/Markor'
import { formateraDatum, isoVecka, laggTillDagar, veckansMandag, type Datum } from '../../lib/datum'
import type { Planlage } from '../../plan/andringar'
import { MALTIDSNAMN, fyllStandardvecka, kopieraVecka, maltidPa, type Plats } from '../../plan/maltider'
import { dagsnaring, harPortionsstorlek, maltidsnaring, portionsstorlekText, veckonaring } from '../../plan/naring'
import { inventering } from '../../plan/portioner'
import { Maltidsblad } from './Maltidsblad'
import { Naringstext, maltidsnamn, nyttId, useAngra, usePlanlage, useProfil, useVeckomall } from './stod'
import { Tillagningsblad } from './Tillagningsblad'
import { SondagRad } from '../sondag/stod'

/** Vald vecka överlever att man öppnar en tillagning och går tillbaka. */
let sparadMandag: Datum | null = null

/** Öppna Vecka-fliken på en viss vecka (t.ex. nästa vecka från söndagsgenomgången). */
export function visaVecka(mandag: Datum): void {
  sparadMandag = mandag
  gaTill('vecka')
}

const VISADE_TYPER: Maltidstyp[] = ['frukost', 'lunch', 'middag']

export function Veckoplan({ db }: { db: StadigDatabas }) {
  const idag = useIdag()
  const lage = usePlanlage(db)
  const profil = useProfil(db)
  const mall = useVeckomall(db)
  const { kor, visa, kvitto } = useAngra(db)
  const [mandag, setMandagState] = useState(() => sparadMandag ?? veckansMandag(idag))
  const [pass, setPass] = useState<Pass | null>(null)
  usePassutlaggning(db, idag)
  const veckanspass = useFraga(
    useCallback(() => db.pass.where('datum').between(mandag, laggTillDagar(mandag, 6), true, true).toArray().then(sorteraPass), [db, mandag]),
  )
  const [plats, setPlats] = useState<Plats | null>(null)
  const [tillagning, setTillagning] = useState<{ plats?: Plats } | null>(null)
  const [meny, setMeny] = useState(false)
  const [markera, setMarkera] = useState<Datum | null>(null)
  const taggar = useTaggar(db)
  const regler = useTaggregler(db)
  const dagsloggar = useFraga(
    useCallback(() => db.dagslogg.where('datum').between(mandag, laggTillDagar(mandag, 6), true, true).toArray(), [db, mandag]),
  )
  const huvud = useRef<HTMLElement>(null)

  const setMandag = (m: Datum) => {
    sparadMandag = m
    setMandagState(m)
  }

  if (!lage) return null
  const sondag = laggTillDagar(mandag, 6)
  const vecka = isoVecka(mandag).vecka
  const dagar = Array.from({ length: 7 }, (_, i) => laggTillDagar(mandag, i))
  const iKylFrys = inventering(lage, idag).reduce(
    (s, g) => ({ kyl: s.kyl + g.kyl.filter((r) => !r.maltid).length, frys: s.frys + g.frys.filter((r) => !r.maltid).length }),
    { kyl: 0, frys: 0 },
  )
  const harPlan = lage.maltider.some((m) => m.datum >= mandag && m.datum <= sondag) || lage.tillagningar.some((t) => t.datum >= mandag && t.datum <= sondag)

  async function kopieraForra() {
    setMeny(false)
    const fran = laggTillDagar(mandag, -7)
    await kor('Förra veckan kopierad', (k) => {
      const r = kopieraVecka(k, fran, mandag, profil ?? undefined, nyttId)
      if (r.maltider === 0 && r.tillagningar === 0) return r.hoppadeOver > 0 ? 'Veckan är redan planerad – inget kopierades.' : 'Förra veckan har ingen plan att kopiera.'
    })
  }

  async function fyllStandard() {
    setMeny(false)
    if (!mall) return
    await kor('Standardmåltider ifyllda', (k) => {
      const antal = fyllStandardvecka(k, mandag, mall, profil ?? undefined, lage?.standardmaltider ?? [], nyttId)
      if (antal === 0) return mall.frukostId || mall.matsalDagar.length > 0 ? 'Inga tomma platser att fylla.' : 'Välj standardfrukost och matsalsdagar i Inställningar → Mat.'
    })
  }

  return (
    <main className="sida">
      <SondagRad db={db} />
      <header className="sidhuvud" ref={huvud}>
        <div>
          <h1>Vecka {vecka}</h1>
          <p className="underrubrik siffror">
            {formateraDatum(mandag, 'kort')} – {formateraDatum(sondag, 'kort')}
          </p>
        </div>
        <PlaneraKnapp onTryck={() => setMeny(true)} />
      </header>
      <Litentopp mal={huvud} titel={`Vecka ${vecka}`} under={`${formateraDatum(mandag, 'kort')} – ${formateraDatum(sondag, 'kort')}`}>
        <PlaneraKnapp onTryck={() => setMeny(true)} />
      </Litentopp>

      <div className="veckobyte">
        <button type="button" className="knapp knapp-text" onClick={() => setMandag(laggTillDagar(mandag, -7))}>
          <IkonVanster /> Förra
        </button>
        {mandag !== veckansMandag(idag) && (
          <button type="button" className="knapp knapp-text" onClick={() => setMandag(veckansMandag(idag))}>
            Denna vecka
          </button>
        )}
        <button type="button" className="knapp knapp-text" onClick={() => setMandag(laggTillDagar(mandag, 7))}>
          Nästa <IkonPil />
        </button>
      </div>

      <section className="sektion" aria-label="Veckans näring">
        <ul className="lista">
          {mandag <= veckansMandag(idag) && (
            <li>
              <a className="listrad" href={hashForVy('rapport', mandag)}>
                <span className="radikon">
                  <Ikon namn="rapport" />
                </span>
                <span className="radtext">
                  Veckorapport
                  <small>Till coachen</small>
                </span>
                <IkonPil />
              </a>
            </li>
          )}
          <li>
            <a className="listrad" href={hashForVy('vecka', 'kyl')}>
              <span className="radikon">
                <Ikon namn="frys" />
              </span>
              <span className="radtext">
                Kyl och frys
                <small className="siffror">
                  {iKylFrys.kyl} lediga i kylen, {iKylFrys.frys} i frysen
                </small>
              </span>
              <IkonPil />
            </a>
          </li>
        </ul>
        <p className="dagnaring">
          <Naringstext summa={veckonaring(lage, mandag)} />
        </p>
      </section>

      {!harPlan && (
        <div className="ruta ruta-info" style={{ marginBottom: 8 }}>
          <p>Ingen plan för veckan än.</p>
          <div className="knapprad" style={{ marginTop: 8 }}>
            <button type="button" className="knapp knapp-primar" onClick={() => setTillagning({})}>
              Laga ett recept
            </button>
            <button type="button" className="knapp" onClick={() => void kopieraForra()}>
              Kopiera förra veckan
            </button>
          </div>
        </div>
      )}

      {dagar.map((d) => (
        <Dag
          key={d}
          db={db}
          datum={d}
          idag={idag}
          lage={lage}
          pass={(veckanspass ?? []).filter((p) => p.datum === d)}
          dagsloggar={dagsloggar ?? []}
          taggar={taggar ?? []}
          regler={regler}
          visa={visa}
          onPlats={setPlats}
          onPass={setPass}
          onMarkera={setMarkera}
        />
      ))}
      {markera && <Taggblad db={db} datum={markera} visa={visa} onStang={() => setMarkera(null)} />}

      {pass && (
        <Passblad
          db={db}
          lage={{ sort: 'befintligt', pass }}
          onStang={() => setPass(null)}
          onSparad={(text, andringar) => {
            setPass(null)
            visa(text, andringar)
          }}
        />
      )}

      {plats && (
        <Maltidsblad
          db={db}
          lage={lage}
          profil={profil}
          idag={idag}
          plats={plats}
          kor={kor}
          onStang={() => setPlats(null)}
          onNyTillagning={(p) => {
            setPlats(null)
            setTillagning({ plats: p })
          }}
        />
      )}
      {tillagning && (
        <Tillagningsblad
          db={db}
          lage={lage}
          profil={profil}
          idag={idag}
          startdatum={tillagning.plats?.datum ?? (mandag > idag ? mandag : idag)}
          startplats={tillagning.plats}
          kor={kor}
          onStang={() => setTillagning(null)}
        />
      )}
      {meny && (
        <Blad rubrik="Planera" onStang={() => setMeny(false)}>
          <ul className="meny-lista">
            <li>
              <button
                type="button"
                onClick={() => {
                  setMeny(false)
                  setTillagning({})
                }}
              >
                <span>
                  Laga ett recept
                  <small>Portionerna fördelas på middagar och frysen</small>
                </span>
              </button>
            </li>
            <li>
              <button type="button" onClick={() => void kopieraForra()}>
                <span>
                  Kopiera förra veckan
                  <small>Bara tomma platser fylls</small>
                </span>
              </button>
            </li>
            <li>
              <button type="button" onClick={() => void fyllStandard()}>
                <span>
                  Fyll i standardmåltider
                  <small>Standardfrukost och matsalslunch enligt Inställningar → Mat</small>
                </span>
              </button>
            </li>
            <li>
              <a href={hashForVy('importera')}>
                <span>
                  Importera veckomeny
                  <small>Klistra in svaret från AI-coachen</small>
                </span>
              </a>
            </li>
            <li>
              <a href={hashForVy('vecka', 'kyl')}>
                <span>Kyl och frys</span>
              </a>
            </li>
          </ul>
        </Blad>
      )}
      {kvitto}
    </main>
  )
}

function Dag({
  db,
  datum,
  idag,
  lage,
  pass,
  dagsloggar,
  taggar,
  regler,
  visa,
  onPlats,
  onPass,
  onMarkera,
}: {
  db: StadigDatabas
  datum: Datum
  idag: Datum
  lage: Planlage
  pass: Pass[]
  dagsloggar: readonly Dagslogg[]
  taggar: readonly Dagstagg[]
  regler: Taggregler | undefined
  visa: ReturnType<typeof useAngra>['visa']
  onPlats: (p: Plats) => void
  onPass: (p: Pass) => void
  onMarkera: (datum: Datum) => void
}) {
  const tillagningar = lage.tillagningar.filter((t) => t.datum === datum && t.status !== 'struken')
  const typer = maltidPa(lage, { datum, typ: 'mellanmal' }) ? [...VISADE_TYPER, 'mellanmal' as const] : VISADE_TYPER
  const harMaltid = lage.maltider.some((m) => m.datum === datum) || lage.extra.some((e) => e.datum === datum)
  const kvalitet = regler ? dagkvalitet({ lage, dagsloggar, taggar, regler }, datum, idag) : null
  return (
    <section className={`dag${datum === idag ? ' dag-idag' : ''}`} aria-label={formateraDatum(datum, 'lang')}>
      <div className="dagrubrik-rad">
        <h2 className="dagrubrik">
          {formateraDatum(datum, 'lang')}
          {datum === idag && <span className="idagmarke">I dag</span>}
          {kvalitet?.status && <Kvalitetspunkt status={kvalitet.status} text={dagkvalitetText(kvalitet)} />}
        </h2>
        <button type="button" className="knapp knapp-text knapp-liten" onClick={() => onMarkera(datum)}>
          Markera
        </button>
      </div>
      {taggar.some((t) => t.fran <= datum && t.till >= datum) && (
        <p className="dagtaggar">
          <Taggtext taggar={taggar} regler={regler} datum={datum} />
        </p>
      )}
      <div className="grupp">
        {tillagningar.map((t) => (
          <a key={t.id} className="planrad planrad-laga" href={hashForVy('vecka', 'tillagning', t.id)}>
            <span className="planrad-typ">Laga</span>
            <span className="markor">
              <Ikon namn="laga" />
            </span>
            <span className="planrad-innehall">
              {t.receptNamn}
              <small className="siffror">
                {t.portioner} portioner{t.status === 'lagad' ? ' · lagad' : ''}
              </small>
            </span>
            <IkonPil />
          </a>
        ))}
        {typer.map((typ) => (
          <Maltidsrad key={typ} typ={typ} maltid={maltidPa(lage, { datum, typ })} lage={lage} onTryck={() => onPlats({ datum, typ })} />
        ))}
        <ExtraLista db={db} lage={lage} datum={datum} visa={visa} />
        {pass.map((p) => (
          <button key={p.id} type="button" className="planrad" onClick={() => onPass(p)}>
            <span className="planrad-typ">Pass</span>
            {passmarkor(p)}
            <span className={`planrad-innehall${p.status === 'planerad' ? ' planerat' : p.status === 'ej_genomford' ? ' ej-aten' : ''}`}>
              {p.namn}
              <small className="siffror">{p.status === 'ej_genomford' ? 'blev inte av' : passdetaljer(p).join(' · ') || PASSTYP_TEXT[p.typ]}</small>
            </span>
          </button>
        ))}
      </div>
      <div className="dagtillagg">
        {!typer.includes('mellanmal') && (
          <button type="button" className="knapp knapp-text knapp-liten" onClick={() => onPlats({ datum, typ: 'mellanmal' })}>
            + Mellanmål
          </button>
        )}
        <ExtraKnappar db={db} datum={datum} visa={visa} liten />
      </div>
      {harMaltid && (
        <p className="dagnaring">
          <Naringstext summa={dagsnaring(lage, datum)} kort />
        </p>
      )}
    </section>
  )
}

/** En portion eller standardmåltid utan näring markeras, så att det syns varför dagen är ofullständig. */
function naringSaknas(maltid: Maltid, lage: Planlage): boolean {
  const sort = maltid.innehall.sort
  return maltid.status !== 'ej_aten' && (sort === 'portion' || sort === 'standard') && maltidsnaring(maltid, lage).grupp === 'saknas'
}

export function Maltidsrad({ typ, maltid, lage, onTryck }: { typ: Maltidstyp; maltid: Maltid | undefined; lage: Planlage; onTryck: () => void }) {
  const klass = !maltid ? 'tom' : maltid.status === 'planerad' ? 'planerat' : maltid.status === 'ej_aten' ? 'ej-aten' : ''
  const n = maltid && maltid.status !== 'ej_aten' ? maltidsnaring(maltid, lage) : null
  const kcal = n?.kcal ?? null
  const ungefar = maltid?.status === 'planerad' || n?.grupp === 'uppskattat'
  return (
    <button type="button" className="planrad" onClick={onTryck}>
      <span className="planrad-typ">{MALTIDSNAMN[typ]}</span>
      <Markor status={markorstatus(maltid)} />
      <span className={`planrad-innehall ${klass}`}>
        {maltid ? maltidsnamn(maltid, lage) : 'Inte planerad'}
        {maltid && harPortionsstorlek(maltid.innehall) && maltid.portionsstorlek !== 1 && maltid.status !== 'ej_aten' && (
          <span className="svag siffror"> · {portionsstorlekText(maltid.portionsstorlek)} portion</span>
        )}
        {maltid && naringSaknas(maltid, lage) && <span className="svag"> · näring saknas</span>}
        {maltid?.status === 'ej_aten' && <span className="svag"> · åts inte</span>}
        {maltid?.planerat && <span className="svag"> · planerat {maltidsnamn({ innehall: maltid.planerat }, lage).toLocaleLowerCase('sv')}</span>}
      </span>
      {!maltid ? (
        <IkonPlus />
      ) : (
        kcal !== null && (
          <span className={`planrad-kcal siffror${ungefar ? ' svag' : ''}`}>
            {ungefar ? '≈ ' : ''}
            {formateraKcal(kcal)}
          </span>
        )
      )}
    </button>
  )
}

function markorstatus(maltid: Maltid | undefined): Markorstatus {
  if (!maltid || maltid.status === 'ej_aten') return 'tom'
  if (maltid.innehall.sort === 'okant') return 'okand'
  return maltid.status === 'genomford' ? 'aten' : 'planerad'
}

function PlaneraKnapp({ onTryck }: { onTryck: () => void }) {
  return (
    <button type="button" className="knapp knapp-tonal knapp-liten" onClick={onTryck}>
      <IkonPlus /> Planera
    </button>
  )
}
