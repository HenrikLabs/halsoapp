/**
 * Datumfunktioner. En kalenderdag är text `YYYY-MM-DD` i telefonens lokala tid.
 * Kalenderdagar tas alltid fram från lokala datumdelar – aldrig med toISOString(),
 * som ger UTC och därmed fel dag kring midnatt.
 */

/** Kalenderdag i formatet YYYY-MM-DD. */
export type Datum = string

const DATUM_MONSTER = /^(\d{4})-(\d{2})-(\d{2})$/

function tvaSiffror(n: number): string {
  return String(n).padStart(2, '0')
}

/** Kalenderdagen för en tidpunkt, i lokal tid. */
export function tillDatum(tid: Date): Datum {
  return `${tid.getFullYear()}-${tvaSiffror(tid.getMonth() + 1)}-${tvaSiffror(tid.getDate())}`
}

/** Dagens datum i lokal tid. */
export function idag(nu: Date = new Date()): Datum {
  return tillDatum(nu)
}

/** Delar upp ett giltigt datum i år, månad (1–12) och dag. Ger null för ogiltiga datum. */
export function datumdelar(datum: string): { ar: number; manad: number; dag: number } | null {
  const traff = DATUM_MONSTER.exec(datum)
  if (!traff) return null
  const ar = Number(traff[1])
  const manad = Number(traff[2])
  const dag = Number(traff[3])
  if (manad < 1 || manad > 12 || dag < 1) return null
  // Dagnummer från UTC-kalendern: oberoende av tidszon och sommartid.
  const dagarIManaden = new Date(Date.UTC(ar, manad, 0)).getUTCDate()
  if (dag > dagarIManaden) return null
  return { ar, manad, dag }
}

export function arGiltigtDatum(datum: string): boolean {
  return datumdelar(datum) !== null
}

/** Lokal midnatt för ett datum, eller null om datumet är ogiltigt. */
export function tolkaDatum(datum: string): Date | null {
  const d = datumdelar(datum)
  return d ? new Date(d.ar, d.manad - 1, d.dag) : null
}

function kravDelar(datum: string): { ar: number; manad: number; dag: number } {
  const d = datumdelar(datum)
  if (!d) throw new Error(`Ogiltigt datum: ${datum}`)
  return d
}

/** Dagnummer räknat i UTC-kalendern, så att sommartid aldrig ger 23- eller 25-timmarsdagar. */
function dagnummer(datum: Datum): number {
  const { ar, manad, dag } = kravDelar(datum)
  return Date.UTC(ar, manad - 1, dag) / 86_400_000
}

function franDagnummer(n: number): Datum {
  const t = new Date(n * 86_400_000)
  return `${t.getUTCFullYear()}-${tvaSiffror(t.getUTCMonth() + 1)}-${tvaSiffror(t.getUTCDate())}`
}

export function laggTillDagar(datum: Datum, antal: number): Datum {
  return franDagnummer(dagnummer(datum) + antal)
}

/** Antal dagar från `fran` till `till` (negativt om `till` är före). */
export function dagarMellan(fran: Datum, till: Datum): number {
  return dagnummer(till) - dagnummer(fran)
}

/** Veckodag enligt ISO 8601: 1 = måndag … 7 = söndag. */
export function veckodag(datum: Datum): number {
  // 1970-01-01 var en torsdag (ISO 4).
  return ((((dagnummer(datum) + 3) % 7) + 7) % 7) + 1
}

/** Måndagen i datumets ISO-vecka. */
export function veckansMandag(datum: Datum): Datum {
  return laggTillDagar(datum, 1 - veckodag(datum))
}

/** ISO 8601-vecka. Året är veckans år, som kan skilja sig från datumets år kring nyår. */
export function isoVecka(datum: Datum): { ar: number; vecka: number } {
  const torsdag = laggTillDagar(datum, 4 - veckodag(datum))
  const ar = kravDelar(torsdag).ar
  const forstaJanuari = `${ar}-01-01`
  const vecka = Math.floor(dagarMellan(forstaJanuari, torsdag) / 7) + 1
  return { ar, vecka }
}

const VECKODAGAR = ['måndag', 'tisdag', 'onsdag', 'torsdag', 'fredag', 'lördag', 'söndag']
const MANADER = [
  'januari', 'februari', 'mars', 'april', 'maj', 'juni',
  'juli', 'augusti', 'september', 'oktober', 'november', 'december',
]

function versal(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1)
}

/**
 * Svensk datumtext.
 * - `lang`: ”Måndag 11 januari”
 * - `kort`: ”mån 11 jan”
 * - `medAr`: ”11 januari 2027”
 * - `kortMedAr`: ”11 jan 2027”
 */
export function formateraDatum(datum: Datum, stil: 'lang' | 'kort' | 'medAr' | 'kortMedAr' = 'kort'): string {
  const { ar, manad, dag } = kravDelar(datum)
  const veckodagsnamn = VECKODAGAR[veckodag(datum) - 1] ?? ''
  const manadsnamn = MANADER[manad - 1] ?? ''
  switch (stil) {
    case 'lang':
      return `${versal(veckodagsnamn)} ${dag} ${manadsnamn}`
    case 'medAr':
      return `${dag} ${manadsnamn} ${ar}`
    case 'kortMedAr':
      return `${dag} ${manadsnamn.slice(0, 3)} ${ar}`
    case 'kort':
      return `${veckodagsnamn.slice(0, 3)} ${dag} ${manadsnamn.slice(0, 3)}`
  }
}

/**
 * Veckans datum under rubriken i Vecka: ”mån 11 jan – sön 17 jan”. Året skrivs när veckan går
 * över ett årsskifte eller inte hör till innevarande år: ”mån 28 dec – sön 3 jan 2027” (S2).
 */
export function veckointervall(mandag: Datum, idag: Datum): string {
  const sondag = laggTillDagar(mandag, 6)
  const text = `${formateraDatum(mandag, 'kort')} – ${formateraDatum(sondag, 'kort')}`
  const ar = sondag.slice(0, 4)
  return mandag.slice(0, 4) !== ar || ar !== idag.slice(0, 4) ? `${text} ${ar}` : text
}

/** Månadens namn: ”mars”, eller med år: ”mars 2027”. */
export function formateraManad(datum: Datum, medAr = false): string {
  const { ar, manad } = kravDelar(datum)
  const namn = MANADER[manad - 1] ?? ''
  return medAr ? `${namn} ${ar}` : namn
}

/**
 * Tidpunkt i ISO 8601 med lokal tidszon, t.ex. `2027-01-11T07:12:00+01:00`.
 * Används för när något skapades eller ändrades – aldrig för att avgöra vilken dag något hör till.
 */
export function tidpunkt(nu: Date = new Date()): string {
  const forskjutning = -nu.getTimezoneOffset()
  const tecken = forskjutning >= 0 ? '+' : '-'
  const abs = Math.abs(forskjutning)
  return (
    `${tillDatum(nu)}T${tvaSiffror(nu.getHours())}:${tvaSiffror(nu.getMinutes())}:${tvaSiffror(nu.getSeconds())}` +
    `${tecken}${tvaSiffror(Math.floor(abs / 60))}:${tvaSiffror(abs % 60)}`
  )
}

/** Kalenderdagen (i lokal tid) för en sparad tidpunkt, eller null om den inte går att tolka. */
export function datumForTidpunkt(text: string): Datum | null {
  const tid = new Date(text)
  return Number.isNaN(tid.getTime()) ? null : tillDatum(tid)
}
