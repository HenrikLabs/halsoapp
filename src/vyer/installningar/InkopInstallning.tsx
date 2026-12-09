/** Inställningar → Inköp: kategoriernas ordning, basvaror och återkommande varor. */
import { useCallback, useEffect, useState } from 'react'
import { useFraga } from '../../app/hooks'
import { gaTill } from '../../app/navigering'
import type { StadigDatabas } from '../../db/databas'
import {
  flyttaKategori,
  laggTillBasvara,
  laggTillInkopsstartdata,
  sparaAterkommandeVara,
  sparaKategori,
  taBortAterkommandeVara,
  taBortBasvara,
  taBortKategori,
} from '../../db/inkop'
import type { AterkommandeVara, Enhet, Kategori } from '../../db/typer'
import { Blad } from '../../komponenter/Blad'
import { IkonPlus, IkonTillbaka } from '../../komponenter/Ikoner'
import { ENHETER } from '../../recept/enhet'
import { formateraMangd } from '../../recept/skalning'
import { Talfalt } from './Talfalt'

export function InkopInstallning({ db }: { db: StadigDatabas }) {
  const kategorier = useFraga(useCallback(() => db.kategori.toArray().then((k) => k.sort((a, b) => a.ordning - b.ordning)), [db]))
  const basvaror = useFraga(useCallback(() => db.basvara.toArray().then((b) => b.sort((x, y) => x.namn.localeCompare(y.namn, 'sv'))), [db]))
  const aterkommande = useFraga(useCallback(() => db.aterkommandeVara.toArray(), [db]))
  const [kategori, setKategori] = useState<Kategori | 'ny' | null>(null)
  const [vara, setVara] = useState<AterkommandeVara | 'ny' | null>(null)
  const [nyBasvara, setNyBasvara] = useState('')

  useEffect(() => {
    void laggTillInkopsstartdata(db)
  }, [db])

  if (!kategorier || !basvaror || !aterkommande) return null
  const kategorinamn = (id: string | null) => kategorier.find((k) => k.id === id)?.namn ?? 'Övrigt'

  return (
    <main className="sida">
      <button type="button" className="tillbaka" onClick={() => gaTill('installningar')}>
        <IkonTillbaka /> Inställningar
      </button>
      <header className="sidhuvud">
        <h1>Inköp</h1>
      </header>

      <section className="sektion">
        <h2 className="sektionsrubrik">Kategorier i butikens ordning</h2>
        <p className="brodtext svag">Inköpslistan visas i den här ordningen. Tryck på ett namn för att byta det.</p>
        <ul className="lista">
          {kategorier.map((k, i) => (
            <li key={k.id} className="ordningsrad">
              <button type="button" className="ordningsrad-namn" onClick={() => setKategori(k)}>
                {k.namn}
              </button>
              <button type="button" className="val-knapp" aria-label={`Flytta ${k.namn} upp`} disabled={i === 0} onClick={() => void flyttaKategori(db, k.id, -1)}>
                ↑
              </button>
              <button
                type="button"
                className="val-knapp"
                aria-label={`Flytta ${k.namn} ner`}
                disabled={i === kategorier.length - 1}
                onClick={() => void flyttaKategori(db, k.id, 1)}
              >
                ↓
              </button>
            </li>
          ))}
        </ul>
        <div className="knapprad">
          <button type="button" className="knapp" onClick={() => setKategori('ny')}>
            <IkonPlus /> Ny kategori
          </button>
        </div>
      </section>

      <section className="sektion">
        <h2 className="sektionsrubrik">Basvaror</h2>
        <p className="brodtext svag">Sådant som oftast finns hemma. De hamnar under Kolla hemma i stället för i listan.</p>
        <div className="chips chips-radbrytning">
          {basvaror.map((b) => (
            <button key={b.namn} type="button" className="chip" aria-label={`Ta bort ${b.namn}`} onClick={() => void taBortBasvara(db, b.namn)}>
              {b.namn} <span aria-hidden="true">×</span>
            </button>
          ))}
        </div>
        <form
          className="rad"
          style={{ marginTop: 12 }}
          onSubmit={(e) => {
            e.preventDefault()
            void laggTillBasvara(db, nyBasvara).then(() => setNyBasvara(''))
          }}
        >
          <input className="inmatning" value={nyBasvara} placeholder="Ny basvara" aria-label="Ny basvara" onChange={(e) => setNyBasvara(e.target.value)} />
          <button type="submit" className="knapp" disabled={nyBasvara.trim() === ''}>
            Lägg till
          </button>
        </form>
      </section>

      <section className="sektion">
        <h2 className="sektionsrubrik">Återkommande varor</h2>
        <p className="brodtext svag">Kommer med på inköpslistan varje vecka, till exempel mjölk och frukt.</p>
        <ul className="lista">
          {aterkommande.map((a) => (
            <li key={a.id}>
              <button type="button" className="listrad" onClick={() => setVara(a)}>
                <span className={a.aktiv ? undefined : 'svag'}>
                  {a.namn}
                  <small className="svag" style={{ display: 'block' }}>
                    {kategorinamn(hittaId(kategorier, a.kategori))}
                    {!a.aktiv && ' · pausad'}
                  </small>
                </span>
                <span className="siffror svag">{a.mangd === null ? 'efter behov' : formateraMangd(a.mangd, a.enhet)}</span>
              </button>
            </li>
          ))}
        </ul>
        <div className="knapprad">
          <button type="button" className="knapp" onClick={() => setVara('ny')}>
            <IkonPlus /> Ny återkommande vara
          </button>
        </div>
      </section>

      {kategori && (
        <Kategoriblad
          kategori={kategori === 'ny' ? null : kategori}
          onStang={() => setKategori(null)}
          onSpara={async (namn) => {
            await sparaKategori(db, kategori === 'ny' ? null : kategori.id, namn)
            setKategori(null)
          }}
          onTaBort={async (id) => {
            await taBortKategori(db, id)
            setKategori(null)
          }}
        />
      )}
      {vara && (
        <Varublad
          vara={vara === 'ny' ? null : vara}
          kategorier={kategorier}
          onStang={() => setVara(null)}
          onSpara={async (v) => {
            await sparaAterkommandeVara(db, v)
            setVara(null)
          }}
          onTaBort={async (id) => {
            await taBortAterkommandeVara(db, id)
            setVara(null)
          }}
        />
      )}
    </main>
  )
}

