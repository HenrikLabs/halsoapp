/**
 * Planera en tillagning: recept → dag → portioner → fördelning → Godkänn. Cirka fem tryck.
 * Förslaget: middag samma dag, sedan lunch på dagar med rester hemifrån och middag, så länge kylen
 * räcker. Resten i frysen.
 */
import { useCallback, useMemo, useState } from 'react'
import { useFraga } from '../../app/hooks'
import type { StadigDatabas } from '../../db/databas'
import type { Profil, Recept } from '../../db/typer'
import { Blad } from '../../komponenter/Blad'
import { formateraDatum, laggTillDagar, veckodag, type Datum } from '../../lib/datum'
import type { Arbetskopia, Planlage } from '../../plan/andringar'
import { MALTIDSNAMN, maltidPa, type Plats, type Veckomall } from '../../plan/maltider'
import { matcharSok, sokform } from '../../recept/sok'
import { foreslaFordelning, planeraTillagning } from '../../plan/tillagning'
import { maltidsnamn, nyttId, usePortionsminne, useVeckomall } from './stod'
import { IkonVanster } from '../../komponenter/Ikoner'

type Kor = (text: string, andring: (kopia: Arbetskopia) => string | null | void) => Promise<string | null>

export function Tillagningsblad({
  db,
  lage,
  profil,
  idag,
  startdatum,
  startplats,
  receptId,
  portioner,
  kor,
  onStang,
}: {
  db: StadigDatabas
  lage: Planlage
  profil: Profil | null | undefined
  idag: Datum
  startdatum: Datum
  /** Måltiden som valdes i veckan, om någon. Den första portionen hamnar där. */
  startplats?: Plats
  receptId?: string
  /** Antalet portioner som valts på receptsidan (P1). Annars receptets eget antal. */
  portioner?: number
  kor: Kor
  onStang: () => void
}) {
  const recept = useFraga(useCallback(() => db.recept.toArray(), [db]))
  const mall = useVeckomall(db)
  const minne = usePortionsminne(db)
  const [valt, setValt] = useState<Recept | null>(null)
  const forvalt = receptId ? recept?.find((r) => r.id === receptId) : undefined
  const aktuellt = valt ?? forvalt ?? null

  if (!recept || !mall || !minne) return null
  if (!aktuellt) {
    return (
      <Blad rubrik="Laga ett recept" onStang={onStang}>
        <Receptval recept={recept} onValj={setValt} />
      </Blad>
    )
  }
  return (
    <Blad rubrik={aktuellt.namn} onStang={onStang}>
      <Fordelningsval
        key={aktuellt.id}
        recept={aktuellt}
        startportioner={aktuellt.id === receptId ? portioner : undefined}
        lage={lage}
        kylDagar={profil?.kylHallbarhetDagar ?? 3}
        mall={mall}
        idag={idag}
        startdatum={startplats?.datum ?? startdatum}
        startplats={startplats}
        onTillbaka={receptId ? undefined : () => setValt(null)}
        onGodkann={async (datum, portioner, maltider, frys) => {
          const fel = await kor(`${aktuellt.namn} planerad`, (k) => {
            planeraTillagning(k, aktuellt, datum, portioner, { maltider, frys }, nyttId, minne)
          })
          if (!fel) onStang()
        }}
      />
    </Blad>
  )
}

