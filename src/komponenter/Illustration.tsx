/**
 * Kategoriillustrationer (designrunda 4): en linje i samma tjocklek överallt och tre varma toner. Färgerna
 * kommer från --ill-* i tokens.css och följer ljust och mörkt läge. Ritade för appen – inga bilder hämtas.
 * Samma former som docs/design/runda4/skisskod/illustrationer.mjs.
 */
import type { ReactNode } from 'react'
import type { Recept } from '../db/typer'
import { SYMBOLBAKGRUND, SYMBOLNAMN, receptsymbol, type Receptsymbol } from '../recept/kategori'

const L = { stroke: 'var(--ill-linje)', strokeWidth: 2.4, strokeLinecap: 'round', strokeLinejoin: 'round' } as const
const T1 = 'var(--ill-1)'
const T2 = 'var(--ill-2)'
const T3 = 'var(--ill-3)'

const FORMER: Record<Receptsymbol, ReactNode> = {
  tacos: (
    <>
      <path d="M8 40a24 20 0 0 1 48 0z" fill={T2} {...L} />
      <path d="M14 38c3-5 7-1 10-5s7 2 10-3 7 3 10 1 6 3 8 3" fill="none" {...L} />
      <circle cx="22" cy="31" r="2.6" fill={T3} {...L} />
      <circle cx="38" cy="29" r="2.6" fill={T1} {...L} />
      <path d="M6 44h52" {...L} />
    </>
  ),
  pizza: (
    <>
      <circle cx="32" cy="33" r="22" fill={T2} {...L} />
      <circle cx="32" cy="33" r="16" fill={T1} {...L} />
      <circle cx="26" cy="28" r="3" fill={T2} {...L} />
      <circle cx="38" cy="31" r="3" fill={T2} {...L} />
      <circle cx="30" cy="40" r="3" fill={T2} {...L} />
      <path d="M32 33L48 18" {...L} />
    </>
  ),
  pasta: (
    <>
      <circle cx="32" cy="36" r="20" fill={T2} {...L} />
      <path d="M18 34c6-6 10 6 16 0s10 6 12 0M20 42c6-6 10 6 16 0s8 4 10 0" fill="none" {...L} />
      <path d="M44 10l-8 22" {...L} />
    </>
  ),
  soppa: (
    <>
      <path d="M8 30h48a24 20 0 0 1-48 0z" fill={T1} {...L} />
      <path d="M6 30h52" {...L} />
      <path d="M24 22c0-4 4-4 4-8M34 22c0-4 4-4 4-8" fill="none" {...L} />
      <path d="M46 30l10-18" {...L} />
      <ellipse cx="57" cy="10" rx="3" ry="4" fill={T2} {...L} transform="rotate(30 57 10)" />
    </>
  ),
  sallad: (
    <>
      <path d="M8 32h48a24 20 0 0 1-48 0z" fill={T2} {...L} />
      <path d="M16 31c0-10 10-12 14-6 2-8 14-8 16 6" fill={T3} {...L} />
      <circle cx="40" cy="27" r="3" fill={T1} {...L} />
    </>
  ),
  gryta: (
    <>
      <path d="M10 28h44v10a14 14 0 0 1-14 14H24a14 14 0 0 1-14-14z" fill={T1} {...L} />
      <path d="M6 28h52" {...L} />
      <path d="M22 28v-4a10 4 0 0 1 20 0v4" fill={T2} {...L} />
      <path d="M32 20v-4" {...L} />
    </>
  ),
  // Gratäng: en oval form ovanifrån med handtag, ett gratinerat lager med bubblor och lite grönt.
  gratang: (
    <>
      <ellipse cx="6.5" cy="34" rx="3.5" ry="5" fill="none" {...L} />
      <ellipse cx="57.5" cy="34" rx="3.5" ry="5" fill="none" {...L} />
      <ellipse cx="32" cy="34" rx="23" ry="16" fill={T1} {...L} />
      <ellipse cx="32" cy="34" rx="17" ry="11" fill={T2} {...L} />
      <circle cx="25" cy="31" r="2.2" fill={T1} {...L} />
      <circle cx="35" cy="38" r="2.2" fill={T1} {...L} />
      <circle cx="40" cy="30" r="2.4" fill={T3} {...L} />
      <circle cx="27" cy="39" r="2.4" fill={T3} {...L} />
    </>
  ),
  ugn: (
    <>
      <rect x="10" y="22" width="44" height="22" rx="7" fill={T1} {...L} />
      <rect x="4" y="27" width="8" height="8" rx="3" fill="none" {...L} />
      <rect x="52" y="27" width="8" height="8" rx="3" fill="none" {...L} />
      <path d="M16 29c4-3 8 3 12 0s8 3 12 0 6 2 8 0" fill="none" {...L} />
    </>
  ),
  frukost: (
    <>
      <path d="M8 30h48a24 22 0 0 1-48 0z" fill={T2} {...L} />
      <circle cx="24" cy="26" r="4" fill={T1} {...L} />
      <circle cx="34" cy="24" r="4" fill={T1} {...L} />
      <circle cx="43" cy="27" r="3.5" fill={T3} {...L} />
    </>
  ),
  ovrigt: (
    <>
      <circle cx="32" cy="34" r="18" fill={T2} {...L} />
      <circle cx="32" cy="34" r="11" fill="none" {...L} strokeDasharray="2 4" />
      <path d="M8 18v10a4 4 0 0 0 8 0V18M12 18v34M54 18c-5 3-6 9-6 15h6v19" fill="none" {...L} />
    </>
  ),
}

/** Bara illustrationen, utan bakgrund. Dekor: namnet står alltid i text bredvid eller i etiketten. */
export function Illustration({ symbol, className = 'illustration' }: { symbol: Receptsymbol; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      {FORMER[symbol] ?? FORMER.ovrigt}
    </svg>
  )
}

/** Illustrationen mitt på kategorins dämpade bakgrund. Fyller sin behållare. */
export function Illustrationsyta({ symbol, etikett }: { symbol: Receptsymbol; etikett?: string }) {
  return (
    <span className={`illustrationsyta ill-bg-${SYMBOLBAKGRUND[symbol]}`} role={etikett ? 'img' : undefined} aria-label={etikett}>
      <Illustration symbol={symbol} />
    </span>
  )
}

type Bildrecept = Pick<Recept, 'namn' | 'taggar' | 'tillagningssatt' | 'kategori'>

/**
 * Receptets bild: fotot, annars kategorins illustration på kategorins bakgrund (designrunda 4).
 * form: '4:3' i listor, på kort, i kokläget och på Laga-raden; 'sidhuvud' (8:3) för ett recept utan foto.
 */
export function Receptbild({
  recept,
  bild,
  form = '4:3',
  className = '',
}: {
  recept: Bildrecept
  bild: string | null | undefined
  form?: '4:3' | 'sidhuvud'
  className?: string
}) {
  const klass = `receptbild-ram${form === 'sidhuvud' ? ' receptbild-sidhuvud' : ''} ${className}`.trim()
  if (bild) {
    return (
      <span className={klass}>
        <img className="foto" src={bild} alt="" loading="lazy" decoding="async" />
      </span>
    )
  }
  const symbol = receptsymbol(recept)
  return (
    <span className={klass}>
      <Illustrationsyta symbol={symbol} etikett={SYMBOLNAMN[symbol]} />
    </span>
  )
}
