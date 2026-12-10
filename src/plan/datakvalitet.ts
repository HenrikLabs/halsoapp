/**
 * Datakvalitet per dag för analysen (INSIKTER.md 2.11). Rena funktioner.
 *
 * - Komplett: vikt registrerad, och intaget är komplett (se intagKomplett). Ingen tagg som räknas bort.
 * - Delvis: något saknas, men dagen kan användas för vissa beräkningar (till exempel vikt utan intag).
 * - Bortraknad: dagen har en tagg som räknas bort från analysen.
 *
 * Intaget är komplett när frukost, lunch och middag finns och alla måltider dagen (även mellanmål)
 * är bekräftade med näring (känd eller uppskattad) eller markerade som ”åts inte” – som räknas som
 * känt: 0 kcal. Extra och alkohol är frivilliga och påverkar inte statusen.
 */
import type { Datum } from '../lib/datum'
import type { Dagslogg, Dagstagg, Maltid, Maltidstyp } from '../db/typer'
import type { Planlage } from './andringar'
import { maltidsnaring } from './naring'
import { arBortraknad, type Taggregler } from './taggar'

export const HUVUDMALTIDER: readonly Maltidstyp[] = ['frukost', 'lunch', 'middag']

export type Dagstatus = 'komplett' | 'delvis' | 'bortraknad'

export interface Intagskontroll {
  komplett: boolean
  /** Huvudmåltider utan någon måltid alls. */
  saknade: Maltidstyp[]
  /** Måltider som bara är planerade. */
  obekraftade: number
  /** Bekräftade måltider där näringen saknas. */
  utanNaring: number
}

/** Kontrollerar en dags intag. */
export function kontrolleraIntag(maltider: readonly Maltid[], lage: Pick<Planlage, 'portioner' | 'tillagningar' | 'standardmaltider'>): Intagskontroll {
  const saknade = HUVUDMALTIDER.filter((typ) => !maltider.some((m) => m.typ === typ))
  let obekraftade = 0
  let utanNaring = 0
  for (const m of maltider) {
    if (m.status === 'ej_aten') continue
    if (m.status === 'planerad') obekraftade++
    else if (maltidsnaring(m, lage).grupp === 'saknas') utanNaring++
  }
  return { komplett: saknade.length === 0 && obekraftade === 0 && utanNaring === 0, saknade, obekraftade, utanNaring }
}

export interface Dagkvalitet {
  /** null = dagen har inte kommit. */
  status: Dagstatus | null
  harVikt: boolean
  intagKomplett: boolean
  intag: Intagskontroll
  bortraknad: boolean
}

export interface Kvalitetsunderlag {
  lage: Planlage
  dagsloggar: readonly Pick<Dagslogg, 'datum' | 'vikt'>[]
  taggar: readonly Dagstagg[]
  regler: Taggregler
}

/** Datakvaliteten för en dag. Framtida dagar får ingen status. */
export function dagkvalitet(u: Kvalitetsunderlag, datum: Datum, idag: Datum): Dagkvalitet {
  const intag = kontrolleraIntag(
    u.lage.maltider.filter((m) => m.datum === datum),
    u.lage,
  )
  const harVikt = u.dagsloggar.some((d) => d.datum === datum && d.vikt !== null)
  const bortraknad = arBortraknad(u.taggar, datum, u.regler)
  let status: Dagstatus | null = null
  if (datum <= idag) status = bortraknad ? 'bortraknad' : harVikt && intag.komplett ? 'komplett' : 'delvis'
  return { status, harVikt, intagKomplett: intag.komplett, intag, bortraknad }
}

export const DAGSTATUS_TEXT: Record<Dagstatus, string> = {
  komplett: 'Komplett',
  delvis: 'Delvis',
  bortraknad: 'Räknas bort',
}

/** Kort förklaring för en dag: ”Komplett” eller ”Delvis: vikt saknas, lunch saknas”. */
export function dagkvalitetText(k: Dagkvalitet): string {
  if (k.status === null) return ''
  if (k.status !== 'delvis') return DAGSTATUS_TEXT[k.status]
  const delar: string[] = []
  if (!k.harVikt) delar.push('vikt saknas')
  for (const typ of k.intag.saknade) delar.push(`${typ} saknas`)
  if (k.intag.obekraftade > 0) delar.push(`${k.intag.obekraftade} ej bekräftad${k.intag.obekraftade === 1 ? '' : 'e'}`)
  if (k.intag.utanNaring > 0) delar.push(`${k.intag.utanNaring} utan näring`)
  return `Delvis: ${delar.join(', ')}`
}
