/** Enkla linjeikoner (24 × 24). Ritade för appen, inga externa ikonbibliotek. */
import type { ReactNode } from 'react'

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
