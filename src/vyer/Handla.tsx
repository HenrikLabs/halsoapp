/**
 * Handla-fliken: inköpslistan i butikens ordning. Fungerar offline – allt ligger i telefonen.
 * Ett tryck bockar av en vara (den glider ner till I korgen, med Ångra), ett tryck till tar tillbaka den.
 * Designrunda 2: tunn mätarrad i sidhuvudet och Lägg till vara alltid synlig nere till höger.
 */
import { useCallback, useEffect, useState } from 'react'
import { useFraga, useIdag } from '../app/hooks'
import { ersattMed, hashForVy, undervagFranHash, useHash } from '../app/navigering'
import type { StadigDatabas } from '../db/databas'
import { andraVarustatus, borjaOm, flyttaVara, laggTillEgenVara, laggTillInkopsstartdata, lasInkopsindata, sattPeriod, tolkaVisadPeriod } from '../db/inkop'
import { Blad } from '../komponenter/Blad'
import { Ikon, IkonPlus } from '../komponenter/Ikoner'
import { GlidandeTal } from '../komponenter/GlidandeTal'
import { vibrera } from '../lib/vibration'
import { Matare, Radlank } from '../komponenter/Byggstenar'
import { Tomt } from '../komponenter/Tomt'
import { arGiltigtDatum, formateraDatum } from '../lib/datum'
import { byggInkopslista, forvaldPeriod, handlaforlopp, inkopslistaSomText, nastaEfterPerioden, type Varurad } from '../plan/inkopslista'
import { delaText, kopieraText } from '../sakerhetskopia/dela'
import { useAngra } from './vecka/stod'
import { SondagRad } from './sondag/stod'

type Lage = 'handla' | 'hemma' | 'ordna'

