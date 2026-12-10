/**
 * Blad för en måltidsplats: välja innehåll, byta, flytta, ta bort, bekräfta och ”Åt något annat”.
 * Används i Vecka, Idag och efter morgonregistreringen.
 */
import { useState } from 'react'
import { gaTill } from '../../app/navigering'
import type { Maltidsinnehall, Maltidstyp, Profil } from '../../db/typer'
import { Blad } from '../../komponenter/Blad'
import { formateraDatum, laggTillDagar, veckansMandag, type Datum } from '../../lib/datum'
import { tolkaDecimal } from '../../lib/tal'
import { saknarNaring } from '../../plan/naring'
import type { Arbetskopia, Planlage } from '../../plan/andringar'
import {
  MALTIDSNAMN,
  MALTIDSTYPER,
  atNagotAnnat,
  bekraftaMaltid,
  flyttaMaltid,
  ledigaPortioner,
  maltidPa,
  matsalsinnehall,
  sattInnehall,
  taBortMaltid,
  type Avsteg,
  type Plats,
} from '../../plan/maltider'
import { maltidsnamn, nyttId } from './stod'
import { IkonPil, IkonVanster } from '../../komponenter/Ikoner'

type Kor = (text: string, andring: (kopia: Arbetskopia) => string | null | void) => Promise<string | null>

export function Maltidsblad({
  lage,
  profil,
  idag,
  plats,
  avsteg = false,
  kor,
  onStang,
  onNyTillagning,
}: {
  lage: Planlage
  profil: Profil | null | undefined
  idag: Datum
  plats: Plats
  /** Öppna direkt i läget ”Åt något annat”. */
  avsteg?: boolean
  kor: Kor
  onStang: () => void
  onNyTillagning?: (plats: Plats) => void
}) {
  const maltid = maltidPa(lage, plats)
  const [vy, setVy] = useState<'meny' | 'val' | 'avsteg' | 'flytta'>(avsteg ? 'avsteg' : maltid ? 'meny' : 'val')
  const rubrik = `${MALTIDSNAMN[plats.typ]} · ${formateraDatum(plats.datum, 'kort')}`

  async function gor(text: string, andring: (k: Arbetskopia) => string | null | void) {
    const fel = await kor(text, andring)
    if (!fel) onStang()
  }

  const valt = (innehall: Maltidsinnehall | 'ej_aten') => {
    if (vy === 'avsteg') {
      void gor('Ändrat', (k) => void atNagotAnnat(k, plats, innehall as Avsteg, nyttId))
    } else if (innehall !== 'ej_aten') {
      void gor(maltid ? 'Bytt' : 'Planerat', (k) => void sattInnehall(k, plats, innehall, nyttId))
    }
  }

  if (vy === 'meny' && maltid) {
    const portion = maltid.innehall.sort === 'portion' ? lage.portioner.find((p) => maltid.innehall.sort === 'portion' && p.id === maltid.innehall.portionId) : undefined
    const tillagning = portion && lage.tillagningar.find((t) => t.id === portion.tillagningId)
    return (
      <Blad rubrik={rubrik} onStang={onStang}>
        <p className="blad-text">
          {maltidsnamn(maltid, lage)}
          <br />
          <span className="svag">
            {maltid.status === 'genomford' ? 'Äten' : maltid.status === 'ej_aten' ? 'Åts inte' : 'Planerad'}
            {maltid.planerat && ` · planerat: ${maltidsnamn({ innehall: maltid.planerat }, lage)}`}
          </span>
        </p>
        <ul className="meny-lista">
          {tillagning && (
            <li>
              <button type="button" onClick={() => gaTill('recept', tillagning.receptId)}>
                <span>Öppna receptet</span>
              </button>
            </li>
          )}
          {maltid.status === 'planerad' && plats.datum <= idag && (
            <li>
              <button type="button" onClick={() => void gor('Markerad som äten', (k) => bekraftaMaltid(k, maltid.id, idag))}>
                <span>Åt som planerat</span>
              </button>
            </li>
          )}
          {plats.datum <= idag && (
            <li>
              <button type="button" onClick={() => setVy('avsteg')}>
                <span>
                  Åt något annat
                  <small>Matsal, ute, standardmåltid, okänt eller åts inte</small>
                </span>
              </button>
            </li>
          )}
          <li>
            <button type="button" onClick={() => setVy('val')}>
              <span>Byt</span>
            </button>
          </li>
          <li>
            <button type="button" onClick={() => setVy('flytta')}>
              <span>
                Flytta
                <small>Till en upptagen plats byter måltiderna plats</small>
              </span>
            </button>
          </li>
          <li>
            <button type="button" onClick={() => void gor('Borttagen', (k) => taBortMaltid(k, maltid.id))}>
              <span>Ta bort</span>
            </button>
          </li>
        </ul>
      </Blad>
    )
  }

  if (vy === 'flytta' && maltid) {
    return (
      <Blad rubrik={`Flytta ${MALTIDSNAMN[plats.typ].toLocaleLowerCase('sv')}`} onStang={onStang}>
        <Flyttval
          lage={lage}
          fran={plats}
          onValj={(till) => void gor('Flyttad', (k) => flyttaMaltid(k, maltid.id, till))}
        />
      </Blad>
    )
  }

  return (
    <Blad rubrik={vy === 'avsteg' ? `Åt något annat · ${MALTIDSNAMN[plats.typ].toLocaleLowerCase('sv')}` : rubrik} onStang={onStang}>
      {vy === 'avsteg' && maltid && (
        <p className="blad-text svag">Planerat: {maltidsnamn({ innehall: maltid.planerat ?? maltid.innehall }, lage)}</p>
      )}
      <Innehallsval
        lage={lage}
        profil={profil}
        typ={plats.typ}
        avsteg={vy === 'avsteg'}
        onValj={valt}
        onNyTillagning={vy !== 'avsteg' && onNyTillagning ? () => onNyTillagning(plats) : undefined}
      />
    </Blad>
  )
}

