/**
 * Handla-fliken: inköpslistan i butikens ordning. Fungerar offline – allt ligger i telefonen.
 * Ett tryck bockar av en vara (den flyttas till I korgen), ett tryck till tar tillbaka den.
 */
import { useCallback, useEffect, useState } from 'react'
import { useFraga, useIdag } from '../app/hooks'
import { hashForVy } from '../app/navigering'
import type { StadigDatabas } from '../db/databas'
import { andraVarustatus, borjaOm, flyttaVara, laggTillEgenVara, laggTillInkopsstartdata, lasInkopsindata, sattPeriod } from '../db/inkop'
import { Blad } from '../komponenter/Blad'
import { IkonMeny, IkonPlus } from '../komponenter/Ikoner'
import { Tomt } from '../komponenter/Tomt'
import { arGiltigtDatum, formateraDatum } from '../lib/datum'
import { byggInkopslista, forvaldPeriod, inkopslistaSomText, type Varurad } from '../plan/inkopslista'
import { delaText, kopieraText } from '../sakerhetskopia/dela'
import { useAngra } from './vecka/stod'
import { SondagRad } from './sondag/stod'

type Lage = 'handla' | 'hemma' | 'ordna'

export function Handla({ db }: { db: StadigDatabas }) {
  const idag = useIdag()
  const indata = useFraga(useCallback(() => lasInkopsindata(db, idag), [db, idag]))
  const { visa, kvitto } = useAngra(db)
  const [lage, setLage] = useState<Lage>('handla')
  const [meny, setMeny] = useState(false)
  const [period, setPeriod] = useState(false)
  const [ny, setNy] = useState(false)
  const [flytta, setFlytta] = useState<Varurad | null>(null)
  const [visaKorg, setVisaKorg] = useState(false)
  const [visaHemma, setVisaHemma] = useState(false)
  const [delning, setDelning] = useState<string | null>(null)

  useEffect(() => {
    void laggTillInkopsstartdata(db)
  }, [db])

  if (!indata) return null
  const lista = byggInkopslista(indata)
  const tom = lista.kvar + lista.kollaHemma.length + lista.iKorgen.length + lista.finnsHemma.length === 0

  async function dela() {
    if (!indata) return
    const text = inkopslistaSomText(lista, `Inköpslista ${formateraDatum(indata.fran, 'kort')} – ${formateraDatum(indata.till, 'kort')}`)
    const r = await delaText(text, 'Inköpslista')
    if (r === 'delad' || r === 'avbruten') setDelning(null)
    else if (await kopieraText(text)) setDelning('Delningsmenyn gick inte att öppna, så listan är kopierad i stället. Klistra in den där du vill.')
    else setDelning('Det gick varken att dela eller kopiera listan.')
  }

  async function tryck(r: Varurad) {
    if (lage === 'ordna') setFlytta(r)
    else if (lage === 'hemma') await andraVarustatus(db, r, { finnsHemma: !r.finnsHemma, avbockad: false })
    else if (r.finnsHemma) await andraVarustatus(db, r, { finnsHemma: false })
    else await andraVarustatus(db, r, { avbockad: !r.avbockad })
  }

  const rad = (r: Varurad) => (
    <li key={r.nyckel}>
      <button type="button" className={`varurad${r.avbockad || r.finnsHemma ? ' avbockad' : ''}`} onClick={() => void tryck(r)}>
        <span className={`cirkel${r.avbockad || r.finnsHemma ? ' cirkel-fylld' : ''}`} aria-hidden="true" />
        <span className="varurad-namn">
          {r.namn}
          {(r.recept.length > 0 || r.aterkommande) && (
            <small>{[r.aterkommande ? 'varje vecka' : null, ...r.recept].filter(Boolean).join(' · ')}</small>
          )}
        </span>
        <span className="varurad-mangd siffror">{r.mangdtext}</span>
      </button>
    </li>
  )

  return (
    <main className="sida">
      <SondagRad db={db} />
      <header className="sidhuvud">
        <div>
          <h1>Handla</h1>
          <button type="button" className="underrubrik siffror lankknapp" onClick={() => setPeriod(true)}>
            {formateraDatum(indata.fran, 'kort')} – {formateraDatum(indata.till, 'kort')}
            {lista.tillagningar > 0 && ` · ${lista.tillagningar} ${lista.tillagningar === 1 ? 'rätt' : 'rätter'}`}
          </button>
        </div>
        <button type="button" className="ikonknapp" onClick={() => setMeny(true)}>
          <IkonMeny etikett="Meny" />
        </button>
      </header>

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
          Listan skapas från det du planerar att laga i Vecka. Lägg till egna varor med plusknappen.
        </Tomt>
      )}
      {lista.saknarRecept.length > 0 && (
        <p className="ruta">Receptet saknas för {lista.saknarRecept.join(', ')}. Ingredienserna kan inte räknas.</p>
      )}

      {lista.sektioner.map((s) => (
        <section key={s.kategoriId ?? 'utan'} className="sektion">
          <h2 className="sektionsrubrik">{s.namn}</h2>
          <ul className="lista varor">{s.rader.map(rad)}</ul>
        </section>
      ))}

      {lista.kollaHemma.length > 0 && (
        <section className="sektion">
          <h2 className="sektionsrubrik">Kolla hemma</h2>
          <ul className="lista varor">{lista.kollaHemma.map(rad)}</ul>
        </section>
      )}

      <div className="knapprad">
        <button type="button" className="knapp" onClick={() => setNy(true)}>
          <IkonPlus /> Lägg till vara
        </button>
        {lista.kvar + lista.kollaHemma.length > 0 && (
          <button type="button" className="knapp" onClick={() => void dela()}>
            Dela lista
          </button>
        )}
      </div>
      {delning && (
        <p className="ruta" role="status">
          {delning}
        </p>
      )}

      {lista.iKorgen.length > 0 && (
        <section className="sektion">
          <button type="button" className="sektionslank" onClick={() => setVisaKorg(!visaKorg)} aria-expanded={visaKorg}>
            <h2 className="sektionsrubrik">I korgen ({lista.iKorgen.length})</h2>
            <span aria-hidden="true">{visaKorg ? '˄' : '˅'}</span>
          </button>
          {visaKorg && <ul className="lista varor">{lista.iKorgen.map(rad)}</ul>}
        </section>
      )}
      {lista.finnsHemma.length > 0 && (
        <section className="sektion">
          <button type="button" className="sektionslank" onClick={() => setVisaHemma(!visaHemma)} aria-expanded={visaHemma}>
            <h2 className="sektionsrubrik">Finns hemma ({lista.finnsHemma.length})</h2>
            <span aria-hidden="true">{visaHemma ? '˄' : '˅'}</span>
          </button>
          {visaHemma && <ul className="lista varor">{lista.finnsHemma.map(rad)}</ul>}
        </section>
      )}

      {meny && (
        <Blad rubrik="Inköpslistan" onStang={() => setMeny(false)}>
          <ul className="meny-lista">
            <li>
              <button
                type="button"
                onClick={() => {
                  setLage('hemma')
                  setMeny(false)
                }}
              >
                <span>
                  Markera det som finns hemma
                  <small>Inför handlingen</small>
                </span>
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => {
                  setLage('ordna')
                  setMeny(false)
                }}
              >
                <span>
                  Flytta varor mellan kategorier
                  <small>Varan hamnar där även nästa gång</small>
                </span>
              </button>
            </li>
            {lista.kvar + lista.kollaHemma.length > 0 && (
              <li>
                <button
                  type="button"
                  onClick={() => {
                    setMeny(false)
                    void dela()
                  }}
                >
                  <span>
                    Dela lista
                    <small>Som text, t.ex. till en chatt</small>
                  </span>
                </button>
              </li>
            )}
            <li>
              <button
                type="button"
                onClick={() => {
                  setMeny(false)
                  setPeriod(true)
                }}
              >
                <span>Ändra period</span>
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={async () => {
                  setMeny(false)
                  visa('Listan börjar om', await borjaOm(db))
                }}
              >
                <span>
                  Börja om
                  <small>Tar bort alla bockar inför nästa handling</small>
                </span>
              </button>
            </li>
            <li>
              <a href={hashForVy('installningar', 'inkop')}>
                <span>
                  Kategorier, basvaror och återkommande varor
                  <small>Inställningar</small>
                </span>
              </a>
            </li>
          </ul>
        </Blad>
      )}

      {period && <Periodblad fran={indata.fran} till={indata.till} idag={idag} onStang={() => setPeriod(false)} onSpara={(f, t) => void sattPeriod(db, f, t).then(() => setPeriod(false))} />}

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
