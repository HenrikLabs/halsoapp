/** Små delar som används i flera receptvyer. */
import type { Recept } from '../../db/typer'
import { IkonReceptsymbol } from '../../komponenter/Ikoner'
import { formateraKcal, formateraProtein } from '../../lib/tal'
import { receptsymbol, SYMBOLNAMN } from '../../recept/kategori'
import { receptTid } from '../../recept/lista'

/** ”45 min”, ”1 tim 15 min”. */
export function tidText(minuter: number | null): string | null {
  if (minuter === null) return null
  const m = Math.round(minuter)
  if (m < 60) return `${m} min`
  const tim = Math.floor(m / 60)
  const rest = m % 60
  return rest === 0 ? `${tim} tim` : `${tim} tim ${rest} min`
}

/**
 * Två nyckeluppgifter per rad i receptlistan (designrunda 2): ”≈ 500 kcal · 60 min”.
 * Saknas energin visas proteinet i dess ställe. Näringen är alltid uppskattad, därav ≈.
 */
export function faktatext(r: Recept): string {
  const delar: string[] = []
  const { kcal, protein } = r.naringPerPortion
  if (kcal !== null) delar.push(`≈ ${formateraKcal(kcal)} kcal`)
  else if (protein !== null) delar.push(`≈ ${formateraProtein(protein)} g protein`)
  const tid = tidText(receptTid(r))
  if (tid) delar.push(tid)
  return delar.length > 0 ? delar.join(' · ') : 'Näring och tid saknas'
}

export function Miniatyr({ recept, bild }: { recept: Recept; bild: string | undefined }) {
  if (bild) return <img className="miniatyr" src={bild} alt="" loading="lazy" decoding="async" />
  const symbol = receptsymbol(recept)
  return (
    <span className="symbolruta" role="img" aria-label={SYMBOLNAMN[symbol]}>
      <IkonReceptsymbol symbol={symbol} />
    </span>
  )
}

export function Exempelmarkering({ recept }: { recept: Pick<Recept, 'arExempel'> }) {
  return recept.arExempel ? <span className="markering">Exempel</span> : null
}
