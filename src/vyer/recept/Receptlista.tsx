/**
 * Recept-fliken (designrunda 4, del 2): sökfältet och Filter, genvägar, favoriter, kategorier och alla recept.
 * Hundratals recept filtreras i minnet. Med sökning eller filter visas bara träffarna.
 */
import { useCallback, useDeferredValue, useEffect, useLayoutEffect, useMemo, useState, type ReactNode } from 'react'
import { useFraga } from '../../app/hooks'
import { hashForVy } from '../../app/navigering'
import { lasMeta, sattMeta, type StadigDatabas } from '../../db/databas'
import { taBortExempelrecept } from '../../db/recept'
import type { Recept, Receptkategori } from '../../db/typer'
import { Avsnitt, Lank } from '../../komponenter/Byggstenar'
import { Blad } from '../../komponenter/Blad'
import { Ikon, IkonBild, IkonBock, IkonFilter, IkonHjarta, IkonPlus, IkonRecept, IkonSok, IkonStang } from '../../komponenter/Ikoner'
import { Illustration, Receptbild } from '../../komponenter/Illustration'
import { Kvitto } from '../../komponenter/Kvitto'
import { Tomt } from '../../komponenter/Tomt'
import { GENVAGAR, genvagAktiv, vaxlaGenvag } from '../../recept/genvagar'
import { KATEGORINAMN, SYMBOLBAKGRUND, kategorierMedRecept, symbolForKategori } from '../../recept/kategori'
import {
  SORTERINGAR,
  TOMT_FILTER,
  aktivaFilter,
  antalFilter,
  antalMerFilter,
  filtreraRecept,
  sorteraRecept,
  taggarIBiblioteket,
  type Receptfilter,
  type Sortering,
} from '../../recept/lista'
import { NARINGSSTATUSAR } from '../../recept/import'
import { NARINGSSTATUSNAMN, provlagat } from '../../recept/status'
import { allaTaggar, taggnamn } from '../../recept/taggar'
import { Exempelmarkering, Receptfakta } from './delar'
import { KopieraInstruktion } from './KopieraInstruktion'

const META_SORTERING = 'receptsortering'
/** Favoritkorten: högst en rad, sedan Visa alla favoriter. */
const FAVORITKORT = 2

/** Filter och scroll överlever att man öppnar ett recept och går tillbaka. */
let sparatFilter: Receptfilter = TOMT_FILTER
let sparadScroll = 0

type Ark = 'filter' | 'taggar' | 'meny' | null

