/** Enkla linjeikoner (24 × 24). Ritade för appen, inga externa ikonbibliotek. */
import type { ReactNode } from 'react'
import type { Receptsymbol } from '../recept/kategori'

function Ikon({ children, etikett }: { children: ReactNode; etikett?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="24"
      height="24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden={etikett ? undefined : true}
      role={etikett ? 'img' : undefined}
      aria-label={etikett}
    >
      {children}
    </svg>
  )
}

export const IkonIdag = () => (
  <Ikon>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4" />
  </Ikon>
)

export const IkonVecka = () => (
  <Ikon>
    <rect x="3.5" y="5" width="17" height="15" rx="2" />
    <path d="M3.5 10h17M8 3v4M16 3v4" />
  </Ikon>
)

export const IkonHandla = () => (
  <Ikon>
    <path d="M5 8h14l-1.2 11.2a1 1 0 0 1-1 .8H7.2a1 1 0 0 1-1-.8L5 8Z" />
    <path d="M9 10V7a3 3 0 0 1 6 0v3" />
  </Ikon>
)

export const IkonRecept = () => (
  <Ikon>
    <path d="M5 4.5h10.5a2 2 0 0 1 2 2V20H7a2 2 0 0 1-2-2V4.5Z" />
    <path d="M5 18a2 2 0 0 1 2-2h10.5M9 8.5h5M9 11.5h5" />
  </Ikon>
)

export const IkonUtveckling = () => (
  <Ikon>
    <path d="M4 19h16" />
    <path d="M5 15.5 9.5 11l3 3L19 7.5" />
  </Ikon>
)

export const IkonInstallningar = ({ etikett }: { etikett?: string }) => (
  <Ikon etikett={etikett}>
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z" />
  </Ikon>
)

export const IkonTillbaka = () => (
  <Ikon>
    <path d="m15 18-6-6 6-6" />
  </Ikon>
)

export const IkonStang = ({ etikett }: { etikett?: string }) => (
  <Ikon etikett={etikett}>
    <path d="M6 6l12 12M18 6 6 18" />
  </Ikon>
)

export const IkonPil = () => (
  <Ikon>
    <path d="m9 6 6 6-6 6" />
  </Ikon>
)

export const IkonPlus = ({ etikett }: { etikett?: string }) => (
  <Ikon etikett={etikett}>
    <path d="M12 5v14M5 12h14" />
  </Ikon>
)

export const IkonSok = () => (
  <Ikon>
    <circle cx="11" cy="11" r="6.5" />
    <path d="m16 16 4 4" />
  </Ikon>
)

export const IkonFilter = () => (
  <Ikon>
    <path d="M4 7h10M18 7h2M4 17h4M12 17h8" />
    <circle cx="16" cy="7" r="2" />
    <circle cx="10" cy="17" r="2" />
  </Ikon>
)

export const IkonHjarta = ({ fylld, etikett }: { fylld?: boolean; etikett?: string }) => (
  <Ikon etikett={etikett}>
    <path
      d="M12 20s-7.5-4.4-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.6-7.5 10-7.5 10Z"
      fill={fylld ? 'currentColor' : 'none'}
    />
  </Ikon>
)

export const IkonStjarna = ({ fylld }: { fylld?: boolean }) => (
  <Ikon>
    <path
      d="m12 3.8 2.5 5.1 5.6.8-4 4 .9 5.6-5-2.7-5 2.7.9-5.6-4-4 5.6-.8L12 3.8Z"
      fill={fylld ? 'currentColor' : 'none'}
    />
  </Ikon>
)

export const IkonBild = () => (
  <Ikon>
    <rect x="3.5" y="5" width="17" height="14" rx="2" />
    <circle cx="9" cy="10" r="1.6" />
    <path d="m4 17 5-4.5 4 3.5 3-2.5 4 3.5" />
  </Ikon>
)

/* Symboler för recept utan bild, en per kategori (se src/recept/kategori.ts). */

export function IkonReceptsymbol({ symbol }: { symbol: Receptsymbol }) {
  switch (symbol) {
    case 'ugn':
      return (
        <Ikon>
          <path d="M4 11h16v4.5a3.5 3.5 0 0 1-3.5 3.5h-9A3.5 3.5 0 0 1 4 15.5V11Z" />
          <path d="M2 12h2M20 12h2M9 4.5c-.8.9.8 1.9 0 3M13 4.5c-.8.9.8 1.9 0 3" />
        </Ikon>
      )
    case 'gryta':
      return (
        <Ikon>
          <path d="M5 10h14v5.5a3.5 3.5 0 0 1-3.5 3.5h-7A3.5 3.5 0 0 1 5 15.5V10Z" />
          <path d="M3 10h18M2.5 13H5M19 13h2.5M10 7h4M12 7V5.5" />
        </Ikon>
      )
    case 'pasta':
      return (
        <Ikon>
          <path d="M3.5 12h17a8.5 8.5 0 0 1-17 0Z" />
          <path d="M8 12c.5-2 2-2.5 2-5M12 12c.5-2 2-2.5 2-5M16 12c-.3-1.5.7-2.5 1.5-3.5" />
        </Ikon>
      )
    case 'soppa':
      return (
        <Ikon>
          <path d="M3.5 12h17a8.5 8.5 0 0 1-17 0Z" />
          <path d="m15 12 4.5-7.5M8 4.5c-.8.9.8 1.9 0 3M11.5 4.5c-.8.9.8 1.9 0 3" />
        </Ikon>
      )
    case 'sallad':
      return (
        <Ikon>
          <path d="M3.5 12h17a8.5 8.5 0 0 1-17 0Z" />
          <path d="M7.5 12c0-3 2-5 5-5 0 3-2 5-5 5ZM12.5 12c1-2.5 3.5-3.5 6-2.8-1 2-3 2.8-6 2.8Z" />
        </Ikon>
      )
    case 'tacos':
      return (
        <Ikon>
          <path d="M3 18a9 9 0 0 1 18 0H3Z" />
          <path d="M5.5 13c1-1 2 0 3-1s2 0 3-1 2 0 3-1 2 0 3 1" />
        </Ikon>
      )
    case 'pizza':
      return (
        <Ikon>
          <path d="M12 21 3.5 5.5c5.5-2.7 11.5-2.7 17 0L12 21Z" />
          <circle cx="10" cy="9" r="1.2" />
          <circle cx="14" cy="11.5" r="1.2" />
          <circle cx="11.5" cy="14.5" r="1" />
        </Ikon>
      )
    case 'frukost':
      return (
        <Ikon>
          <path d="M4 9.5h12v5a4.5 4.5 0 0 1-4.5 4.5h-3A4.5 4.5 0 0 1 4 14.5v-5Z" />
          <path d="M16 11h1.5a2.5 2.5 0 0 1 0 5H16M8 4.5c-.8.9.8 1.9 0 3M12 4.5c-.8.9.8 1.9 0 3" />
        </Ikon>
      )
    default:
      return (
        <Ikon>
          <circle cx="12" cy="12" r="6" />
          <circle cx="12" cy="12" r="3" />
          <path d="M2.5 5v14M21.5 5v14" />
        </Ikon>
      )
  }
}
