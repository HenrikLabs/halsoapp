/**
 * Migreringar som rena funktioner på vanliga objekt.
 * Samma funktioner används när databasen uppgraderas och när en äldre säkerhetskopia återställs.
 */

/** Hela databasens innehåll: tabellnamn → poster. */
export type Tabelldata = Record<string, unknown[]>

export interface Migrering {
  fran: number
  till: number
  beskrivning: string
  migrera: (data: Tabelldata) => Tabelldata
}

/** Alla migreringar i ordning. Version 1 är första versionen, så listan är tom än så länge. */
export const MIGRERINGAR: Migrering[] = []

/**
 * Migrerar data steg för steg från en schemaversion till en annan.
 * Kastar ett fel om ett steg saknas eller om målet är äldre än källan.
 */
export function migreraData(
  data: Tabelldata,
  franVersion: number,
  tillVersion: number,
  migreringar: Migrering[] = MIGRERINGAR,
): Tabelldata {
  if (franVersion > tillVersion) {
    throw new Error(`Kan inte migrera bakåt från version ${franVersion} till ${tillVersion}`)
  }
  let resultat = data
  for (let version = franVersion; version < tillVersion; version++) {
    const steg = migreringar.find((m) => m.fran === version && m.till === version + 1)
    if (!steg) throw new Error(`Migrering från version ${version} till ${version + 1} saknas`)
    resultat = steg.migrera(structuredClone(resultat))
  }
  return resultat
}
