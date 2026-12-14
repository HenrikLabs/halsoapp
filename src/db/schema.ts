/**
 * Databasens schemaversioner. Varje ny version kräver:
 * 1. en ny post här (alla tabeller, även oförändrade),
 * 2. en migrering i migreringar.ts,
 * 3. ett test som migrerar data från föregående version.
 */

export interface Schemaversion {
  version: number
  /** Dexie-syntax: första fältet är nyckeln, sedan index. */
  tabeller: Record<string, string>
}

export const SCHEMA_V1: Schemaversion = {
  version: 1,
  tabeller: {
    meta: 'nyckel',
    profil: 'id',
    program: 'id, sort, startdatum',
    dagslogg: 'datum',
    kroppsmatt: 'id, datum',
    recept: 'id, namn, *taggar',
    tillagning: 'id, receptId, datum, status',
    portion: 'id, tillagningId, status',
    maltid: 'id, datum, [datum+typ]',
    standardmaltid: 'id',
    inkopsperiod: 'id',
    inkopsstatus: 'nyckel',
    egenVara: 'id',
    aterkommandeVara: 'id',
    basvara: 'namn',
    kategori: 'id, ordning',
    varukategori: 'namn',
    traningsprogram: 'id',
    pass: 'id, datum, status',
    fysisktTest: 'id, datum',
    vana: 'id',
    vanregistrering: '[datum+vanaId], datum, vanaId',
    handelse: 'id, datum',
  },
}

/** Version 2 (fas 4): receptbilder i två tabeller – stor bild och miniatyr för listan. */
export const SCHEMA_V2: Schemaversion = {
  version: 2,
  tabeller: {
    ...SCHEMA_V1.tabeller,
    receptbild: 'receptId',
    receptminiatyr: 'receptId',
  },
}

/**
 * Version 3 (fas 5): måltider kan slås upp via portionen (index på innehall.portionId).
 * Nya fält utan index: portion.tinadDatum och maltid.planerat.
 */
export const SCHEMA_V3: Schemaversion = {
  version: 3,
  tabeller: {
    ...SCHEMA_V2.tabeller,
    maltid: 'id, datum, [datum+typ], innehall.portionId',
  },
}

/**
 * Version 4 (fas 6): mål i programmet får intervall (min, max) och giltighetsdag (fran).
 * Tabellerna är oförändrade – fälten ligger inne i program.mal utan index.
 */
export const SCHEMA_V4: Schemaversion = {
  version: 4,
  tabeller: { ...SCHEMA_V3.tabeller },
}

/**
 * Version 5 (fas 7): pass kan sökas på typ och passmall (analyser och progression), tester på typ.
 * Nya fält: pass.simning, pass.kalla och fysisktTest.typ.
 */
export const SCHEMA_V5: Schemaversion = {
  version: 5,
  tabeller: {
    ...SCHEMA_V4.tabeller,
    pass: 'id, datum, status, typ, passmallId',
    fysisktTest: 'id, datum, typ',
  },
}

/**
 * Version 6 (fas 7b): tabellerna extra (snacks, alkohol m.m.) och dagstagg (sjuk, resa …).
 * Nya fält: maltid.portionsstorlek, naring på egna måltider i maltid.innehall, tillagning.betyg och
 * betygAnteckning samt vana.koppling.
 */
export const SCHEMA_V6: Schemaversion = {
  version: 6,
  tabeller: {
    ...SCHEMA_V5.tabeller,
    extra: 'id, datum',
    dagstagg: 'id, fran, till',
  },
}

/**
 * Version 7 (fas 7c): tabellen forslag (förslag från insikterna). Nya fält: profil.kon,
 * program.typ och program.stabiliseringsbandKg.
 */
export const SCHEMA_V7: Schemaversion = {
  version: 7,
  tabeller: {
    ...SCHEMA_V6.tabeller,
    forslag: 'id, datum, status',
  },
}

/**
 * Version 8 (fas 7d): receptdata. Nya fält på recept: upphovsperson, receptUrl, naringskalla, anpassning,
 * kategori, bildfil, bildkalla och naringsstatus. Tabellerna är oförändrade – receptlistan filtrerar i minnet.
 */
export const SCHEMA_V8: Schemaversion = {
  version: 8,
  tabeller: { ...SCHEMA_V7.tabeller },
}

export const SCHEMAVERSIONER: Schemaversion[] = [SCHEMA_V1, SCHEMA_V2, SCHEMA_V3, SCHEMA_V4, SCHEMA_V5, SCHEMA_V6, SCHEMA_V7, SCHEMA_V8]

export function senasteVersion(versioner: Schemaversion[] = SCHEMAVERSIONER): Schemaversion {
  const senaste = versioner.at(-1)
  if (!senaste) throw new Error('Inga schemaversioner')
  return senaste
}

/** Tabeller med ett datumfält (eller fran/till) – används för att visa datumintervall i förhandsgranskningar. */
export const TABELLER_MED_DATUM = [
  'dagslogg',
  'kroppsmatt',
  'tillagning',
  'maltid',
  'pass',
  'fysisktTest',
  'vanregistrering',
  'handelse',
  'extra',
  'dagstagg',
  'forslag',
]