export function Handla({ db }: { db: StadigDatabas }) {
  const idag = useIdag()
  // #/handla/<från>/<till> visar en period utan att ändra den aktiva listan (V2).
  const visadPeriod = tolkaVisadPeriod(undervagFranHash(useHash()))
  const visaFran = visadPeriod?.fran
  const visaTill = visadPeriod?.till
  const indata = useFraga(
    useCallback(() => lasInkopsindata(db, idag, visaFran && visaTill ? { fran: visaFran, till: visaTill } : null), [db, idag, visaFran, visaTill]),
  )
  const { visa, kvitto } = useAngra(db)
  const [lage, setLage] = useState<Lage>('handla')
  const [meny, setMeny] = useState(false)
  const [period, setPeriod] = useState(false)
  const [ny, setNy] = useState(false)
  const [flytta, setFlytta] = useState<Varurad | null>(null)
  const [visaKorg, setVisaKorg] = useState(false)
  const [visaHemma, setVisaHemma] = useState(false)
  const [delning, setDelning] = useState<string | null>(null)
  const [visaRatter, setVisaRatter] = useState(false)
  const [glider, setGlider] = useState<ReadonlySet<string>>(new Set())

  useEffect(() => {
    void laggTillInkopsstartdata(db)
  }, [db])

  if (!indata) return null
  const lista = byggInkopslista(indata)
  const tom = lista.kvar + lista.kollaHemma.length + lista.iKorgen.length + lista.finnsHemma.length === 0
  const periodtext = (p: { fran: string; till: string }) => `${formateraDatum(p.fran, 'kort')} – ${formateraDatum(p.till, 'kort')}`
  const annanPeriod = indata.fran !== indata.aktiv.fran || indata.till !== indata.aktiv.till
  const nasta = annanPeriod ? null : nastaEfterPerioden(indata.tillagningar, indata.till)

  async function dela() {
    if (!indata) return
    const text = inkopslistaSomText(lista, `Inköpslista ${formateraDatum(indata.fran, 'kort')} – ${formateraDatum(indata.till, 'kort')}`)
    const r = await delaText(text, 'Inköpslista')
    if (r === 'delad' || r === 'avbruten') setDelning(null)
    else if (await kopieraText(text)) setDelning('Delningsmenyn gick inte att öppna, så listan är kopierad i stället. Klistra in den där du vill.')
    else setDelning('Det gick varken att dela eller kopiera listan.')
  }

  const forlopp = handlaforlopp(lista)
  const menyval = (gor: () => void | Promise<void>) => {
    setMeny(false)
    void gor()
  }
  const kanDela = lista.kvar + lista.kollaHemma.length > 0

  async function tryck(r: Varurad) {
    if (lage === 'ordna') setFlytta(r)
    else if (lage === 'hemma') await andraVarustatus(db, r, { finnsHemma: !r.finnsHemma, avbockad: false })
    else if (r.finnsHemma) await andraVarustatus(db, r, { finnsHemma: false })
    else if (r.avbockad) await andraVarustatus(db, r, { avbockad: false })
    else {
      // Bocken syns först, sedan glider raden ner till I korgen (avsnitt 5 i designrunda 2).
      if (glider.has(r.nyckel)) return
      vibrera()
      setGlider((g) => new Set(g).add(r.nyckel))
      const lugn = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
      await new Promise((klar) => setTimeout(klar, lugn ? 0 : 450))
      const andringar = await andraVarustatus(db, r, { avbockad: true })
      setGlider((g) => {
        const ny = new Set(g)
        ny.delete(r.nyckel)
        return ny
      })
      visa(`${r.namn.charAt(0).toUpperCase()}${r.namn.slice(1)} ligger i korgen`, andringar)
    }
  }

  const rad = (r: Varurad) => {
    const bockad = r.avbockad || r.finnsHemma || glider.has(r.nyckel)
    return (
      <li key={r.nyckel} className={glider.has(r.nyckel) ? 'glider' : undefined}>
        <button type="button" className={`varurad${bockad ? ' avbockad' : ''}`} aria-pressed={bockad} onClick={() => void tryck(r)}>
          <span className={`cirkel${bockad ? ' cirkel-fylld' : ''}`} aria-hidden="true" />
          <span className="varurad-namn">
            {r.namn}
            {varutext(r, visaRatter) && <small>{varutext(r, visaRatter)}</small>}
            {r.andring && <small className="varningstext">{r.andring}</small>}
          </span>
          <span className="varurad-mangd siffror">{r.mangdtext}</span>
        </button>
      </li>
    )
  }

  const grupp = (id: string, namn: string, rader: Varurad[]) => (
    <section key={id} className="sektion handla-sektion" aria-labelledby={`rubrik-${id}`}>
      <div className="handla-rubrik">
        <h2 id={`rubrik-${id}`} className="sektionsrubrik">
          {namn}
        </h2>
        <span className="antal siffror">{rader.length}</span>
      </div>
      <ul className="lista varor">{rader.map(rad)}</ul>
    </section>
  )

  const hopfalld = (id: string, ikon: 'korg' | 'kyl', titel: string, rader: Varurad[], oppen: boolean, vaxla: () => void) => (
    <section className="sektion handla-hopfalld" aria-label={titel}>
      <div className="kort radlista-kort">
        <Radlank
          ikon={ikon}
          titel={titel}
          sub={rader.map((r) => r.namn).join(', ')}
          varde={String(rader.length)}
          pil={oppen ? 'upp' : 'ner'}
          onClick={vaxla}
        />
        {oppen && <ul className="lista varor varor-i-kort" id={id}>{rader.map(rad)}</ul>}
      </div>
    </section>
  )

  return (
    <main className="sida sida-med-flyt">
      <SondagRad db={db} />
      <header className="sidhuvud">
        <div>
          <h1>Handla</h1>
          <button type="button" className="underrubrik siffror lankknapp" onClick={() => setPeriod(true)}>
            {formateraDatum(indata.fran, 'kort')} – {formateraDatum(indata.till, 'kort')}
            {lista.tillagningar > 0 && ` · ${lista.tillagningar} ${lista.tillagningar === 1 ? 'rätt' : 'rätter'}`}
          </button>
        </div>
        <div className="sidhuvud-knappar">
          {kanDela && (
            <button type="button" className="ikonknapp" aria-label="Dela listan" onClick={() => void dela()}>
              <Ikon namn="dela" />
            </button>
          )}
          <button type="button" className="ikonknapp" aria-label="Fler val" onClick={() => setMeny(true)}>
            <Ikon namn="mer" />
          </button>
        </div>
      </header>

      {forlopp.av > 0 && (
        <div className="handla-forlopp kort siffror">
          <div className="matare-text">
            <span>
              <b>
                <GlidandeTal text={`${forlopp.kvar} av ${forlopp.av}`} />
              </b>{' '}
              kvar
            </span>
            <span className="svag">{forlopp.iKorgen} i korgen</span>
          </div>
          <Matare tunn fyll={forlopp.iKorgen} max={forlopp.av} etikett={`${forlopp.iKorgen} av ${forlopp.av} i korgen`} />
        </div>
      )}

      {annanPeriod && (
        <div className="ruta ruta-info" role="status">
          <p>
            Du tittar på {periodtext(indata)}. Aktiv lista: {periodtext(indata.aktiv)}.
          </p>
          <div className="knapprad">
            <button type="button" className="knapp knapp-tonal knapp-liten" onClick={() => void sattPeriod(db, indata.fran, indata.till).then(() => ersattMed('handla'))}>
              Gör till aktiv lista
            </button>
            <button type="button" className="knapp knapp-text knapp-liten" onClick={() => ersattMed('handla')}>
              Behåll aktiv lista
            </button>
          </div>
        </div>
      )}
      {nasta && (
        <p className="fotnot siffror">
          Nästa planerade rätt lagas {formateraDatum(nasta.datum, 'kort')}, efter perioden.{' '}
          <a className="lank" href={hashForVy('handla', nasta.fran, nasta.till)}>
            Visa {periodtext(nasta)}
          </a>
        </p>
      )}

      {lage !== 'handla' && (
        <div className="ruta ruta-info lagesruta">
          <span>{lage === 'hemma' ? 'Tryck på det som redan finns hemma.' : 'Tryck på en vara för att flytta den till en annan kategori.'}</span>
          <button type="button" className="knapp knapp-primar knapp-liten" onClick={() => setLage('handla')}>
            Klar
          </button>
        </div>
      )}

      {tom && (
        <Tomt rubrik="Inköpslistan är tom" ikon="handla">
          Listan skapas från det du planerar att laga i Vecka. Lägg till egna varor med knappen nere till höger.
        </Tomt>
      )}
      {lista.saknarRecept.length > 0 && (
        <p className="ruta">Receptet saknas för {lista.saknarRecept.join(', ')}. Ingredienserna kan inte räknas.</p>
      )}
      {delning && (
        <p className="ruta" role="status">
          {delning}
        </p>
      )}

      {lista.sektioner.map((s) => grupp(s.kategoriId ?? 'utan', s.namn, s.rader))}
      {lista.kollaHemma.length > 0 && grupp('kolla-hemma', 'Kolla hemma', lista.kollaHemma)}

      {lista.iKorgen.length > 0 && hopfalld('i-korgen', 'korg', 'I korgen', lista.iKorgen, visaKorg, () => setVisaKorg(!visaKorg))}
      {lista.finnsHemma.length > 0 && hopfalld('finns-hemma', 'kyl', 'Finns hemma', lista.finnsHemma, visaHemma, () => setVisaHemma(!visaHemma))}

      <button type="button" className="knapp knapp-tonal flytknapp" onClick={() => setNy(true)}>
        <IkonPlus /> Lägg till vara
      </button>

      {meny && (
        <Blad rubrik="Inköpslistan" onStang={() => setMeny(false)}>
          <ul className="lista radlista blad-val">
            <li>
              <Radlank ikon="kyl" titel="Markera det som finns hemma" sub="Inför handlingen" pil="ingen" onClick={() => menyval(() => setLage('hemma'))} />
            </li>
            <li>
              <Radlank ikon="tagg" titel="Flytta varor mellan kategorier" sub="Varan hamnar där även nästa gång" pil="ingen" onClick={() => menyval(() => setLage('ordna'))} />
            </li>
            {kanDela && (
              <li>
                <Radlank ikon="dela" titel="Dela listan" sub="Som text, till exempel till en chatt" pil="ingen" onClick={() => menyval(() => void dela())} />
              </li>
            )}
            <li>
              <Radlank
                ikon="recept"
                titel={visaRatter ? 'Dölj rätterna under varorna' : 'Visa rätterna under varorna'}
                sub="Vilka rätter varje vara behövs till"
                pil="ingen"
                onClick={() => menyval(() => setVisaRatter(!visaRatter))}
              />
            </li>
            <li>
              <Radlank ikon="kalender" titel="Ändra period" pil="ingen" onClick={() => menyval(() => setPeriod(true))} />
            </li>
            <li>
              <Radlank
                ikon="historik"
                titel="Börja om"
                sub="Tar bort alla bockar inför nästa handling"
                pil="ingen"
                onClick={() => menyval(async () => visa('Listan börjar om', await borjaOm(db)))}
              />
            </li>
            <li>
              <Radlank ikon="installningar" titel="Kategorier, basvaror och återkommande varor" sub="Inställningar" href={hashForVy('installningar', 'inkop')} />
            </li>
          </ul>
        </Blad>
      )}

      {period && (
        <Periodblad
          fran={indata.fran}
          till={indata.till}
          idag={idag}
          onStang={() => setPeriod(false)}
          onSpara={(f, t) =>
            void sattPeriod(db, f, t).then(() => {
              setPeriod(false)
              // Den nya perioden blir den aktiva listan, så den visas i stället för den visade perioden.
              if (annanPeriod) ersattMed('handla')
            })
          }
        />
      )}

      {ny && (
        <NyVara
          kategorier={indata.kategorier}
          onStang={() => setNy(false)}
          onSpara={async (text, kategori) => {
            await laggTillEgenVara(db, text, kategori)
            setNy(false)
          }}
        />
      )}

      {flytta && (
        <Blad rubrik={`Flytta ${flytta.namn}`} onStang={() => setFlytta(null)}>
          <ul className="meny-lista">
            {[...indata.kategorier]
              .sort((a, b) => a.ordning - b.ordning)
              .map((k) => (
                <li key={k.id}>
                  <button
                    type="button"
                    disabled={k.id === flytta.kategoriId}
                    onClick={async () => {
                      await flyttaVara(db, flytta, k.id)
                      setFlytta(null)
                    }}
                  >
                    <span>{k.namn}</span>
                  </button>
                </li>
              ))}
          </ul>
        </Blad>
      )}
      {kvitto}
    </main>
  )
}