/** Kategorin kan vara sparad som id eller som namn (från import). */
function hittaId(kategorier: readonly Kategori[], angiven: string | null): string | null {
  return kategorier.find((k) => k.id === angiven || k.namn === angiven)?.id ?? null
}

function Kategoriblad({
  kategori,
  onStang,
  onSpara,
  onTaBort,
}: {
  kategori: Kategori | null
  onStang: () => void
  onSpara: (namn: string) => Promise<void>
  onTaBort: (id: string) => Promise<void>
}) {
  const [namn, setNamn] = useState(kategori?.namn ?? '')
  return (
    <Blad rubrik={kategori ? 'Byt namn på kategori' : 'Ny kategori'} onStang={onStang}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (namn.trim() !== '') void onSpara(namn)
        }}
      >
        <input className="inmatning" autoFocus value={namn} aria-label="Namn" onChange={(e) => setNamn(e.target.value)} style={{ marginTop: 12 }} />
        <button type="submit" className="knapp knapp-primar knapp-bred" disabled={namn.trim() === ''}>
          Spara
        </button>
        {kategori && (
          <>
            <button type="button" className="knapp knapp-text knapp-bred" onClick={() => void onTaBort(kategori.id)}>
              Ta bort kategorin
            </button>
            <p className="falt-hjalp">Varor som låg här visas under Övrigt tills du flyttar dem.</p>
          </>
        )}
      </form>
    </Blad>
  )
}

function Varublad({
  vara,
  kategorier,
  onStang,
  onSpara,
  onTaBort,
}: {
  vara: AterkommandeVara | null
  kategorier: readonly Kategori[]
  onStang: () => void
  onSpara: (v: Omit<AterkommandeVara, 'id' | 'skapad' | 'andrad'> & { id: string | null }) => Promise<void>
  onTaBort: (id: string) => Promise<void>
}) {
  const [namn, setNamn] = useState(vara?.namn ?? '')
  const [mangd, setMangd] = useState<number | null>(vara?.mangd ?? null)
  const [enhet, setEnhet] = useState<Enhet | null>(vara?.enhet ?? null)
  const [kategori, setKategori] = useState<string | null>(hittaId(kategorier, vara?.kategori ?? null))
  const [aktiv, setAktiv] = useState(vara?.aktiv ?? true)
  const saknarEnhet = mangd !== null && enhet === null
  return (
    <Blad rubrik={vara ? 'Ändra återkommande vara' : 'Ny återkommande vara'} onStang={onStang}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (namn.trim() !== '' && !saknarEnhet) void onSpara({ id: vara?.id ?? null, namn, mangd, enhet: mangd === null ? null : enhet, kategori, aktiv })
        }}
      >
        <label className="falt">
          <span className="falt-etikett">Vara</span>
          <input className="inmatning" value={namn} placeholder="t.ex. mellanmjölk" onChange={(e) => setNamn(e.target.value)} />
        </label>
        <div className="faltpar">
          <Talfalt etikett="Mängd (valfri)" varde={mangd} decimaler={1} onSpara={setMangd} />
          <label className="falt">
            <span className="falt-etikett">Enhet</span>
            <select className="inmatning" value={enhet ?? ''} onChange={(e) => setEnhet((e.target.value || null) as Enhet | null)}>
              <option value="">–</option>
              {ENHETER.map((e) => (
                <option key={e} value={e}>
                  {e}
                </option>
              ))}
            </select>
          </label>
        </div>
        {saknarEnhet && <p className="felmeddelande">Välj en enhet till mängden.</p>}
        <fieldset className="val">
          <legend className="falt-etikett">Kategori</legend>
          <div className="val-knappar">
            {kategorier.map((k) => (
              <button key={k.id} type="button" className="val-knapp" aria-pressed={kategori === k.id} onClick={() => setKategori(kategori === k.id ? null : k.id)}>
                {k.namn}
              </button>
            ))}
          </div>
        </fieldset>
        <label className="kryss">
          <input type="checkbox" checked={aktiv} onChange={(e) => setAktiv(e.target.checked)} />
          <span>Med på listan varje vecka</span>
        </label>
        <button type="submit" className="knapp knapp-primar knapp-bred" disabled={namn.trim() === '' || saknarEnhet}>
          Spara
        </button>
        {vara && (
          <button type="button" className="knapp knapp-text knapp-bred" onClick={() => void onTaBort(vara.id)}>
            Ta bort
          </button>
        )}
      </form>
    </Blad>
  )
}
