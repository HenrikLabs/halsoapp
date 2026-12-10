/**
 * Ikoner: Material Symbols Rounded som följer med appen (se ikondata.ts). 24 × 24, konturform som standard
 * och fylld form för aktivt läge. En ikon utan etikett är dold för skärmläsare; en ikonknapp utan text
 * måste få en etikett.
 */
import type { Passtyp } from '../db/typer'
import type { Receptsymbol } from '../recept/kategori'
import { IKONDATA, type Ikonnamn } from './ikondata'

export function Ikon({ namn, fylld = false, etikett }: { namn: Ikonnamn; fylld?: boolean; etikett?: string }) {
  return (
    <svg
      className="ikon"
      viewBox="0 -960 960 960"
      width="24"
      height="24"
      aria-hidden={etikett ? undefined : true}
      role={etikett ? 'img' : undefined}
      aria-label={etikett}
    >
      <path d={fylld ? IKONDATA[namn].f : IKONDATA[namn].o} />
    </svg>
  )
}

type Fylld = { fylld?: boolean }
type Etikett = { etikett?: string }

export const IkonIdag = ({ fylld }: Fylld) => <Ikon namn="idag" fylld={fylld} />
export const IkonVecka = ({ fylld }: Fylld) => <Ikon namn="vecka" fylld={fylld} />
export const IkonHandla = ({ fylld }: Fylld) => <Ikon namn="handla" fylld={fylld} />
export const IkonRecept = ({ fylld }: Fylld) => <Ikon namn="recept" fylld={fylld} />
export const IkonUtveckling = ({ fylld }: Fylld) => <Ikon namn="utveckling" fylld={fylld} />
export const IkonInstallningar = ({ etikett }: Etikett) => <Ikon namn="installningar" etikett={etikett} />
export const IkonTillbaka = () => <Ikon namn="tillbaka" />
export const IkonStang = ({ etikett }: Etikett) => <Ikon namn="stang" etikett={etikett} />
export const IkonPil = () => <Ikon namn="pil" />
export const IkonVanster = () => <Ikon namn="vanster" />
export const IkonPlus = ({ etikett }: Etikett) => <Ikon namn="plus" etikett={etikett} />
export const IkonMinus = ({ etikett }: Etikett) => <Ikon namn="minus" etikett={etikett} />
export const IkonSok = () => <Ikon namn="sok" />
export const IkonFilter = () => <Ikon namn="filter" />
export const IkonHjarta = ({ fylld, etikett }: Fylld & Etikett) => <Ikon namn="hjarta" fylld={fylld} etikett={etikett} />
export const IkonStjarna = ({ fylld }: Fylld) => <Ikon namn="stjarna" fylld={fylld} />
export const IkonBild = () => <Ikon namn="bild" />
export const IkonBock = () => <Ikon namn="bock" />
export const IkonMeny = ({ etikett }: Etikett) => <Ikon namn="meny" etikett={etikett} />

export const IkonSteg = () => <Ikon namn="steg" />

/* Symboler för passtyperna. */
export function IkonPasstyp({ typ }: { typ: Passtyp }) {
  return <Ikon namn={typ} />
}

/* Symboler för recept utan bild, en per kategori (se src/recept/kategori.ts). */
export function IkonReceptsymbol({ symbol }: { symbol: Receptsymbol }) {
  return <Ikon namn={symbol} />
}
