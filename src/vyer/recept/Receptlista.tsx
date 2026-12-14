/** Recept-fliken: sök, snabbfilter, filter och sortering. Hundratals recept filtreras i minnet. */
import { useCallback, useDeferredValue, useEffect, useLayoutEffect, useMemo, useState } from 'react'
import { useFraga } from '../../app/hooks'
import { hashForVy } from '../../app/navigering'
import { lasMeta, sattMeta, type StadigDatabas } from '../../db/databas'
import { taBortExempelrecept } from '../../db/recept'
import type { Recept } from '../../db/typer'
import { Blad } from '../../komponenter/Blad'
import { IkonBild, IkonFilter, IkonHjarta, IkonPlus, IkonRecept, IkonSok, IkonStjarna } from '../../komponenter/Ikoner'
import { Kvitto } from '../../komponenter/Kvitto'
import { Tomt } from '../../komponenter/Tomt'
import {
  SORTERINGAR,
  TOMT_FILTER,
  antalFilter,
  filtreraRecept,
  sorteraRecept,
  taggarIBiblioteket,
  type Receptfilter,
  type Sortering,
} from '../../recept/lista'
import { NARINGSSTATUSAR } from '../../recept/import'
import { NARINGSSTATUSNAMN, provlagat } from '../../recept/status'
import { allaTaggar } from '../../recept/taggar'
import { Exempelmarkering, Miniatyr, faktatext } from './delar'
import { KopieraInstruktion } from './KopieraInstruktion'

const META_SORTERING = 'receptsortering'

/** Filter och scroll överlever att man öppnar ett recept och går tillbaka. */
let sparatFilter: Receptfilter = TOMT_FILTER
let sparadScroll = 0

