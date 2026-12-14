/** Skapa eller redigera ett recept. Ingredienser och steg skrivs en per rad. */
import { useCallback, useMemo, useState, type ReactNode } from 'react'
import { useFraga } from '../../app/hooks'
import { ersattMed, tillbaka } from '../../app/navigering'
import type { StadigDatabas } from '../../db/databas'
import { nyttRecept, sparaRecept } from '../../db/recept'
import type { Recept } from '../../db/typer'
import { IkonTillbaka } from '../../komponenter/Ikoner'
import { tidpunkt } from '../../lib/datum'
import { tolkaDecimal } from '../../lib/tal'
import { NARINGSFALT, formularFranRecept, receptFranFormular, type Receptformular, type Receptformularfel } from '../../recept/formular'
import { tolkaIngredienstext } from '../../recept/ingrediensrad'
import { rimlighetskontroll, rimlighetstext } from '../../recept/naring'
import { taggarIBiblioteket } from '../../recept/lista'
import { formateraMangd } from '../../recept/skalning'
import { allaTaggar, taggnamn, tolkaTaggtext, vaxlaTaggIText } from '../../recept/taggar'
import { bildfilVarning } from '../../recept/bildfil'
import { NARINGSSTATUSAR } from '../../recept/import'
import { KATEGORIER, KATEGORINAMN, visadKategori } from '../../recept/kategori'
import { NARINGSSTATUSNAMN } from '../../recept/status'

export function Receptredigering({ db, id }: { db: StadigDatabas; id: string | null }) {
  const befintligt = useFraga(useCallback(() => (id ? db.recept.get(id).then((r) => r ?? null) : Promise.resolve(null)), [db, id]))
  const [nytt] = useState(() => nyttRecept())
  if (befintligt === undefined) return null
  if (id && befintligt === null) {
    return (
      <main className="sida">
        <div className="tomt">
          <h2>Receptet finns inte</h2>
        </div>
      </main>
    )
  }
  const bas = befintligt ?? nytt
  return <Formular key={bas.id} db={db} bas={bas} nytt={!befintligt} />
}

const NARINGSNAMN: Record<(typeof NARINGSFALT)[number], string> = {
  kcal: 'kcal',
  protein: 'Protein, g',
  kolhydrater: 'Kolhydrater, g',
  fett: 'Fett, g',
  fiber: 'Fiber, g',
}

