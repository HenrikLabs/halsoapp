import type { ReactNode } from 'react'
import { IkonHandla, IkonIdag, IkonRecept, IkonUtveckling, IkonVecka } from '../komponenter/Ikoner'
import { hashForVy, type Flik, type Vy } from './navigering'

const FLIKINFO: { flik: Flik; namn: string; ikon: ReactNode }[] = [
  { flik: 'idag', namn: 'Idag', ikon: <IkonIdag /> },
  { flik: 'vecka', namn: 'Vecka', ikon: <IkonVecka /> },
  { flik: 'handla', namn: 'Handla', ikon: <IkonHandla /> },
  { flik: 'recept', namn: 'Recept', ikon: <IkonRecept /> },
  { flik: 'utveckling', namn: 'Utveckling', ikon: <IkonUtveckling /> },
]

export function Bottenmeny({ aktiv }: { aktiv: Vy }) {
  return (
    <nav className="bottenmeny" aria-label="Huvudmeny">
      {FLIKINFO.map(({ flik, namn, ikon }) => (
        <a key={flik} className="flik" href={hashForVy(flik)} aria-current={aktiv === flik ? 'page' : undefined}>
          {ikon}
          <span>{namn}</span>
        </a>
      ))}
    </nav>
  )
}