export function Receptlista({ db }: { db: StadigDatabas }) {
  const recept = useFraga(useCallback(() => db.recept.toArray(), [db]))
  const miniatyrer = useFraga(useCallback(() => db.receptminiatyr.toArray(), [db]))
  const lagadeTillagningar = useFraga(useCallback(() => db.tillagning.where('status').equals('lagad').toArray(), [db]))
  const [filter, setFilterState] = useState<Receptfilter>(sparatFilter)
  const [sortering, setSortering] = useState<Sortering>('namn')
  const [visaFilter, setVisaFilter] = useState(false)
  const [visaMeny, setVisaMeny] = useState(false)
  const [kvitto, setKvitto] = useState<string | null>(null)
  const sok = useDeferredValue(filter.sok)
  const stangKvitto = useCallback(() => setKvitto(null), [])

  const setFilter = useCallback((f: Receptfilter) => {
    sparatFilter = f
    setFilterState(f)
  }, [])

  useEffect(() => {
    void lasMeta<Sortering>(db, META_SORTERING).then((s) => s && SORTERINGAR.some((x) => x.varde === s) && setSortering(s))
  }, [db])

  const laddat = recept !== undefined && miniatyrer !== undefined
  useLayoutEffect(() => {
    if (!laddat) return
    window.scrollTo(0, sparadScroll)
    return () => {
      sparadScroll = window.scrollY
    }
  }, [laddat])

  const bilder = useMemo(() => new Map((miniatyrer ?? []).map((m) => [m.receptId, m.bild])), [miniatyrer])
  const medBild = useMemo(() => new Set(bilder.keys()), [bilder])
  const ibiblioteket = useMemo(() => taggarIBiblioteket(recept ?? []), [recept])
  const taggar = ibiblioteket.slice(0, 15)
  const lagade = useMemo(() => provlagat(lagadeTillagningar ?? []), [lagadeTillagningar])
  const visade = useMemo(
    () => sorteraRecept(filtreraRecept(recept ?? [], { ...filter, sok }, medBild, lagade), sortering),
    [recept, filter, sok, medBild, lagade, sortering],
  )

  if (!laddat) return null

  const aktiva = recept.filter((r) => !r.arkiverad)
  const exempel = aktiva.filter((r) => r.arExempel).length
  const harFilter = filter.sok.trim() !== '' || filter.favoriter || filter.snabbt || antalFilter(filter) > 0

  function vaxlaTagg(tagg: string) {
    setFilter({ ...filter, taggar: filter.taggar.includes(tagg) ? filter.taggar.filter((t) => t !== tagg) : [...filter.taggar, tagg] })
  }

  async function valjSortering(s: Sortering) {
    setSortering(s)
    await sattMeta(db, META_SORTERING, s)
  }

  async function taBortExempel() {
    const antal = await taBortExempelrecept(db)
    setKvitto(antal === 1 ? 'Exempelreceptet är borttaget.' : `${antal} exempelrecept är borttagna.`)
  }

  return (
    <main className="sida">
      <header className="sidhuvud">
        <div>
          <h1>Recept</h1>
          <p className="underrubrik siffror">{aktiva.length === 1 ? '1 recept' : `${aktiva.length} recept`}</p>
        </div>
        <button type="button" className="ikonknapp" onClick={() => setVisaMeny(true)}>
          <IkonPlus etikett="Lägg till eller importera" />
        </button>
      </header>

      {aktiva.length === 0 && !filter.arkiverade ? (
        <>
          <Tomt rubrik="Inga recept än" ikon="recept">Klistra in recept från din AI-coach, eller skriv ett eget.</Tomt>
          <div className="knapprad">
            <a className="knapp knapp-primar" href={hashForVy('importera')}>
              Importera recept
            </a>
            <a className="knapp" href={hashForVy('recept', 'ny')}>
              Nytt recept
            </a>
          </div>
        </>
      ) : (
        <>
          <div className="sokfalt">
            <IkonSok />
            <input
              className="inmatning"
              type="search"
              enterKeyHint="search"
              placeholder="Sök namn, ingrediens eller tagg"
              aria-label="Sök recept"
              value={filter.sok}
              onChange={(e) => setFilter({ ...filter, sok: e.target.value })}
            />
          </div>

          <div className="chips" role="group" aria-label="Snabbfilter">
            <button type="button" className="chip" aria-pressed={antalFilter(filter) > 0} onClick={() => setVisaFilter(true)}>
              <IkonFilter /> Filter{antalFilter(filter) > 0 ? ` (${antalFilter(filter)})` : ''}
            </button>
            <button type="button" className="chip" aria-pressed={filter.favoriter} onClick={() => setFilter({ ...filter, favoriter: !filter.favoriter })}>
              Favoriter
            </button>
            <button type="button" className="chip" aria-pressed={filter.snabbt} onClick={() => setFilter({ ...filter, snabbt: !filter.snabbt })}>
              Snabbt
            </button>
            {taggar
              .filter((t) => t.tagg !== 'snabbt')
              .map((t) => (
                <button key={t.tagg} type="button" className="chip" aria-pressed={filter.taggar.includes(t.tagg)} onClick={() => vaxlaTagg(t.tagg)}>
                  {t.tagg}
                </button>
              ))}
          </div>

          <div className="listinfo">
            <span className="siffror">
              {harFilter ? `${visade.length} av ${filter.arkiverade ? recept.length - aktiva.length : aktiva.length}` : ''}
              {filter.arkiverade && ' arkiverade'}
            </span>
            <button type="button" className="knapp knapp-text" onClick={() => setVisaFilter(true)}>
              {SORTERINGAR.find((s) => s.varde === sortering)?.text}
            </button>
          </div>

          {exempel > 0 && !harFilter && (
            <div className="ruta ruta-info" style={{ marginBottom: 8 }}>
              <p>Exempelrecepten visar hur appen fungerar. Näringen är uppskattad.</p>
              <button type="button" className="knapp knapp-text" style={{ marginLeft: -12 }} onClick={() => void taBortExempel()}>
                Ta bort exempelrecepten
              </button>
            </div>
          )}

          {visade.length === 0 ? (
            <div className="tomt">
              <h2>Inga recept matchar</h2>
              <p>
                <button type="button" className="knapp knapp-text" onClick={() => setFilter(TOMT_FILTER)}>
                  Rensa filter
                </button>
              </p>
            </div>
          ) : (
            <ul className="lista">
              {visade.map((r) => (
                <li key={r.id}>
                  <Receptrad recept={r} bild={bilder.get(r.id)} sortering={sortering} />
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      {visaFilter && (
        <Filterblad
          filter={filter}
          sortering={sortering}
          onFilter={setFilter}
          onSortering={(s) => void valjSortering(s)}
          onStang={() => setVisaFilter(false)}
          antal={visade.length}
          taggar={allaTaggar(ibiblioteket)}
        />
      )}
      {visaMeny && <Receptmeny onStang={() => setVisaMeny(false)} />}
      {kvitto && <Kvitto text={kvitto} onKlar={stangKvitto} />}
    </main>
  )
}

function Receptrad({ recept: r, bild, sortering }: { recept: Recept; bild: string | undefined; sortering: Sortering }) {
  return (
    <a className="receptrad" href={hashForVy('recept', r.id)}>
      <Miniatyr recept={r} bild={bild} />
      <span>
        <span className="receptrad-namn">
          {r.namn}
          <Exempelmarkering recept={r} />
        </span>
        <span className="receptrad-fakta">{faktatext(r)}</span>
      </span>
      <span className="receptrad-hoger">
        {r.favorit && (
          <span className="favoritmarkering">
            <IkonHjarta fylld etikett="Favorit" />
          </span>
        )}
        {r.betyg !== null && (
          <span aria-label={`Betyg ${r.betyg} av 5`} style={{ display: 'inline-flex', alignItems: 'center', gap: 2 }}>
            <IkonStjarna fylld />
            {r.betyg}
          </span>
        )}
        {sortering === 'proteintathet' && r.naringPerPortion.kcal && r.naringPerPortion.protein !== null && (
          <span>{Math.round((r.naringPerPortion.protein / r.naringPerPortion.kcal) * 100)} g/100 kcal</span>
        )}
      </span>
    </a>
  )
}

const TIDER = [15, 30, 45, 60] as const
const PROTEIN = [20, 30, 40] as const
const KCAL = [400, 500, 600, 700] as const
const KOLHYDRATER = [10, 20, 40] as const
const BETYG = [3, 4, 5] as const

function Filterval<T extends number>({
  etikett,
  varden,
  text,
  varde,
  onAndra,
}: {
  etikett: string
  varden: readonly T[]
  text: (v: T) => string
  varde: number | null
  onAndra: (v: T | null) => void
}) {
  return (
    <fieldset className="val">
      <legend className="falt-etikett">{etikett}</legend>
      <div className="val-knappar">
        {varden.map((v) => (
          <button key={v} type="button" className="val-knapp" aria-pressed={varde === v} onClick={() => onAndra(varde === v ? null : v)}>
            {text(v)}
          </button>
        ))}
      </div>
    </fieldset>
  )
}

function Filterblad({
  filter,
  sortering,
  onFilter,
  onSortering,
  onStang,
  antal,
  taggar,
}: {
  filter: Receptfilter
  sortering: Sortering
  onFilter: (f: Receptfilter) => void
  onSortering: (s: Sortering) => void
  onStang: () => void
  antal: number
  taggar: { tagg: string; antal: number; forslag: boolean }[]
}) {
  const vaxla = (tagg: string) =>
    onFilter({ ...filter, taggar: filter.taggar.includes(tagg) ? filter.taggar.filter((t) => t !== tagg) : [...filter.taggar, tagg] })
  return (
    <Blad rubrik="Filter och sortering" onStang={onStang}>
      <fieldset className="val" style={{ marginTop: 16 }}>
        <legend className="falt-etikett">Sortera</legend>
        <div className="val-knappar">
          {SORTERINGAR.map((s) => (
            <button key={s.varde} type="button" className="val-knapp" aria-pressed={sortering === s.varde} onClick={() => onSortering(s.varde)}>
              {s.text}
            </button>
          ))}
        </div>
        <span className="falt-hjalp">Recept där värdet saknas hamnar sist.</span>
      </fieldset>
      <Filterval etikett="Tid högst" varden={TIDER} text={(v) => `${v} min`} varde={filter.maxTid} onAndra={(v) => onFilter({ ...filter, maxTid: v })} />
      <Filterval etikett="Protein minst, per portion" varden={PROTEIN} text={(v) => `${v} g`} varde={filter.minProtein} onAndra={(v) => onFilter({ ...filter, minProtein: v })} />
      <Filterval etikett="Energi högst, per portion" varden={KCAL} text={(v) => `${v} kcal`} varde={filter.maxKcal} onAndra={(v) => onFilter({ ...filter, maxKcal: v })} />
      <Filterval etikett="Kolhydrater högst, per portion" varden={KOLHYDRATER} text={(v) => `${v} g`} varde={filter.maxKolhydrater} onAndra={(v) => onFilter({ ...filter, maxKolhydrater: v })} />
      <Filterval etikett="Betyg minst" varden={BETYG} text={(v) => `${v} ★`} varde={filter.minBetyg} onAndra={(v) => onFilter({ ...filter, minBetyg: v })} />
      <fieldset className="val">
        <legend className="falt-etikett">Näringsstatus</legend>
        <div className="val-knappar">
          {NARINGSSTATUSAR.map((v) => (
            <button
              key={v}
              type="button"
              className="val-knapp"
              aria-pressed={filter.naringsstatus === v}
              onClick={() => onFilter({ ...filter, naringsstatus: filter.naringsstatus === v ? null : v })}
            >
              {NARINGSSTATUSNAMN[v]}
            </button>
          ))}
          <button type="button" className="val-knapp" aria-pressed={filter.provlagade} onClick={() => onFilter({ ...filter, provlagade: !filter.provlagade })}>
            Provlagade
          </button>
        </div>
        <span className="falt-hjalp">All näring i recept är en uppskattning (≈). Statusen säger hur säker den är.</span>
      </fieldset>
      <fieldset className="val">
        <legend className="falt-etikett">Taggar</legend>
        <div className="val-knappar">
          {taggar.map((t) => (
            <button key={t.tagg} type="button" className="val-knapp" aria-pressed={filter.taggar.includes(t.tagg)} onClick={() => vaxla(t.tagg)}>
              {t.tagg} <span className="siffror svag">{t.antal}</span>
            </button>
          ))}
        </div>
        <span className="falt-hjalp">Receptet måste ha alla valda taggar. Egna taggar skriver du på receptet.</span>
      </fieldset>
      <fieldset className="val">
        <legend className="falt-etikett">Bild</legend>
        <div className="val-knappar">
          {(
            [
              ['alla', 'Alla'],
              ['med', 'Med bild'],
              ['utan', 'Utan bild'],
            ] as const
          ).map(([v, t]) => (
            <button key={v} type="button" className="val-knapp" aria-pressed={filter.bild === v} onClick={() => onFilter({ ...filter, bild: v })}>
              {t}
            </button>
          ))}
        </div>
      </fieldset>
      <label className="kryss" style={{ margin: 0 }}>
        <input type="checkbox" checked={filter.arkiverade} onChange={(e) => onFilter({ ...filter, arkiverade: e.target.checked })} />
        Visa arkiverade recept i stället
      </label>
      <p className="falt-hjalp">Recept där värdet saknas visas inte när du filtrerar på det.</p>
      <div className="blad-fot">
        <div className="knapprad" style={{ marginTop: 0 }}>
          <button type="button" className="knapp knapp-primar" onClick={onStang}>
            Visa {antal} recept
          </button>
          <button type="button" className="knapp knapp-text" onClick={() => onFilter({ ...TOMT_FILTER, sok: filter.sok })}>
            Rensa filter
          </button>
        </div>
      </div>
    </Blad>
  )
}

function Receptmeny({ onStang }: { onStang: () => void }) {
  return (
    <Blad rubrik="Recept" onStang={onStang}>
      <ul className="meny-lista">
        <li>
          <a href={hashForVy('importera')} onClick={onStang}>
            <IkonRecept />
            <span>
              Importera recept
              <small>Klistra in från AI-coachen eller välj filer</small>
            </span>
          </a>
        </li>
        <li>
          <a href={hashForVy('recept', 'ny')} onClick={onStang}>
            <IkonPlus />
            <span>Nytt recept</span>
          </a>
        </li>
        <li>
          <a href={hashForVy('recept', 'bilder')} onClick={onStang}>
            <IkonBild />
            <span>
              Lägg till bilder
              <small>Välj flera bilder – de matchas mot recepten via filnamnet</small>
            </span>
          </a>
        </li>
        <li>
          <KopieraInstruktion variant="meny" />
        </li>
      </ul>
      <p className="falt-hjalp" style={{ marginTop: 12 }}>
        Recept och bilder sparas bara i telefonen. Appen hämtar ingenting från internet.
      </p>
    </Blad>
  )
}