function Flyttval({ lage, fran, onValj }: { lage: Planlage; fran: Plats; onValj: (till: Plats) => void }) {
  const mandag = veckansMandag(fran.datum)
  const [vecka, setVecka] = useState(mandag)
  const [typ, setTyp] = useState<Maltidstyp>(fran.typ)
  const dagar = Array.from({ length: 7 }, (_, i) => laggTillDagar(vecka, i))
  return (
    <>
      <fieldset className="val" style={{ marginTop: 12 }}>
        <legend className="falt-etikett">Måltid</legend>
        <div className="val-knappar">
          {MALTIDSTYPER.map((t) => (
            <button key={t} type="button" className="val-knapp" aria-pressed={typ === t} onClick={() => setTyp(t)}>
              {MALTIDSNAMN[t]}
            </button>
          ))}
        </div>
      </fieldset>
      <div className="listinfo">
        <button type="button" className="knapp knapp-text" onClick={() => setVecka(laggTillDagar(vecka, -7))}>
          <IkonVanster /> Förra veckan
        </button>
        <button type="button" className="knapp knapp-text" onClick={() => setVecka(laggTillDagar(vecka, 7))}>
          Nästa vecka <IkonPil />
        </button>
      </div>
      <ul className="meny-lista">
        {dagar.map((d) => {
          const dar = maltidPa(lage, { datum: d, typ })
          const samma = d === fran.datum && typ === fran.typ
          return (
            <li key={d}>
              <button type="button" disabled={samma} onClick={() => onValj({ datum: d, typ })}>
                <span>
                  {formateraDatum(d, 'lang')}
                  <small>{samma ? 'Här ligger den nu' : dar ? `Byter plats med ${maltidsnamn(dar, lage)}` : 'Ledig'}</small>
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </>
  )
}

/** Valen för en måltid: portion, standardmåltid, matsal, ute, okänt (och ”åts inte” vid avsteg). */
export function Innehallsval({
  lage,
  profil,
  typ,
  avsteg,
  onValj,
  onNyTillagning,
}: {
  lage: Planlage
  profil: Profil | null | undefined
  typ: Maltidstyp
  avsteg: boolean
  onValj: (innehall: Maltidsinnehall | 'ej_aten') => void
  onNyTillagning?: () => void
}) {
  const [beskrivning, setBeskrivning] = useState('')
  const [uteKcal, setUteKcal] = useState('')
  const [visaUte, setVisaUte] = useState(false)
  const text = beskrivning.trim() === '' ? null : beskrivning.trim()

  // Lediga portioner, en rad per rätt och plats.
  const tillagningar = new Map(lage.tillagningar.map((t) => [t.id, t]))
  const grupper = new Map<string, { portionId: string; namn: string; plats: 'kyl' | 'frys'; antal: number; kommande: boolean }>()
  for (const p of ledigaPortioner(lage)) {
    const t = tillagningar.get(p.tillagningId)
    if (!t) continue
    const nyckel = `${t.id}-${p.plats}`
    const g = grupper.get(nyckel)
    if (g) g.antal++
    else grupper.set(nyckel, { portionId: p.id, namn: t.receptNamn, plats: p.plats, antal: 1, kommande: p.status === 'kommande' })
  }
  const standard = lage.standardmaltider
    .filter((s) => !s.arkiverad)
    .sort((a, b) => (a.typ === typ ? 0 : 1) - (b.typ === typ ? 0 : 1) || a.namn.localeCompare(b.namn, 'sv'))
  const uteVarde = tolkaDecimal(uteKcal)

  return (
    <>
      {grupper.size > 0 && (
        <>
          <h3 className="falt-etikett" style={{ marginTop: 12 }}>
            Portion
          </h3>
          <ul className="meny-lista">
            {[...grupper.values()].map((g) => (
              <li key={`${g.portionId}`}>
                <button type="button" onClick={() => onValj({ sort: 'portion', portionId: g.portionId })}>
                  <span>
                    {g.namn}
                    <small>
                      {g.plats === 'frys' ? 'Frysen' : 'Kylen'} · {g.antal} {g.antal === 1 ? 'portion' : 'portioner'}
                      {g.kommande && ', inte lagad än'}
                    </small>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
      {onNyTillagning && (
        <ul className="meny-lista">
          <li>
            <button type="button" onClick={onNyTillagning}>
              <span>
                Laga ett recept
                <small>Ny tillagning med portioner till flera måltider</small>
              </span>
            </button>
          </li>
        </ul>
      )}

      {standard.length > 0 && (
        <>
          <h3 className="falt-etikett" style={{ marginTop: 16 }}>
            Standardmåltid
          </h3>
          <div className="val-knappar">
            {standard.map((s) => (
              <button key={s.id} type="button" className="val-knapp" onClick={() => onValj({ sort: 'standard', standardmaltidId: s.id, naring: null })}>
                {s.namn}
                {saknarNaring(s.naring) && <span className="varningstext"> · näring saknas</span>}
              </button>
            ))}
          </div>
        </>
      )}

      <h3 className="falt-etikett" style={{ marginTop: 16 }}>
        Matsal
      </h3>
      <div className="val-knappar">
        {(['latt', 'normal', 'stor'] as const).map((s) => (
          <button key={s} type="button" className="val-knapp" onClick={() => onValj(matsalsinnehall(profil ?? undefined, s, text))}>
            {s === 'latt' ? 'Lätt' : s === 'normal' ? 'Normal' : 'Stor'}
          </button>
        ))}
      </div>
      <label className="falt" style={{ marginTop: 8 }}>
        <span className="falt-hjalp">Kort beskrivning, valfritt (för matsal och ute)</span>
        <input className="inmatning" value={beskrivning} placeholder="t.ex. kycklinggryta med ris" onChange={(e) => setBeskrivning(e.target.value)} autoComplete="off" />
      </label>

      <div className="val-knappar" style={{ marginTop: 8 }}>
        <button type="button" className="val-knapp" aria-pressed={visaUte} onClick={() => setVisaUte(!visaUte)}>
          Äts ute
        </button>
        <button type="button" className="val-knapp" onClick={() => onValj({ sort: 'okant' })}>
          Okänt
        </button>
        {avsteg && (
          <button type="button" className="val-knapp" onClick={() => onValj('ej_aten')}>
            Åts inte
          </button>
        )}
      </div>
      {visaUte && (
        <div className="faltpar" style={{ marginTop: 12 }}>
          <label className="falt">
            <span className="falt-etikett">kcal, ungefär (valfritt)</span>
            <input className="inmatning siffror" inputMode="decimal" value={uteKcal} onChange={(e) => setUteKcal(e.target.value)} />
            {!uteVarde.ok && <span className="felmeddelande">Skriv ett tal eller lämna tomt.</span>}
          </label>
          <button
            type="button"
            className="knapp knapp-primar"
            disabled={!uteVarde.ok}
            onClick={() => uteVarde.ok && onValj({ sort: 'ute', beskrivning: text, kcal: uteVarde.varde === null ? null : Math.round(uteVarde.varde) })}
          >
            Spara
          </button>
        </div>
      )}
      <p className="falt-hjalp" style={{ marginTop: 16 }}>
        Matsal och ute räknas som grova uppskattningar. Okänt räknas som saknad näring, aldrig som noll.
      </p>
    </>
  )
}
