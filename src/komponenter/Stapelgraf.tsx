/**
 * Enkel stapelgraf (egen SVG) för värden per vecka, t.ex. snitt steg per dag. Neutral datafärg,
 * en streckad linje för ett eventuellt mål. Ett saknat värde ritas som en tom plats med ”–”, aldrig som 0.
 * Ofullständiga veckor (få dagar med data) ritas i dämpad ton.
 */
export interface Stapel {
  etikett: string
  varde: number | null
  ofullstandig?: boolean
  /** Den aktuella veckan: ritas mörkare än de andra. */
  aktuell?: boolean
  /** Text för skärmläsare, t.ex. ”vecka 2: 7 500 steg per dag, 5 av 7 dagar”. */
  beskrivning: string
}

const BREDD = 320
const HOJD = 120
const FOT = 18

/** Övre gräns för skalan: lite luft ovanför största värdet eller målet, avrundat till ett jämnt tal. */
export function skalmax(varden: readonly (number | null)[], mal: number | null): number {
  const storst = Math.max(0, ...varden.filter((v): v is number => v !== null), mal ?? 0)
  if (storst === 0) return 1
  const steg = 10 ** Math.floor(Math.log10(storst)) / 2
  return Math.ceil((storst * 1.1) / steg) * steg
}

export function Stapelgraf({ staplar, mal, malText, rubrik }: { staplar: readonly Stapel[]; mal: number | null; malText?: string; rubrik: string }) {
  const max = skalmax(
    staplar.map((s) => s.varde),
    mal,
  )
  const ytaHojd = HOJD - FOT
  const y = (v: number) => ytaHojd - (v / max) * (ytaHojd - 4)
  const plats = BREDD / Math.max(staplar.length, 1)
  const bredd = Math.min(28, plats * 0.6)
  return (
    <figure className="stapelfigur">
      <svg className={`stapelgraf${staplar.some((s) => s.aktuell) ? ' stapelgraf-markerad' : ''}`} viewBox={`0 0 ${BREDD} ${HOJD}`} role="img" aria-label={rubrik}>
        {staplar.map((s, i) => {
          const x = i * plats + (plats - bredd) / 2
          return (
            <g key={i}>
              <title>{s.beskrivning}</title>
              {s.varde !== null ? (
                <rect className={`stapel${s.ofullstandig ? ' stapel-ofullstandig' : ''}${s.aktuell ? ' stapel-aktuell' : ''}`} x={x} y={y(s.varde)} width={bredd} height={ytaHojd - y(s.varde)} rx={4} />
              ) : (
                <text x={x + bredd / 2} y={ytaHojd - 4} textAnchor="middle">
                  –
                </text>
              )}
              <text x={x + bredd / 2} y={HOJD - 4} textAnchor="middle">
                {s.etikett}
              </text>
            </g>
          )
        })}
        {mal !== null && <line className="malband" x1={0} x2={BREDD} y1={y(mal)} y2={y(mal)} />}
      </svg>
      {mal !== null && malText && <figcaption className="graf-fot">{malText}</figcaption>}
    </figure>
  )
}
