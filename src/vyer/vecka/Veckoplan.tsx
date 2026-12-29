/**
 * Vecka-fliken (designrunda 2 avsnitt 3.4): veckoremsan som huvudbudskap med nyckeltal, piller för kyl och frys
 * och veckorapporten, dagar som varit ihopfällda och varje kommande dag med måltider, tillagningar och pass.
 * + Planera är vyns enda framträdande knapp. Varje dag har en diskret (+) som öppnar + Lägg till.
 */
import { useCallback, useRef, useState } from 'react'
import { useFraga, useIdag } from '../../app/hooks'
import { gaTill, hashForVy } from '../../app/navigering'
import type { StadigDatabas } from '../../db/databas'
import type { Maltid, Maltidstyp, Pass } from '../../db/typer'
import { misstanktGenomfort, PASSTYP_TEXT, passdetaljer, sorteraPass } from '../../traning/pass'
import type { Dagslogg, Dagstagg } from '../../db/typer'
import { Kvalitetspunkt } from '../../komponenter/Kvalitetspunkt'
import { formateraKcal, formateraProtein } from '../../lib/tal'
import { dagkvalitet, dagkvalitetText, type Dagkvalitet } from '../../plan/datakvalitet'
import type { Taggregler } from '../../plan/taggar'
import { Taggtext, useTaggar, useTaggregler } from '../Taggblad'
import { ExtraLista } from './Extra'
import { Passblad } from '../traning/Passblad'
import { passmarkor, usePassutlaggning } from '../traning/stod'
import { Blad } from '../../komponenter/Blad'
import { Ikonruta, Nyckeltal, Pill, Radlank, Status, Statusrad } from '../../komponenter/Byggstenar'
import { Ikon, IkonPil, IkonPlus, IkonVanster } from '../../komponenter/Ikoner'
import { Receptbild } from '../../komponenter/Illustration'
import { Litentopp } from '../../komponenter/Litentopp'
import { Markor, type Markorstatus } from '../../komponenter/Markor'
import { formateraDatum, isoVecka, laggTillDagar, veckansMandag, veckointervall, type Datum } from '../../lib/datum'
import type { Planlage } from '../../plan/andringar'
import { MALTIDSNAMN, fyllStandardvecka, kopieraVecka, kopieringstext, maltidPa, type Plats } from '../../plan/maltider'
import { atetSumma, dagsnaring, harPortionsstorlek, maltidsnaring, portionsstorlekText } from '../../plan/naring'
import { veckansInkopsperiod } from '../../plan/inkopslista'
import { inventering } from '../../plan/portioner'
import { remsdag, veckosnitt, type Remsdag } from '../../plan/veckoremsa'
import { LaggTill } from './LaggTill'
import { Maltidsblad } from './Maltidsblad'
import { maltidsnamn, nyttId, useAngra, usePlanlage, useProfil, useVeckomall } from './stod'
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
const KORT_DAG = ['Mån', 'Tis', 'Ons', 'Tor', 'Fre', 'Lör', 'Sön']