function Formular({ db, bas, nytt }: { db: StadigDatabas; bas: Recept; nytt: boolean }) {
  const [f, setF] = useState<Receptformular>(() => formularFranRecept(bas))
  const [fel, setFel] = useState<Receptformularfel>({})
  const [sparar, setSparar] = useState(false)
  const bibliotek = useFraga(useCallback(() => db.recept.toArray(), [db]))
  const taggval = useMemo(() => allaTaggar(taggarIBiblioteket(bibliotek ?? [])).map((t) => t.tagg), [bibliotek])
  const valdaTaggar = tolkaTaggtext(f.taggar)
  const satt = <K extends keyof Receptformular>(k: K, v: Receptformular[K]) => setF((x) => ({ ...x, [k]: v }))

  const rader = useMemo(() => tolkaIngredienstext(f.ingredienser, bas.ingredienser), [f.ingredienser, bas.ingredienser])
  const rimlighet = useMemo(() => {
    const tal = (t: string) => {
      const v = tolkaDecimal(t)
      return v.ok ? v.varde : null
    }
    return rimlighetskontroll({
      kcal: tal(f.naring.kcal),
      protein: tal(f.naring.protein),
      kolhydrater: tal(f.naring.kolhydrater),
      fett: tal(f.naring.fett),
      fiber: tal(f.naring.fiber),
    })
  }, [f.naring])

  async function spara() {
    const resultat = receptFranFormular(f, bas, tidpunkt())
    if (!resultat.ok) {
      setFel(resultat.fel)
      return
    }
    setSparar(true)
    await sparaRecept(db, resultat.recept)
    if (nytt) ersattMed('recept', resultat.recept.id)
    else tillbaka('recept', resultat.recept.id)
  }

  const text = (k: 'forvaring' | 'infrysning' | 'uppvarmning' | 'alternativ' | 'anteckningar' | 'beskrivning' | 'anpassning', etikett: string, rader = 2) => (
    <label className="falt">
      <span className="falt-etikett">{etikett}</span>
      <textarea className="inmatning" rows={rader} value={f[k]} onChange={(e) => satt(k, e.target.value)} />
    </label>
  )

  return (
    <main className="sida">
      <button type="button" className="tillbaka" onClick={() => tillbaka('recept', ...(nytt ? [] : [bas.id]))}>
        <IkonTillbaka /> Avbryt
      </button>
      <header className="sidhuvud">
        <h1>{nytt ? 'Nytt recept' : 'Redigera recept'}</h1>
      </header>
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          void spara()
        }}
      >
        <Falt etikett="Namn" fel={fel.namn}>
          <input className="inmatning" value={f.namn} onChange={(e) => satt('namn', e.target.value)} autoComplete="off" />
        </Falt>
        {text('beskrivning', 'Beskrivning')}
        <div className="faltpar">
          <Falt etikett="Portioner" fel={fel.portioner}>
            <input className="inmatning siffror" inputMode="decimal" value={f.portioner} onChange={(e) => satt('portioner', e.target.value)} />
          </Falt>
          <span />
          <Falt etikett="Aktiv tid, min" fel={fel.aktivTid}>
            <input className="inmatning siffror" inputMode="numeric" value={f.aktivTid} onChange={(e) => satt('aktivTid', e.target.value)} />
          </Falt>
          <Falt etikett="Total tid, min" fel={fel.totalTid}>
            <input className="inmatning siffror" inputMode="numeric" value={f.totalTid} onChange={(e) => satt('totalTid', e.target.value)} />
          </Falt>
        </div>

        <Falt etikett="Ingredienser" fel={fel.ingredienser} hjalp="En per rad, för hela receptet: 600 g kycklingfilé, tärnad">
          <textarea className="inmatning" rows={8} value={f.ingredienser} onChange={(e) => satt('ingredienser', e.target.value)} />
        </Falt>
        {rader.length > 0 && (
          <details style={{ marginTop: -8, marginBottom: 20 }}>
            <summary className="falt-hjalp">Så här tolkas raderna ({rader.length})</summary>
            <ul className="ingredienslista" style={{ marginTop: 8 }}>
              {rader.map((r, i) => (
                <li key={i}>
                  <span className="mangd">{formateraMangd(r.ingrediens.mangd, r.ingrediens.enhet) || '–'}</span>
                  <span>
                    {r.ingrediens.namn}
                    {r.ingrediens.anteckning && <span className="svag">, {r.ingrediens.anteckning}</span>}
                    {r.varningar.map((v) => (
                      <span key={v} className="varning" style={{ display: 'block' }}>
                        {v}
                      </span>
                    ))}
                  </span>
                </li>
              ))}
            </ul>
          </details>
        )}

        <Falt etikett="Gör så här" hjalp="Ett steg per rad.">
          <textarea className="inmatning" rows={8} value={f.instruktioner} onChange={(e) => satt('instruktioner', e.target.value)} />
        </Falt>

        <fieldset className="val">
          <legend className="falt-etikett">Näring per portion, uppskattad</legend>
          <div className="faltpar">
            {NARINGSFALT.map((n) => (
              <label key={n} className="falt" style={{ marginBottom: 8 }}>
                <span className="falt-hjalp" style={{ marginTop: 0, marginBottom: 4 }}>
                  {NARINGSNAMN[n]}
                </span>
                <input
                  className="inmatning siffror"
                  inputMode="decimal"
                  value={f.naring[n]}
                  onChange={(e) => satt('naring', { ...f.naring, [n]: e.target.value })}
                />
              </label>
            ))}
          </div>
          {fel.naring && <p className="felmeddelande">{fel.naring}</p>}
          <span className="falt-hjalp">
            {rimlighet.status === 'avviker' ? `Går inte ihop: ${rimlighetstext(rimlighet)}` : 'Tomt fält = okänt.'}
          </span>
        </fieldset>

        <Falt etikett="Taggar" hjalp="Tryck på en tagg, eller skriv egna med kommatecken emellan.">
          <input className="inmatning" value={f.taggar} onChange={(e) => satt('taggar', e.target.value)} autoComplete="off" />
        </Falt>
        <div className="chips chips-radbrytning" role="group" aria-label="Föreslagna taggar">
          {taggval.map((t) => (
            <button key={t} type="button" className="chip" aria-pressed={valdaTaggar.includes(t)} onClick={() => satt('taggar', vaxlaTaggIText(f.taggar, t))}>
              {taggnamn(t)}
            </button>
          ))}
        </div>
        <Falt etikett="Tillagningssätt" hjalp="T.ex. ugn, gryta, stekpanna">
          <input className="inmatning" value={f.tillagningssatt} onChange={(e) => satt('tillagningssatt', e.target.value)} autoComplete="off" />
        </Falt>
        {text('forvaring', 'Förvaring')}
        {text('infrysning', 'Infrysning')}
        {text('uppvarmning', 'Uppvärmning')}
        {text('alternativ', 'Alternativa ingredienser')}
        {text('anteckningar', 'Egna anteckningar', 3)}
        <fieldset className="val">
          <legend className="falt-etikett">Näringsstatus</legend>
          <div className="segment segment-litet" role="group">
            {NARINGSSTATUSAR.map((v) => (
              <button key={v} type="button" className="segment-knapp" aria-pressed={f.naringsstatus === v} onClick={() => satt('naringsstatus', v)}>
                {NARINGSSTATUSNAMN[v]}
              </button>
            ))}
          </div>
          <span className="falt-hjalp">Hur säker näringen är. Beräknat: alla ingredienser är räknade. Kontrollerat: beräkningen och receptet är granskade.</span>
        </fieldset>
        <Falt etikett="Kategori" hjalp="Tomt = räknas fram ur namn och taggar.">
          <select className="inmatning" value={f.kategori} onChange={(e) => satt('kategori', e.target.value as Receptformular['kategori'])}>
            <option value="">Räknas fram ({KATEGORINAMN[visadKategori({ ...bas, namn: f.namn, taggar: tolkaTaggtext(f.taggar), tillagningssatt: f.tillagningssatt || null, kategori: null })]})</option>
            {KATEGORIER.map((k) => (
              <option key={k} value={k}>
                {KATEGORINAMN[k]}
              </option>
            ))}
          </select>
        </Falt>
        <Falt etikett="Källa" hjalp="Var receptet kommer ifrån, t.ex. en webbplats, en bok eller AI-coach.">
          <input className="inmatning" value={f.kalla} onChange={(e) => satt('kalla', e.target.value)} autoComplete="off" />
        </Falt>
        <Falt etikett="Upphovsperson">
          <input className="inmatning" value={f.upphovsperson} onChange={(e) => satt('upphovsperson', e.target.value)} autoComplete="off" />
        </Falt>
        <Falt etikett="Länk till originalet" fel={fel.receptUrl}>
          <input className="inmatning" type="url" inputMode="url" value={f.receptUrl} onChange={(e) => satt('receptUrl', e.target.value)} autoComplete="off" />
        </Falt>
        {text('anpassning', 'Anpassat efter originalet', 2)}
        <Falt etikett="Näringskälla" hjalp="T.ex. Matvaretabellen eller Livsmedelsverket.">
          <input className="inmatning" value={f.naringskalla} onChange={(e) => satt('naringskalla', e.target.value)} autoComplete="off" />
        </Falt>
        <Falt etikett="Bildfil" hjalp={(f.bildfil.trim() !== '' && bildfilVarning(f.bildfil.trim())) || 'Filnamnet på receptets bild, t.ex. kycklinggratang.jpg.'}>
          <input className="inmatning" value={f.bildfil} onChange={(e) => satt('bildfil', e.target.value)} autoComplete="off" autoCapitalize="none" />
        </Falt>
        <Falt etikett="Bildkälla" hjalp="T.ex. Eget foto.">
          <input className="inmatning" value={f.bildkalla} onChange={(e) => satt('bildkalla', e.target.value)} autoComplete="off" />
        </Falt>

        {Object.keys(fel).length > 0 && (
          <p className="felmeddelande" role="alert">
            Något behöver rättas ovan.
          </p>
        )}
        <div className="fast-fot">
          <button type="submit" className="knapp knapp-primar knapp-bred knapp-stor" disabled={sparar}>
            Spara
          </button>
        </div>
      </form>
    </main>
  )
}

function Falt({ etikett, fel, hjalp, children }: { etikett: string; fel?: string; hjalp?: string; children: ReactNode }) {
  return (
    <label className="falt">
      <span className="falt-etikett">{etikett}</span>
      {children}
      {hjalp && <span className="falt-hjalp">{hjalp}</span>}
      {fel && (
        <span className="felmeddelande" role="alert" style={{ display: 'block', margin: '6px 0 0' }}>
          {fel}
        </span>
      )}
    </label>
  )
}
