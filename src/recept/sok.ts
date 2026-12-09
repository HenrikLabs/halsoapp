/** Text för sökning, dubbletter och matchning av filnamn. Rena funktioner. */

/** Bokstäver som inte delas upp av Unicode-normalisering (norska och danska m.fl.). */
const SARSKILDA: Record<string, string> = { ø: 'o', æ: 'ae', œ: 'oe', ß: 'ss', đ: 'd', ł: 'l' }

/**
 * Sökform: gemener utan diakritiska tecken (ä → a, é → e, ø → o), allt som inte är
 * bokstäver eller siffror blir mellanslag. ”Kycklinggratäng!” → ”kycklinggratang”.
 */
export function sokform(text: string): string {
  return text
    .toLowerCase()
    .replace(/[øæœßđł]/g, (t) => SARSKILDA[t] ?? t)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

/** Sökform utan mellanslag: ”kyckling gratang” och ”kycklinggratang” blir lika. */
export function kompakt(text: string): string {
  return sokform(text).replace(/ /g, '')
}

/**
 * Namn för dubbletter enligt importformatet: gemener, utan extra mellanslag.
 * Å, ä och ö behålls – ”Kycklinggratäng” och ”Kycklinggratang” är olika recept.
 */
export function normaliseraNamn(namn: string): string {
  return namn.trim().replace(/\s+/g, ' ').toLocaleLowerCase('sv')
}

/** Sant om alla ord i frågan finns någonstans i texten (som början av eller inne i ett ord). */
export function matcharSok(sokbarText: string, fraga: string): boolean {
  const ord = sokform(fraga).split(' ').filter(Boolean)
  return ord.every((o) => sokbarText.includes(o))
}