/** Raden under en vara: ”2 rätter” när varan behövs till flera, eller rätternas namn när de visas. */
function varutext(r: Varurad, visaRatter: boolean): string | null {
  const delar = [r.aterkommande ? 'varje vecka' : null]
  if (visaRatter) delar.push(...r.recept)
  else if (r.recept.length > 1) delar.push(`${r.recept.length} rätter`)
  const text = delar.filter(Boolean).join(' · ')
  return text === '' ? null : text
}

function Periodblad({
  fran,
  till,
  idag,
  onStang,
  onSpara,
}: {
  fran: string
  till: string
  idag: string
  onStang: () => void
  onSpara: (fran: string, till: string) => void
}) {
  const [f, setF] = useState(fran)
  const [t, setT] = useState(till)
  const giltig = arGiltigtDatum(f) && arGiltigtDatum(t) && f <= t
  const forval = forvaldPeriod(idag)
  return (
    <Blad rubrik="Period" onStang={onStang}>
      <p className="blad-text svag">Listan räknar ingredienserna för de rätter som ska lagas under perioden.</p>
      <div className="faltpar">
        <label className="falt">
          <span className="falt-etikett">Från</span>
          <input className="inmatning" type="date" value={f} onChange={(e) => setF(e.target.value)} />
        </label>
        <label className="falt">
          <span className="falt-etikett">Till och med</span>
          <input className="inmatning" type="date" value={t} onChange={(e) => setT(e.target.value)} />
        </label>
      </div>
      {!giltig && <p className="felmeddelande">Till-dagen kan inte vara före från-dagen.</p>}
      <div className="knapprad">
        <button type="button" className="knapp knapp-primar" disabled={!giltig} onClick={() => onSpara(f, t)}>
          Spara
        </button>
        <button type="button" className="knapp knapp-text" onClick={() => onSpara(forval.fran, forval.till)}>
          I dag till {formateraDatum(forval.till, 'kort')}
        </button>
      </div>
    </Blad>
  )
}

