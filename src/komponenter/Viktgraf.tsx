/**
 * Viktgraf som egen SVG. Fyllda punkter = uppmätta vikter, linje = trend.
 * Dagar utan mätning får ingen punkt, och trendlinjen bryts vid längre luckor.
 * Under Insikter: förväntat band (ytan; prognosdelen streckad), målvikt eller stabiliseringsband
 * och små streck för plan- och måländringar.
 */
import { formateraDatum, type Datum } from '../lib/datum'
import { formateraDecimal, formateraVikt } from '../lib/tal'
import type { Trendpunkt, Viktmatning } from '../lib/vikt'
import { trendsegment, xposition, yskala } from './viktgrafSkala'

const BREDD = 340

export interface Grafband {
  datum: Datum
  lag: number
  hog: number
  prognos: boolean
}

export function Viktgraf({
  matningar,
  serie,
  fran,
  till,
  kompakt = false,
  markeringar = [],
  band = [],
  malband = null,
  handelser = [],
}: {
  matningar: readonly Viktmatning[]
  serie: readonly Trendpunkt[]
  fran: Datum
  till: Datum
  kompakt?: boolean
  /** Markerade dagar (sjuk, resa …): diskreta streck under grafen. */
  markeringar?: readonly { fran: Datum; till: Datum }[]
  /** Förväntat band. Punkter efter i dag är prognos. */
  band?: readonly Grafband[]
  /** Målvikt (lag = hog) eller stabiliseringsband. */
  malband?: { lag: number; hog: number } | null
  /** Plan- och måländringar: små lodräta streck överst. */
  handelser?: readonly { datum: Datum; text: string }[]
}) {
  const synliga = matningar.filter((m) => m.datum >= fran && m.datum <= till)
  const synligTrend = serie.filter((p) => p.datum >= fran && p.datum <= till)
  const synligtBand = kompakt ? [] : band.filter((b) => b.datum >= fran && b.datum <= till)
  const skala = yskala(
    [
      ...synliga.map((m) => m.vikt),
      ...synligTrend.map((p) => p.trend),
      ...synligtBand.flatMap((b) => [b.lag, b.hog]),
      ...(malband && !kompakt ? [malband.lag, malband.hog] : []),
    ],
    kompakt ? 1.5 : 2,
  )

  const hojd = kompakt ? 72 : 200
  const vanster = kompakt ? 4 : 40
  const hoger = 8
  const topp = 8
  const botten = kompakt ? 4 : 24
  const x = (datum: Datum) => vanster + xposition(datum, fran, till) * (BREDD - vanster - hoger)
  const y = (kg: number) => (skala ? topp + ((skala.max - kg) / (skala.max - skala.min)) * (hojd - topp - botten) : 0)

  const beskrivning =
    synliga.length === 0
      ? `Inga vägningar ${formateraDatum(fran, 'kort')} – ${formateraDatum(till, 'kort')}.`
      : `Viktgraf ${formateraDatum(fran, 'kort')} – ${formateraDatum(till, 'kort')}: ${synliga.length} vägningar` +
        (synligTrend.length > 0 ? `, trend ${formateraVikt(synligTrend.at(-1)!.trend)} kg.` : '.')

  const synligaMarkeringar = kompakt ? [] : markeringar.filter((m) => m.till >= fran && m.fran <= till)
  const synligaHandelser = kompakt ? [] : handelser.filter((h) => h.datum >= fran && h.datum <= till)
  const bandytor = [synligtBand.filter((b) => !b.prognos), synligtBand.filter((b, i, a) => b.prognos || a[i + 1]?.prognos === true)]
  const senaste = synligTrend.at(-1)
  const ytick: number[] = []
  if (skala && !kompakt) {
    const antal = Math.round((skala.max - skala.min) / skala.steg)
    const hopp = Math.max(1, Math.ceil(antal / 4))
    for (let i = 0; i <= antal; i += hopp) ytick.push(skala.min + i * skala.steg)
  }

  return (
    <svg className="viktgraf" viewBox={`0 0 ${BREDD} ${hojd}`} role="img" aria-label={beskrivning}>
      {ytick.map((v) => (
        <g key={v}>
          <line className="graf-rutnat" x1={vanster} x2={BREDD - hoger} y1={y(v)} y2={y(v)} />
          <text className="graf-text" x={vanster - 6} y={y(v) + 4} textAnchor="end">
            {formateraDecimal(v, skala!.steg < 1 ? 1 : 0)}
          </text>
        </g>
      ))}
      {!kompakt && (
        <>
          <text className="graf-text" x={vanster} y={hojd - 6}>
            {formateraDatum(fran, 'kort').slice(4)}
          </text>
          <text className="graf-text" x={BREDD - hoger} y={hojd - 6} textAnchor="end">
            {formateraDatum(till, 'kort').slice(4)}
          </text>
        </>
      )}
      {skala && malband && !kompakt && (
        <rect
          className={malband.hog - malband.lag < 0.05 ? 'graf-mal graf-mal-linje' : 'graf-mal'}
          x={vanster}
          width={BREDD - hoger - vanster}
          y={y(malband.hog)}
          height={Math.max(1, y(malband.lag) - y(malband.hog))}
        />
      )}
      {skala &&
        bandytor.map((yta, i) =>
          yta.length < 2 ? null : (
            <polygon
              key={i}
              className={i === 0 ? 'graf-band' : 'graf-band graf-band-prognos'}
              points={[...yta.map((b) => `${x(b.datum).toFixed(1)},${y(b.hog).toFixed(1)}`), ...[...yta].reverse().map((b) => `${x(b.datum).toFixed(1)},${y(b.lag).toFixed(1)}`)].join(' ')}
            />
          ),
        )}
      {synligaHandelser.map((h) => (
        <line key={`${h.datum}-${h.text}`} className="graf-handelse" x1={x(h.datum)} x2={x(h.datum)} y1={topp - 4} y2={topp + 6}>
          <title>{h.text}</title>
        </line>
      ))}
      {synligaMarkeringar.map((m) => {
        const x1 = x(m.fran < fran ? fran : m.fran)
        const x2 = x(m.till > till ? till : m.till)
        return <line key={`${m.fran}-${m.till}`} className="graf-markering" x1={x1 - 2} x2={x2 + 2} y1={hojd - botten + 3} y2={hojd - botten + 3} />
      })}
      {skala &&
        trendsegment(synligTrend).map((seg) =>
          seg.length === 1 ? null : (
            <polyline
              key={seg[0]!.datum}
              className="graf-trend"
              points={seg.map((p) => `${x(p.datum).toFixed(1)},${y(p.trend).toFixed(1)}`).join(' ')}
            />
          ),
        )}
      {skala &&
        synliga.map((m) => <circle key={m.datum} className="graf-punkt" cx={x(m.datum)} cy={y(m.vikt)} r={kompakt ? 2.2 : 3} />)}
      {skala && senaste && (
        <>
          <circle className="graf-senaste" cx={x(senaste.datum)} cy={y(senaste.trend)} r={kompakt ? 4 : 5} />
          {!kompakt && (
            <text className="graf-etikett" x={x(senaste.datum) - 8} y={y(senaste.trend) - 14} textAnchor="end">
              {formateraVikt(senaste.trend)}
            </text>
          )}
        </>
      )}
    </svg>
  )
}
