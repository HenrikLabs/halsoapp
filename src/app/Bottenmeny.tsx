import type { ComponentType } from 'react'
import { IkonHandla, IkonIdag, IkonRecept, IkonUtveckling, IkonVecka } from '../komponenter/Ikoner'
import { hashForVy, type Flik, type Vy } from './navigering'

const FLIKINFO: { flik: Flik; namn: string; Ikon: ComponentType<{ fylld?: boolean }> }[] = [
  { flik: 'idag', namn: 'Idag', Ikon: IkonIdag },
  { flik: 'vecka', namn: 'Vecka', Ikon: IkonVecka },
  { flik: 'handla', namn: 'Handla', Ikon: IkonHandla },
  { flik: 'recept', namn: 'Recept', Ikon: IkonRecept },
  { flik: 'utveckling', namn: 'Utveckling', Ikon: IkonUtveckling },
]

export function Bottenmeny({ aktiv }: { aktiv: Vy }) {
  return (
    <nav className="bottenmeny" aria-label="Huvudmeny">
      {FLIKINFO.map(({ flik, namn, Ikon }) => (
        <a key={flik} className="flik" href={hashForVy(flik)} aria-current={aktiv === flik ? 'page' : undefined}>
          <span className="flik-ikon">
            <Ikon fylld={aktiv === flik} />
          </span>
          <span>{namn}</span>
        </a>
      ))}
    </nav>
  )
}