export function Receptlista({ db }: { db: StadigDatabas }) {
  const recept = useFraga(useCallback(() => db.recept.toArray(), [db]))
  const miniatyrer = useFraga(useCallback(() => db.receptminiatyr.toArray(), [db]))
  const lagadeTillagningar = useFraga(useCallback(() => db.tillagning.where('status').equals('lagad').toArray(), [db]))
  const [filter, setFilterState] = useState<Receptfilter>(sparatFilter)
  const [sortering, setSortering] = useState<Sortering>('namn')
  const [ark, setArk] = useState<Ark>(null)
  const [kvitto, setKvitto] = useState<string | null>(null)
  const sok = useDeferredValue(filter.sok)
  const stangKvitto = useCallback(() => setKvitto(null), [])
  const stangArk = useCallback(() => setArk(null), [])
  const tillFilterarket = useCallback(() => setArk('filter'), [])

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
  const kategorier = useMemo(() => kategorierMedRecept(recept ?? []), [recept])
  const lagade = useMemo(() => provlagat(lagadeTillagningar ?? []), [lagadeTillagningar])
  const visade = useMemo(
    () => sorteraRecept(filtreraRecept(recept ?? [], { ...filter, sok }, medBild, lagade), sortering),
    [recept, filter, sok, medBild, lagade, sortering],
  )

  if (!laddat) return null

  const aktiva = recept.filter((r) => !r.arkiverad)
  const exempel = aktiva.filter((r) => r.arExempel).length
  const valda = aktivaFilter(filter)
  const harFilter = filter.sok.trim() !== '' || valda.length > 0
  const favoriter = sorteraRecept(
    aktiva.filter((r) => r.favorit),
    sortering,
  )
  const sorteringstext = SORTERINGAR.find((s) => s.varde === sortering)?.text ?? ''
  const totalt = filter.arkiverade ? recept.length - aktiva.length : aktiva.length

  async function valjSortering(s: Sortering) {
    setSortering(s)
    await sattMeta(db, META_SORTERING, s)
  }

  async function taBortExempel() {
    const antal = await taBortExempelrecept(db)
    setKvitto(antal === 1 ? 'Exempelreceptet är borttaget.' : `${antal} exempelrecept är borttagna.`)
  }

  return (
    <main className="sida receptbladdring">
      <header className="sidhuvud">
        <div>
          <h1>Recept</h1>
          <p className="underrubrik siffror">{aktiva.length === 1 ? '1 recept' : `${aktiva.length} recept`}</p>
        </div>
        <button type="button" className="ikonknapp" onClick={() => setArk('meny')}>
          <IkonPlus etikett="Lägg till eller importera" />
        </button>
      </header>

      {aktiva.length === 0 && !filter.arkiverade ? (
        <>
          <Tomt rubrik="Inga recept än" ikon="recept">
            Klistra in recept från din AI-coach, eller skriv ett eget.
          </Tomt>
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
          <div className="sokrad">
            <div className="sokfalt">
              <IkonSok />
              <input
                className="inmatning"
                type="search"
                enterKeyHint="search"
                placeholder="Sök recept eller ingrediens"
                aria-label="Sök recept"
                value={filter.sok}
                onChange={(e) => setFilter({ ...filter, sok: e.target.value })}
              />
            </div>
            <button
              type="button"
              className="knapp knapp-tonal filterknapp"
              onClick={tillFilterarket}
              aria-label={valda.length > 0 ? `Filter, ${valda.length} valda` : 'Filter'}
            >
              <IkonFilter /> Filter
              {valda.length > 0 && <span className="filterknapp-antal siffror">{valda.length}</span>}
            </button>
          </div>

          <div className="genvagar" role="group" aria-label="Genvägar">
            {GENVAGAR.map((g) => {
              const pa = genvagAktiv(filter, g.id)
              return (
                <button key={g.id} type="button" className="chip genvag" aria-pressed={pa} onClick={() => setFilter(vaxlaGenvag(filter, g.id))}>
                  {g.text}
                </button>
              )
            })}
          </div>

          {valda.length > 0 && (
            <div className="aktiva-filter" role="group" aria-label="Valda filter">
              {valda.map((c) => (
                <button key={c.nyckel} type="button" className="chip aktivt-filter" aria-label={`Ta bort filtret ${c.text}`} onClick={() => setFilter(c.utan)}>
                  {c.text}
                  <IkonStang />
                </button>
              ))}
              <button type="button" className="knapp knapp-text" onClick={() => setFilter({ ...TOMT_FILTER, sok: filter.sok })}>
                Rensa
              </button>
            </div>
          )}

          {exempel > 0 && !harFilter && (
            <div className="ruta ruta-info exempelruta">
              <p>Exempelrecepten visar hur appen fungerar. Näringen är uppskattad.</p>
              <button type="button" className="knapp knapp-text" style={{ marginLeft: -12 }} onClick={() => void taBortExempel()}>
                Ta bort exempelrecepten
              </button>
            </div>
          )}

          {!harFilter && favoriter.length > 0 && (
            <Avsnitt
              id="favoriter"
              titel="Favoriter"
              antal={favoriter.length}
            >
              <ul className="favoritkort">
                {favoriter.slice(0, FAVORITKORT).map((r) => (
                  <li key={r.id}>
                    <a className="receptkort" href={hashForVy('recept', r.id)}>
                      <Receptbild recept={r} bild={bilder.get(r.id)} />
                      <span className="receptkort-namn">
                        {r.namn}
                        <Exempelmarkering recept={r} />
                      </span>
                      <Receptfakta recept={r} betyg={false} className="receptkort-fakta" />
                    </a>
                  </li>
                ))}
              </ul>
              {favoriter.length > FAVORITKORT && (
                <div className="favoriter-visa-alla">
                  <Lank onClick={() => setFilter({ ...filter, favoriter: true })} ikon="pil">
                    Visa alla favoriter
                  </Lank>
                </div>
              )}
            </Avsnitt>
          )}

          {!harFilter && kategorier.length > 0 && (
            <Avsnitt id="kategorier" titel="Kategorier">
              <ul className="kategorirutnat">
                {kategorier.map(({ kategori, antal }) => (
                  <li key={kategori}>
                    <button
                      type="button"
                      className="kategoriknapp"
                      aria-label={`${KATEGORINAMN[kategori]}, ${antal} recept`}
                      onClick={() => setFilter({ ...filter, kategorier: [kategori] })}
                    >
                      <Kategoricirkel kategori={kategori} />
                      <span className="kategoriknapp-namn" aria-hidden="true">
                        {KATEGORINAMN[kategori]}
                      </span>
                      <span className="kategoriknapp-antal siffror" aria-hidden="true">
                        {antal}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </Avsnitt>
          )}

          <Avsnitt
            id="alla"
            titel={harFilter ? (filter.arkiverade ? 'Arkiverade' : 'Träffar') : 'Alla recept'}
            antal={harFilter ? `${visade.length} av ${totalt}` : visade.length}
            hoger={<Lank onClick={tillFilterarket}>{sorteringstext}</Lank>}
          >
            {visade.length === 0 ? (
              <div className="tomt">
                <h2>Inga recept matchar</h2>
                <p>
                  <button type="button" className="knapp knapp-text" onClick={() => setFilter(TOMT_FILTER)}>
                    Rensa sökning och filter
                  </button>
                </p>
              </div>
            ) : (
              <ul className="lista receptlista">
                {visade.map((r) => (
                  <li key={r.id}>
                    <Receptrad recept={r} bild={bilder.get(r.id)} sortering={sortering} />
                  </li>
                ))}
              </ul>
            )}
          </Avsnitt>
        </>
      )}

      {ark === 'filter' && (
        <Filterblad
          filter={filter}
          sortering={sortering}
          onFilter={setFilter}
          onSortering={(s) => void valjSortering(s)}
          onTaggar={() => setArk('taggar')}
          onStang={stangArk}
          antal={visade.length}
          kategorier={kategorier}
        />
      )}
      {ark === 'taggar' && <Taggark filter={filter} onFilter={setFilter} taggar={allaTaggar(ibiblioteket)} onKlar={tillFilterarket} />}
      {ark === 'meny' && <Receptmeny onStang={stangArk} />}
      {kvitto && <Kvitto text={kvitto} onKlar={stangKvitto} />}
    </main>
  )
}

/** Kategorins illustration i en cirkel på kategorins bakgrund. */
function Kategoricirkel({ kategori, liten = false }: { kategori: Receptkategori; liten?: boolean }) {
  const symbol = symbolForKategori(kategori)
  return (
    <span className={`kategoricirkel ill-bg-${SYMBOLBAKGRUND[symbol]}${liten ? ' kategoricirkel-liten' : ''}`} aria-hidden="true">
      <Illustration symbol={symbol} />
    </span>
  )
}

function Receptrad({ recept: r, bild, sortering }: { recept: Recept; bild: string | undefined; sortering: Sortering }) {
  const { kcal, protein } = r.naringPerPortion
  return (
    <a className="receptrad" href={hashForVy('recept', r.id)}>
      <Receptbild recept={r} bild={bild} />
      <span className="receptrad-text">
        <span className="receptrad-namn">
          {r.namn}
          <Exempelmarkering recept={r} />
        </span>
        <Receptfakta recept={r} className="receptrad-fakta" />
        {sortering === 'proteintathet' && kcal && protein !== null && (
          <span className="receptrad-fakta">≈ {Math.round((protein / kcal) * 100)} g protein per 100 kcal</span>
        )}
      </span>
      {r.favorit && (
        <span className="favoritmarkering">
          <IkonHjarta fylld etikett="Favorit" />
        </span>
      )}
    </a>
  )
}

const TIDER = [15, 30, 45, 60] as const
const PROTEIN = [20, 30, 40] as const
const KCAL = [400, 500, 600, 700] as const
const KOLHYDRATER = [10, 20, 40] as const
const BETYG = [3, 4, 5] as const

/** Ett val i filterarket: bock och accentnyans när det är valt, så att valet syns utan färg. */
function Filterchip({ vald, onClick, children }: { vald: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" className="chip filterchip" aria-pressed={vald} onClick={onClick}>
      {vald && <IkonBock />}
      {children}
    </button>
  )
}

function Filtergrupp({ titel, hoger, children }: { titel: string; hoger?: string; children: ReactNode }) {
  return (
    <fieldset className="filtergrupp">
      <legend className="filtergrupp-titel">
        {titel}
        {hoger && <span className="svag"> · {hoger}</span>}
      </legend>
      <div className="filterchips">{children}</div>
    </fieldset>
  )
}

function Filterval<T extends number>({
  titel,
  varden,
  text,
  varde,
  onAndra,
}: {
  titel: string
  varden: readonly T[]
  text: (v: T) => string
  varde: number | null
  onAndra: (v: T | null) => void
}) {
  return (
    <Filtergrupp titel={titel}>
      {varden.map((v) => (
        <Filterchip key={v} vald={varde === v} onClick={() => onAndra(varde === v ? null : v)}>
          {text(v)}
        </Filterchip>
      ))}
    </Filtergrupp>
  )
}

function Filterblad({
  filter,
  sortering,
  onFilter,
  onSortering,
  onTaggar,
  onStang,
  antal,
  kategorier,
}: {
  filter: Receptfilter
  sortering: Sortering
  onFilter: (f: Receptfilter) => void
  onSortering: (s: Sortering) => void
  onTaggar: () => void
  onStang: () => void
  antal: number
  kategorier: { kategori: Receptkategori; antal: number }[]
}) {
  const vaxlaKategori = (k: Receptkategori) =>
    onFilter({ ...filter, kategorier: filter.kategorier.includes(k) ? filter.kategorier.filter((x) => x !== k) : [...filter.kategorier, k] })
  const mer = antalMerFilter(filter)
  const taggtext = filter.taggar.length > 0 ? filter.taggar.map(taggnamn).join(', ') : 'Ingen vald'
  return (
    <Blad rubrik="Filter och sortering" onStang={onStang}>
      <div className="filterark">
        <Filtergrupp titel="Sortera">
          {SORTERINGAR.map((s) => (
            <Filterchip key={s.varde} vald={sortering === s.varde} onClick={() => onSortering(s.varde)}>
              {s.text}
            </Filterchip>
          ))}
        </Filtergrupp>
        {kategorier.length > 0 && (
          <Filtergrupp titel="Kategori" hoger="flera går att välja">
            {kategorier.map(({ kategori }) => (
              <Filterchip key={kategori} vald={filter.kategorier.includes(kategori)} onClick={() => vaxlaKategori(kategori)}>
                {!filter.kategorier.includes(kategori) && <Kategoricirkel kategori={kategori} liten />}
                {KATEGORINAMN[kategori]}
              </Filterchip>
            ))}
          </Filtergrupp>
        )}
        <Filterval titel="Tid" varden={TIDER} text={(v) => `Högst ${v} min`} varde={filter.maxTid} onAndra={(v) => onFilter({ ...filter, maxTid: v })} />
        <Filterval
          titel="Protein per portion"
          varden={PROTEIN}
          text={(v) => `Minst ${v} g`}
          varde={filter.minProtein}
          onAndra={(v) => onFilter({ ...filter, minProtein: v })}
        />
        <Filterval titel="Kcal per portion" varden={KCAL} text={(v) => `Högst ${v}`} varde={filter.maxKcal} onAndra={(v) => onFilter({ ...filter, maxKcal: v })} />
        <Filterval
          titel="Betyg"
          varden={BETYG}
          text={(v) => (v === 5 ? '5 ★' : `Minst ${v} ★`)}
          varde={filter.minBetyg}
          onAndra={(v) => onFilter({ ...filter, minBetyg: v })}
        />
        <button type="button" className="filterrad" onClick={onTaggar}>
          <span className="filterrad-text">
            Taggar
            <small>{taggtext}</small>
          </span>
          <Ikon namn="pil" />
        </button>
        <details className="filtermer">
          <summary className="filterrad">
            <span className="filterrad-text">
              Mer
              <small>{mer > 0 ? (mer === 1 ? '1 valt' : `${mer} valda`) : 'Näringsstatus, kolhydrater, bild och arkiverade'}</small>
            </span>
            <Ikon namn="nerat" />
          </summary>
          <Filtergrupp titel="Näringsstatus">
            {NARINGSSTATUSAR.map((v) => (
              <Filterchip key={v} vald={filter.naringsstatus === v} onClick={() => onFilter({ ...filter, naringsstatus: filter.naringsstatus === v ? null : v })}>
                {NARINGSSTATUSNAMN[v]}
              </Filterchip>
            ))}
            <Filterchip vald={filter.provlagade} onClick={() => onFilter({ ...filter, provlagade: !filter.provlagade })}>
              Provlagade
            </Filterchip>
          </Filtergrupp>
          <p className="falt-hjalp">All näring i recept är en uppskattning (≈). Statusen säger hur säker den är.</p>
          <Filterval
            titel="Kolhydrater per portion"
            varden={KOLHYDRATER}
            text={(v) => `Högst ${v} g`}
            varde={filter.maxKolhydrater}
            onAndra={(v) => onFilter({ ...filter, maxKolhydrater: v })}
          />
          <Filtergrupp titel="Bild">
            {(
              [
                ['med', 'Med bild'],
                ['utan', 'Utan bild'],
              ] as const
            ).map(([v, t]) => (
              <Filterchip key={v} vald={filter.bild === v} onClick={() => onFilter({ ...filter, bild: filter.bild === v ? 'alla' : v })}>
                {t}
              </Filterchip>
            ))}
          </Filtergrupp>
          <Filtergrupp titel="Arkiv">
            <Filterchip vald={filter.arkiverade} onClick={() => onFilter({ ...filter, arkiverade: !filter.arkiverade })}>
              Visa arkiverade i stället
            </Filterchip>
          </Filtergrupp>
        </details>
        <p className="falt-hjalp">Recept där värdet saknas visas inte när du filtrerar på det, och hamnar sist när du sorterar på det.</p>
      </div>
      <div className="blad-fot filterark-fot">
        <button type="button" className="knapp knapp-text" onClick={() => onFilter({ ...TOMT_FILTER, sok: filter.sok })} disabled={antalFilter(filter) === 0}>
          Rensa
        </button>
        <button type="button" className="knapp knapp-primar" onClick={onStang}>
          Visa {antal} recept
        </button>
      </div>
    </Blad>
  )
}

/** Taggarna i ett eget ark (ett ark i taget). Listans taggar först, sedan egna. Klar går tillbaka till filterarket. */
function Taggark({
  filter,
  onFilter,
  taggar,
  onKlar,
}: {
  filter: Receptfilter
  onFilter: (f: Receptfilter) => void
  taggar: { tagg: string; antal: number; forslag: boolean }[]
  onKlar: () => void
}) {
  const vaxla = (tagg: string) =>
    onFilter({ ...filter, taggar: filter.taggar.includes(tagg) ? filter.taggar.filter((t) => t !== tagg) : [...filter.taggar, tagg] })
  const egna = taggar.filter((t) => !t.forslag)
  const chips = (lista: typeof taggar) =>
    lista.map((t) => (
      <Filterchip key={t.tagg} vald={filter.taggar.includes(t.tagg)} onClick={() => vaxla(t.tagg)}>
        {taggnamn(t.tagg)} <span className="siffror svag">{t.antal}</span>
      </Filterchip>
    ))
  return (
    <Blad rubrik="Taggar" onStang={onKlar}>
      <div className="filterark">
        <Filtergrupp titel="Taggar">{chips(taggar.filter((t) => t.forslag))}</Filtergrupp>
        {egna.length > 0 && <Filtergrupp titel="Egna taggar">{chips(egna)}</Filtergrupp>}
        <p className="falt-hjalp">Receptet måste ha alla valda taggar. Taggarna skriver du på receptet.</p>
      </div>
      <div className="blad-fot">
        <button type="button" className="knapp knapp-primar knapp-bred" onClick={onKlar}>
          Klar
        </button>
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