function NyVara({
  kategorier,
  onStang,
  onSpara,
}: {
  kategorier: readonly { id: string; namn: string; ordning: number }[]
  onStang: () => void
  onSpara: (text: string, kategori: string | null) => Promise<void>
}) {
  const [text, setText] = useState('')
  const [kategori, setKategori] = useState<string | null>(null)
  return (
    <Blad rubrik="Lägg till vara" onStang={onStang}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (text.trim() !== '') void onSpara(text, kategori)
        }}
      >
        <input className="inmatning" autoFocus value={text} placeholder="t.ex. diskmedel" aria-label="Vara" enterKeyHint="done" onChange={(e) => setText(e.target.value)} style={{ marginTop: 12 }} />
        <fieldset className="val" style={{ marginTop: 16 }}>
          <legend className="falt-etikett">Kategori</legend>
          <div className="val-knappar">
            {[...kategorier]
              .sort((a, b) => a.ordning - b.ordning)
              .map((k) => (
                <button key={k.id} type="button" className="val-knapp" aria-pressed={kategori === k.id} onClick={() => setKategori(kategori === k.id ? null : k.id)}>
                  {k.namn}
                </button>
              ))}
          </div>
        </fieldset>
        <button type="submit" className="knapp knapp-primar knapp-bred" disabled={text.trim() === ''}>
          Lägg till
        </button>
      </form>
    </Blad>
  )
}
