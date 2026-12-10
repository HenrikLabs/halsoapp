/** Små textfunktioner för gränssnittet. */
import { dagarMellan, datumForTidpunkt, type Datum } from './datum'

/** ”i dag”, ”i går”, ”för 5 dagar sedan” eller ”aldrig”. */
export function sedanText(tidpunkt: string | null | undefined, idag: Datum): string {
  if (!tidpunkt) return 'aldrig'
  const datum = datumForTidpunkt(tidpunkt)
  if (!datum) return 'okänt'
  const dagar = dagarMellan(datum, idag)
  if (dagar <= 0) return 'i dag'
  if (dagar === 1) return 'i går'
  return `för ${dagar} dagar sedan`
}

/** Svenska namn på databasens tabeller, för förhandsgranskningar. */
const TABELLNAMN: Record<string, string> = {
  meta: 'Appinställningar',
  profil: 'Profil',
  program: 'Program och utmaningar',
  dagslogg: 'Dagsloggar',
  kroppsmatt: 'Kroppsmått',
  recept: 'Recept',
  receptbild: 'Receptbilder',
  receptminiatyr: 'Receptminiatyrer',
  tillagning: 'Tillagningar',
  portion: 'Portioner',
  maltid: 'Måltider',
  standardmaltid: 'Standardmåltider',
  inkopsperiod: 'Inköpsperiod',
  inkopsstatus: 'Avbockade varor',
  egenVara: 'Egna varor',
  aterkommandeVara: 'Återkommande varor',
  basvara: 'Basvaror',
  kategori: 'Butikskategorier',
  varukategori: 'Varornas kategorier',
  traningsprogram: 'Träningsprogram',
  pass: 'Träningspass',
  fysisktTest: 'Fysiska tester',
  vana: 'Vanor',
  vanregistrering: 'Vanregistreringar',
  handelse: 'Händelser',
  extra: 'Extra och alkohol',
  dagstagg: 'Markerade dagar',
  forslag: 'Förslag från insikterna',
}

export function tabellnamn(namn: string): string {
  return TABELLNAMN[namn] ?? namn
}
