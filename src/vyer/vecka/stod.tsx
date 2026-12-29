/** Gemensamt för planens vyer: läsning, ångra-kvitto, näringstext och måltidstext. */
import { useCallback, useState, type ReactNode } from 'react'
import { useFraga } from '../../app/hooks'
import type { StadigDatabas } from '../../db/databas'
import { lasExtravarden, lasPortionsminne } from '../../db/intag'
import { lasVeckomall } from '../../db/mat'
import type { Maltid, Profil } from '../../db/typer'
import { Kvitto } from '../../komponenter/Kvitto'
import { tidpunkt } from '../../lib/datum'
import { formateraKcal, formateraProtein } from '../../lib/tal'
import { angra, korPlanandring, lasPlanlage, type Andring, type Arbetskopia, type Planlage } from '../../plan/andringar'
import type { Veckomall } from '../../plan/maltider'
import { atetSumma, maltidsnaring, type Naringssumma } from '../../plan/naring'
import { alkoholtext, extratext } from '../../plan/extra'

export function usePlanlage(db: StadigDatabas): Planlage | undefined {
  return useFraga(useCallback(() => lasPlanlage(db), [db]))
}

export function useProfil(db: StadigDatabas): Profil | null | undefined {
  return useFraga(useCallback(() => db.profil.get('profil').then((p) => p ?? null), [db]))
}

export function useVeckomall(db: StadigDatabas): Veckomall | undefined {
  return useFraga(useCallback(() => lasVeckomall(db), [db]))
}

export function usePortionsminne(db: StadigDatabas): Record<string, number> | undefined {
  return useFraga(useCallback(() => lasPortionsminne(db), [db]))
}

export function useExtravarden(db: StadigDatabas) {
  return useFraga(useCallback(() => lasExtravarden(db), [db]))
}

export const nyttId = () => crypto.randomUUID()

/**
 * Ändringar med ett kvitto och Ångra. `kor` kör en planändring och visar kvittot. Kvittots text kan
 * vara en funktion, som anropas när ändringen är gjord.
 * `visa` visar ett kvitto för ändringar som redan gjorts.
 */
export function useAngra(db: StadigDatabas) {
  const [kvitto, setKvitto] = useState<{ text: string; andringar: Andring[] } | null>(null)
  const stang = useCallback(() => setKvitto(null), [])
  const visa = useCallback((text: string, andringar: Andring[]) => {
    setKvitto({ text, andringar })
  }, [])
  const kor = useCallback(
    async (text: string | (() => string), andring: (kopia: Arbetskopia) => string | null | void): Promise<string | null> => {
      let fel: string | null = null
      const andringar = await korPlanandring(db, tidpunkt(), (k) => {
        fel = andring(k) ?? null
      })
      if (fel) {
        if (andringar.length > 0) await angra(db, andringar)
        setKvitto({ text: fel, andringar: [] })
        return fel
      }
      // Texten kan räknas fram av ändringen (t.ex. vilka dagar som saknar mat efter en kopiering).
      setKvitto({ text: typeof text === 'function' ? text() : text, andringar })
      return null
    },
    [db],
  )
  const element: ReactNode = kvitto && (
    <Kvitto
      text={kvitto.text}
      atgard={kvitto.andringar.length > 0 ? 'Ångra' : undefined}
      onAtgard={() => {
        void angra(db, kvitto.andringar)
        setKvitto(null)
      }}
      onKlar={stang}
    />
  )
  return { kor, visa, kvitto: element }
}

/** ”≈ 1 850 kcal · ≈ 110 g protein” – med ≈ eftersom all näring är uppskattningar. */
export function kcalText(kcal: number, protein: number | null, proteinOkant = 0): string {
  const p = protein === null ? '' : ` · ≈ ${formateraProtein(protein)} g protein${proteinOkant > 0 ? '+' : ''}`
  return `≈ ${formateraKcal(kcal)} kcal${p}`
}

/**
 * Näringen för en dag eller vecka. Det som ätits (känt + uppskattat) först, sedan vad som saknas
 * och vad som bara är planerat. Ett ofullständigt intag ser aldrig komplett ut.
 */
export function Naringstext({ summa, kort = false }: { summa: Naringssumma; kort?: boolean }) {
  const atet = atetSumma(summa)
  const delar: ReactNode[] = []
  if (atet.antal > 0) {
    delar.push(
      <span key="atet">
        {kcalText(
          atet.kcal,
          // Protein räknas bara från måltider. Utan ätna måltider är det okänt, inte 0.
          summa.kant.antal + summa.uppskattat.antal > summa.kant.proteinOkant + summa.uppskattat.proteinOkant ? atet.protein : null,
          summa.kant.proteinOkant + summa.uppskattat.proteinOkant,
        )}
        {!kort && summa.uppskattat.antal > 0 && (
          <span className="svag">
            {' '}
            ({summa.uppskattat.antal} {summa.uppskattat.antal === 1 ? 'grov uppskattning' : 'grova uppskattningar'})
          </span>
        )}
      </span>,
    )
  }
  if (!kort && summa.extra.antal > 0) {
    delar.push(
      <span key="extra" className="svag">
        varav {extratext(summa.extra)}
      </span>,
    )
  }
  if (summa.alkohol.antal > 0) {
    delar.push(
      <span key="alkohol" className="svag">
        {kort ? `varav alkohol ≈ ${formateraKcal(summa.alkohol.kcal)} kcal` : `varav alkohol ${alkoholtext(summa.alkohol)}`}
      </span>,
    )
  }
  if (!kort && summa.ejAten > 0) {
    delar.push(
      <span key="ejaten" className="svag">
        {summa.ejAten} {summa.ejAten === 1 ? 'måltid' : 'måltider'} åts inte
      </span>,
    )
  }
  if (summa.saknas > 0) {
    delar.push(
      <span key="saknas" className="svag">
        {summa.saknas} {summa.saknas === 1 ? 'måltid' : 'måltider'} saknar näring
      </span>,
    )
  }
  if (summa.planerat.antal > 0 || summa.planerat.saknas > 0) {
    delar.push(
      <span key="planerat" className="planerat">
        {summa.planerat.antal > 0 ? `planerat ${kcalText(summa.planerat.kcal, summa.planerat.protein, summa.planerat.proteinOkant)}` : 'planerat'}
        {summa.planerat.saknas > 0 && `, ${summa.planerat.saknas} utan näring`}
      </span>,
    )
  }
  if (delar.length === 0) return <span className="svag">Inga måltider</span>
  return <span className="naringstext siffror">{delar}</span>
}

/** Måltidens namn, och vad som var planerat om den ändrats. */
export function maltidsnamn(m: Pick<Maltid, 'innehall'>, lage: Planlage): string {
  return maltidsnaring(m, lage).namn
}