/** All näring från måltider är en uppskattning och visas med ≈ (S3). */
const kcalText = (d: Pick<Remsdag, 'kcal'>) => (d.kcal === null ? null : `≈ ${formateraKcal(d.kcal)}`)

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
  const [laggTill, setLaggTill] = useState<Datum | null>(null)
  const [utfallda, setUtfallda] = useState<ReadonlySet<Datum>>(new Set())
  const taggar = useTaggar(db)
  const regler = useTaggregler(db)
  const dagsloggar = useFraga(
    useCallback(() => db.dagslogg.where('datum').between(mandag, laggTillDagar(mandag, 6), true, true).toArray(), [db, mandag]),
  )
  const huvud = useRef<HTMLElement>(null)
  const kopierar = useRef(false)

  const setMandag = (m: Datum) => {
    sparadMandag = m
    setUtfallda(new Set())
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
  const remsa = dagar.map((d) => remsdag(lage, d, idag))
  const kvalitet = new Map<Datum, Dagkvalitet>(
    regler ? dagar.map((d) => [d, dagkvalitet({ lage, dagsloggar: dagsloggar ?? [], taggar: taggar ?? [], regler }, d, idag)]) : [],
  )
  const snitt = veckosnitt(
    dagar
      .filter((d) => d <= idag)
      .map((d) => {
        const s = dagsnaring(lage, d)
        const a = atetSumma(s)
        const maltider = s.kant.antal + s.uppskattat.antal
        return {
          kcal: a.kcal,
          protein: maltider > s.kant.proteinOkant + s.uppskattat.proteinOkant ? a.protein : null,
          komplett: kvalitet.get(d)?.intagKomplett === true && !kvalitet.get(d)?.bortraknad,
        }
      }),
  )
  const allaPass = veckanspass ?? []
  const varit = dagar.filter((d) => d < idag)
  const kommande = dagar.filter((d) => d >= idag)
  const rubrikUnder = veckointervall(mandag, idag)
  // V2: inköpslistan för vald vecka, från i dag om veckan har börjat. Visas inte för veckor som har gått.
  const inkop = veckansInkopsperiod(mandag, idag)

  function hoppaTill(d: Datum) {
    if (d < idag) setUtfallda((u) => new Set(u).add(d))
    requestAnimationFrame(() => {
      const el = document.getElementById(`dag-${d}`)
      if (!el) return
      el.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' })
      el.classList.remove('dag-blink')
      void el.offsetWidth
      el.classList.add('dag-blink')
    })
  }

  async function kopieraForra() {
    setMeny(false)
    // Ett andra tryck medan kopieringen pågår ignoreras, så att kvittot med Ångra står kvar (V1).
    if (kopierar.current) return
    kopierar.current = true
    const fran = laggTillDagar(mandag, -7)
    let kvitto = ''
    await kor(
      () => kvitto,
      (k) => {
        const r = kopieringstext(kopieraVecka(k, fran, mandag, profil ?? undefined, nyttId), {
          klar: 'Förra veckan kopierad',
          redanPlanerad: 'Veckan är redan planerad – inget kopierades.',
          ingenPlan: 'Förra veckan har ingen plan att kopiera.',
        })
        kvitto = r.text
        if (!r.kopierat) return r.text
      },
    ).finally(() => {
      kopierar.current = false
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

  const dagProps = {
    db,
    idag,
    lage,
    dagsloggar: dagsloggar ?? [],
    taggar: taggar ?? [],
    regler,
    visa,
    onPlats: setPlats,
    onPass: setPass,
    onLaggTill: setLaggTill,
  }

  return (
    <main className="sida">
      <SondagRad db={db} />
      <header className="sidhuvud" ref={huvud}>
        <div>
          <h1>Vecka {vecka}</h1>
          <p className="underrubrik siffror">{rubrikUnder}</p>
        </div>
        <PlaneraKnapp onTryck={() => setMeny(true)} />
      </header>
      <Litentopp mal={huvud} titel={`Vecka ${vecka}`} under={rubrikUnder}>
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

      <section className="kort remsakort" aria-label="Veckan i korthet">
        <div className="veckoremsa">
          {remsa.map((r, i) => (
            <button
              key={r.datum}
              type="button"
              className={`remsdag${r.datum === idag ? ' remsdag-idag' : ''}`}
              onClick={() => hoppaTill(r.datum)}
              aria-label={`${formateraDatum(r.datum, 'lang')}${r.kcal !== null ? `, ungefär ${formateraKcal(r.kcal)} kcal` : ''}. Gå till dagen.`}
            >
              <span className="remsdag-namn">{r.datum === idag ? "I dag" : KORT_DAG[i]}</span>
              <span className="remsdag-datum siffror">{Number(r.datum.slice(8))}</span>
              <span className="remsdag-markorer" aria-hidden="true">
                {r.markorer.map((m, n) => (
                  <Markor key={n} status={m} />
                ))}
              </span>
              <span className={`remsdag-kcal siffror${r.medPlanerat ? ' svag' : ''}`} aria-hidden="true">
                {/* ≈ står ovanför talet (se stil.css), så att talet får hela dagens bredd */}
                {r.kcal !== null && <span>≈</span>}
                {r.kcal !== null && <span>{formateraKcal(r.kcal)}</span>}
              </span>
            </button>
          ))}
        </div>
        <div className="forklaring remsforklaring" aria-hidden="true">
          <span>
            <Markor status="aten" />
            ätet
          </span>
          <span>
            <Markor status="planerad" />
            planerat
          </span>
          <span>
            <Markor status="okand" />
            okänt
          </span>
          <span>
            <Markor status="tom" />
            inget planerat
          </span>
        </div>
        {mandag <= idag && snitt.antal < 2 && (
          <Statusrad>
            <Status ikon="info" ton="svag">
              Snitt per dag visas när fler dagar är kompletta
            </Status>
          </Statusrad>
        )}
      </section>
      {mandag <= idag && snitt.antal >= 2 && (
        <Nyckeltal
          className="sektion-nara"
          celler={[
            { ikon: 'forbranning', varde: snitt.kcal === null ? null : `≈ ${formateraKcal(snitt.kcal)}`, etikett: 'kcal per dag' },
            { ikon: 'protein', varde: snitt.protein === null ? null : `≈ ${formateraProtein(snitt.protein)} g`, etikett: 'protein per dag' },
            { ikon: 'promenad', varde: `${allaPass.filter((p) => p.status === 'genomford').length} av ${allaPass.length}`, etikett: 'pass klara' },
          ]}
        />
      )}

      <div className="pillrad">
        <Pill ikon="frys" antal={iKylFrys.kyl + iKylFrys.frys} href={hashForVy('vecka', 'kyl')}>
          Kyl och frys
        </Pill>
        {inkop && (
          <Pill ikon="handla" href={hashForVy('handla', inkop.fran, inkop.till)}>
            Inköpslista
          </Pill>
        )}
        {mandag <= veckansMandag(idag) && (
          <Pill ikon="rapport" href={hashForVy('rapport', mandag)}>
            Veckorapport
          </Pill>
        )}
      </div>

      {!harPlan && (
        <div className="kort kort-text tomvecka">
          <p>Ingen plan för veckan än.</p>
          <div className="knapprad">
            <button type="button" className="knapp knapp-tonal" onClick={() => setTillagning({})}>
              Laga ett recept
            </button>
            <button type="button" className="knapp knapp-text" onClick={() => void kopieraForra()}>
              Kopiera förra veckan
            </button>
          </div>
        </div>
      )}

      {varit.length > 0 && (
        <section className="sektion" aria-labelledby="rubrik-varit">
          <h2 id="rubrik-varit" className="sektionsrubrik">
            Har varit
          </h2>
          <ul className="lista kort varitlista">
            {varit.map((d) => {
              const r = remsa[dagar.indexOf(d)]!
              const k = kvalitet.get(d)
              const oppen = utfallda.has(d)
              const harTagg = (taggar ?? []).some((t) => t.fran <= d && t.till >= d)
              return (
                <li key={d} id={`dag-${d}`}>
                  <button
                    type="button"
                    className="varitrad"
                    aria-expanded={oppen}
                    onClick={() => setUtfallda((u) => {
                      const n = new Set(u)
                      if (n.has(d)) n.delete(d)
                      else n.add(d)
                      return n
                    })}
                  >
                    <span className="varitrad-text">
                      <b>
                        {KORT_DAG[dagar.indexOf(d)]} {Number(d.slice(8))}
                      </b>
                      {harTagg ? (
                        <small>
                          <Taggtext taggar={taggar ?? []} regler={regler} datum={d} />
                        </small>
                      ) : (
                        k && k.status !== 'komplett' && k.status !== null && <small>{dagkvalitetText(k)}</small>
                      )}
                    </span>
                    <span className="remsdag-markorer remsdag-markorer-rad" aria-hidden="true">
                      {r.markorer.map((m, n) => (
                        <Markor key={n} status={m} />
                      ))}
                    </span>
                    <span className={`varitrad-kcal siffror${r.medPlanerat ? ' svag' : ''}`}>{kcalText(r) ?? '–'}</span>
                    <Ikon namn={oppen ? 'uppat_pil' : 'nerat'} />
                  </button>
                  {oppen && <Dag {...dagProps} datum={d} pass={allaPass.filter((p) => p.datum === d)} inbaddad />}
                </li>
              )
            })}
          </ul>
        </section>
      )}

      {kommande.map((d) => (
        <Dag key={d} {...dagProps} datum={d} pass={allaPass.filter((p) => p.datum === d)} kcal={d === idag ? kcalText(remsa[dagar.indexOf(d)]!) : null} />
      ))}

      {pass && (
        <Passblad
          db={db}
          lage={{ sort: 'befintligt', pass, idag }}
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
      {laggTill && <LaggTill db={db} datum={laggTill} idag={idag} lage={lage} profil={profil} kor={kor} visa={visa} onStang={() => setLaggTill(null)} />}
      {meny && (
        <Blad rubrik="Planera" onStang={() => setMeny(false)}>
          <ul className="lista radlista blad-val">
            <li>
              <Radlank
                ikon="laga"
                handling
                titel="Laga ett recept"
                sub="Portionerna fördelas på middagar och frysen"
                pil="ingen"
                onClick={() => {
                  setMeny(false)
                  setTillagning({})
                }}
              />
            </li>
            <li>
              <Radlank ikon="kopia" handling titel="Kopiera förra veckan" sub="Bara tomma platser fylls" pil="ingen" onClick={() => void kopieraForra()} />
            </li>
            <li>
              <Radlank
                ikon="mat"
                handling
                titel="Fyll i standardmåltider"
                sub="Standardfrukost och matsalslunch enligt Inställningar → Mat"
                pil="ingen"
                onClick={() => void fyllStandard()}
              />
            </li>
            <li>
              <Radlank ikon="importera" handling titel="Importera veckomeny" sub="Klistra in svaret från AI-coachen" pil="ingen" href={hashForVy('importera')} />
            </li>
            <li>
              <Radlank ikon="frys" handling titel="Kyl och frys" pil="ingen" href={hashForVy('vecka', 'kyl')} />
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
  onLaggTill,
  kcal = null,
  inbaddad = false,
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
  onLaggTill: (datum: Datum) => void
  kcal?: string | null
  /** Utfälld dag under Har varit: utan eget kort och rubrik. */
  inbaddad?: boolean
}) {
  const tillagningar = lage.tillagningar.filter((t) => t.datum === datum && t.status !== 'struken')
  const typer = maltidPa(lage, { datum, typ: 'mellanmal' }) ? [...VISADE_TYPER, 'mellanmal' as const] : VISADE_TYPER
  const kvalitet = regler ? dagkvalitet({ lage, dagsloggar, taggar, regler }, datum, idag) : null
  const innehall = (
    <>
      {tillagningar.map((t) => (
        <div key={t.id} className="laga-rad">
          <Radlank
            vanster={<LagaBild db={db} receptId={t.receptId} />}
            handling
            titel={<b>Laga: {t.receptNamn}</b>}
            sub={`${t.portioner} portioner${t.status === 'lagad' ? ' · lagad' : ''}`}
            href={hashForVy('vecka', 'tillagning', t.id)}
          />
        </div>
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
            <small className="siffror">
              {p.status === 'ej_genomford' ? 'blev inte av' : passdetaljer(p).join(' · ') || PASSTYP_TEXT[p.typ]}
              {misstanktGenomfort(p) && <span className="varningstext"> · granska</span>}
            </small>
          </span>
        </button>
      ))}
    </>
  )
  if (inbaddad)
    return (
      <div className="dag-inbaddad">
        <div className="grupp grupp-i-kort">{innehall}</div>
        <button type="button" className="lank dag-inbaddad-lagg" onClick={() => onLaggTill(datum)}>
          <IkonPlus /> Lägg till
        </button>
      </div>
    )
  return (
    <section id={`dag-${datum}`} className={`dag${datum === idag ? ' dag-idag' : ''}`} aria-label={formateraDatum(datum, 'lang')}>
      <div className="dagrubrik-rad">
        <h2 className="dagrubrik">
          {formateraDatum(datum, 'lang')}
          {datum === idag && <Status ton="accent">I dag</Status>}
          {kvalitet?.status && <Kvalitetspunkt status={kvalitet.status} text={dagkvalitetText(kvalitet)} />}
        </h2>
        {kcal && <span className="dagrubrik-kcal siffror svag">{kcal}</span>}
        <button type="button" className="ikonknapp dag-plus" onClick={() => onLaggTill(datum)} aria-label={`Lägg till, ${formateraDatum(datum, 'lang')}`}>
          <IkonPlus />
        </button>
      </div>
      {taggar.some((t) => t.fran <= datum && t.till >= datum) && (
        <p className="dagtaggar">
          <Taggtext taggar={taggar} regler={regler} datum={datum} />
        </p>
      )}
      <div className="grupp">{innehall}</div>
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
  const dampad = maltid?.status === 'planerad' || n?.grupp === 'uppskattat'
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
          <span className={`planrad-kcal siffror${dampad ? ' svag' : ''}`}>
            ≈ {formateraKcal(kcal)}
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
    <button type="button" className="knapp knapp-primar knapp-liten" onClick={onTryck}>
      <IkonPlus /> Planera
    </button>
  )
}

/** Laga-raden visar receptets eget foto i 4:3, annars kategorins illustration (designrunda 4). */
function LagaBild({ db, receptId }: { db: StadigDatabas; receptId: string }) {
  const data = useFraga(
    useCallback(
      () => Promise.all([db.recept.get(receptId), db.receptminiatyr.get(receptId)]).then(([recept, miniatyr]) => ({ recept: recept ?? null, bild: miniatyr?.bild ?? null })),
      [db, receptId],
    ),
  )
  if (!data) return <span className="laga-bild" aria-hidden="true" />
  if (!data.recept) return <Ikonruta namn="laga" handling />
  return <Receptbild recept={data.recept} bild={data.bild} className="laga-bild" />
}