function Receptval({ recept, onValj }: { recept: Recept[]; onValj: (r: Recept) => void }) {
  const [sok, setSok] = useState('')
  const lista = useMemo(() => {
    const aktiva = recept.filter((r) => !r.arkiverad)
    const traffar = sok.trim() === '' ? aktiva : aktiva.filter((r) => matcharSok(` ${sokform(`${r.namn} ${r.taggar.join(' ')}`)} `, sok))
    return traffar.sort((a, b) => Number(b.favorit) - Number(a.favorit) || a.namn.localeCompare(b.namn, 'sv'))
  }, [recept, sok])
  return (
    <>
      <input
        className="inmatning"
        type="search"
        placeholder="Sök recept"
        aria-label="Sök recept"
        value={sok}
        onChange={(e) => setSok(e.target.value)}
        style={{ marginTop: 12 }}
      />
      {lista.length === 0 ? (
        <p className="brodtext">Inga recept matchar.</p>
      ) : (
        <ul className="meny-lista">
          {lista.map((r) => (
            <li key={r.id}>
              <button type="button" onClick={() => onValj(r)}>
                <span>
                  {r.favorit ? '♥ ' : ''}
                  {r.namn}
                  <small>{r.portioner} portioner</small>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

function Fordelningsval({
  recept,
  startportioner,
  lage,
  kylDagar,
  mall,
  idag,
  startdatum,
  startplats,
  onTillbaka,
  onGodkann,
}: {
  recept: Recept
  startportioner?: number
  lage: Planlage
  kylDagar: number
  mall: Veckomall
  idag: Datum
  startdatum: Datum
  startplats?: Plats
  onTillbaka?: () => void
  onGodkann: (datum: Datum, portioner: number, maltider: Plats[], frys: number) => Promise<void>
}) {
  const [datum, setDatum] = useState(startdatum < idag ? idag : startdatum)
  const [portioner, setPortioner] = useState(() =>
    startportioner !== undefined && startportioner >= 1 && startportioner <= 50 ? Math.round(startportioner) : recept.portioner,
  )
  const forslag = useCallback(
    (d: Datum, antal: number) => {
      const f = foreslaFordelning(lage, d, antal, kylDagar, mall)
      if (startplats && startplats.datum === d && !f.maltider.some((m) => m.typ === startplats.typ && m.datum === startplats.datum)) {
        const maltider = [startplats, ...f.maltider].slice(0, antal)
        return { maltider, frys: Math.max(0, antal - maltider.length) }
      }
      return f
    },
    [lage, kylDagar, mall, startplats],
  )
  const [maltider, setMaltider] = useState<Plats[]>(() => forslag(datum, portioner).maltider)
  const [frys, setFrys] = useState(() => forslag(datum, portioner).frys)
  const [sparar, setSparar] = useState(false)

  const valjDatum = (d: Datum) => {
    setDatum(d)
    const f = forslag(d, portioner)
    setMaltider(f.maltider)
    setFrys(f.frys)
  }
  const valjPortioner = (n: number) => {
    const antal = Math.max(1, Math.min(50, n))
    setPortioner(antal)
    const f = forslag(datum, antal)
    setMaltider(f.maltider)
    setFrys(f.frys)
  }
  const kyl = portioner - maltider.length - frys

  const dagar = Array.from({ length: 7 }, (_, i) => laggTillDagar(datum, i))
  const dagarFram = Array.from({ length: 14 }, (_, i) => laggTillDagar(idag, i))
  const ordning = (p: Plats) => `${p.datum}${p.typ === 'lunch' ? 1 : 2}`
  const ar = (p: Plats) => maltider.some((m) => m.datum === p.datum && m.typ === p.typ)
  // Platser att välja: middag varje dag, och lunch på dagar med rester hemifrån (inte matsalsdagar).
  const platser: Plats[] = dagar.flatMap((d) => {
    const lunch = { datum: d, typ: 'lunch' as const }
    const resterDag = d !== datum && mall.resterDagar.includes(veckodag(d)) && !mall.matsalDagar.includes(veckodag(d))
    return [...(resterDag || ar(lunch) ? [lunch] : []), { datum: d, typ: 'middag' as const }]
  })

  function vaxla(p: Plats) {
    const sortera = (l: Plats[]) => l.sort((a, b) => ordning(a).localeCompare(ordning(b)))
    if (ar(p)) {
      setMaltider(maltider.filter((m) => !(m.datum === p.datum && m.typ === p.typ)))
    } else if (maltider.length + frys < portioner) {
      setMaltider(sortera([...maltider, p]))
    } else if (frys > 0) {
      setFrys(frys - 1)
      setMaltider(sortera([...maltider, p]))
    }
  }

  return (
    <>
      {onTillbaka && (
        <button type="button" className="knapp knapp-text" style={{ marginLeft: -12 }} onClick={onTillbaka}>
          <IkonVanster /> Annat recept
        </button>
      )}
      <fieldset className="val" style={{ marginTop: 8 }}>
        <legend className="falt-etikett">Laga</legend>
        <div className="chips">
          {dagarFram.map((d) => (
            <button key={d} type="button" className="chip" aria-pressed={datum === d} onClick={() => valjDatum(d)}>
              {d === idag ? 'i dag' : formateraDatum(d, 'kort')}
            </button>
          ))}
        </div>
        {datum > laggTillDagar(idag, 13) && <span className="falt-hjalp">{formateraDatum(datum, 'lang')}</span>}
      </fieldset>

      <fieldset className="val">
        <legend className="falt-etikett">Portioner</legend>
        <div className="stegare">
          <button type="button" className="val-knapp" aria-label="Färre portioner" onClick={() => valjPortioner(portioner - 1)}>
            −
          </button>
          <span className="stortal siffror">{portioner}</span>
          <button type="button" className="val-knapp" aria-label="Fler portioner" onClick={() => valjPortioner(portioner + 1)}>
            +
          </button>
        </div>
        {portioner !== recept.portioner && <span className="falt-hjalp">Receptet är för {recept.portioner}. Ingredienserna räknas om.</span>}
      </fieldset>

      <fieldset className="val">
        <legend className="falt-etikett">Måltider</legend>
        <ul className="lista">
          {platser.map((p) => {
            const dar = maltidPa(lage, p)
            return (
              <li key={`${p.datum}-${p.typ}`}>
                <label className="kryss" style={{ margin: 0, color: 'var(--text)' }}>
                  <input type="checkbox" checked={ar(p)} onChange={() => vaxla(p)} />
                  <span>
                    {formateraDatum(p.datum, 'lang')}
                    {p.typ !== 'middag' && `, ${MALTIDSNAMN[p.typ].toLowerCase()}`}
                    {dar && <span className="svag"> · ersätter {maltidsnamn(dar, lage)}</span>}
                  </span>
                </label>
              </li>
            )
          })}
        </ul>
        {maltider.some((m) => !platser.some((p) => p.datum === m.datum && p.typ === m.typ)) && (
          <span className="falt-hjalp">
            Även{' '}
            {maltider
              .filter((m) => !platser.some((p) => p.datum === m.datum && p.typ === m.typ))
              .map((m) => `${MALTIDSNAMN[m.typ].toLowerCase()} ${formateraDatum(m.datum, 'kort')}`)
              .join(', ')}
          </span>
        )}
        {mall.resterDagar.length === 0 && <span className="falt-hjalp">Lunch med rester föreslås på de dagar du väljer under Inställningar → Mat.</span>}
      </fieldset>

      <fieldset className="val">
        <legend className="falt-etikett">Fryses direkt</legend>
        <div className="stegare">
          <button type="button" className="val-knapp" aria-label="Färre i frysen" disabled={frys === 0} onClick={() => setFrys(frys - 1)}>
            −
          </button>
          <span className="stortal siffror">{frys}</span>
          <button type="button" className="val-knapp" aria-label="Fler i frysen" disabled={kyl <= 0} onClick={() => setFrys(frys + 1)}>
            +
          </button>
        </div>
        <span className="falt-hjalp">
          {maltider.length} till måltider · {frys} i frysen · {kyl} {kyl === 1 ? 'rest' : 'rester'} i kylen
        </span>
      </fieldset>

      <div className="blad-fot">
        <button
          type="button"
          className="knapp knapp-primar knapp-bred"
          disabled={sparar}
          onClick={async () => {
            setSparar(true)
            await onGodkann(datum, portioner, maltider, frys)
            setSparar(false)
          }}
        >
          Godkänn
        </button>
      </div>
    </>
  )
}
