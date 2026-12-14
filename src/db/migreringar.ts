/**
 * Migreringar som rena funktioner på vanliga objekt.
 * Samma funktioner används när databasen uppgraderas och när en äldre säkerhetskopia återställs.
 */
import { delaKalla } from '../recept/kalla'

/** Hela databasens innehåll: tabellnamn → poster. */
export type Tabelldata = Record<string, unknown[]>

export interface Migrering {
  fran: number
  till: number
  beskrivning: string
  migrera: (data: Tabelldata) => Tabelldata
}

/** Version 1 → 2: tabeller för receptbilder. Recepten och all annan data lämnas orörda. */
export const MIGRERING_1_TILL_2: Migrering = {
  fran: 1,
  till: 2,
  beskrivning: 'Lägger till tabeller för receptbilder',
  migrera: (data) => ({
    ...data,
    receptbild: data.receptbild ?? [],
    receptminiatyr: data.receptminiatyr ?? [],
  }),
}

/**
 * Version 2 → 3: portioner får tinadDatum och måltider får planerat (det som var planerat
 * innan användaren valde ”Åt något annat”). Befintliga poster får null – okänt.
 */
export const MIGRERING_2_TILL_3: Migrering = {
  fran: 2,
  till: 3,
  beskrivning: 'Lägger till tiningsdatum på portioner och planerat innehåll på måltider',
  migrera: (data) => ({
    ...data,
    portion: (data.portion ?? []).map((p) => ({ tinadDatum: null, ...(p as object) })),
    maltid: (data.maltid ?? []).map((m) => ({ planerat: null, ...(m as object) })),
  }),
}

/**
 * Version 3 → 4: varje mål i ett program får min, max och fran. Befintliga mål får null –
 * ett enskilt värde (varde) som gäller sedan programmets start.
 */
export const MIGRERING_3_TILL_4: Migrering = {
  fran: 3,
  till: 4,
  beskrivning: 'Lägger till intervall och giltighetsdag på programmens mål',
  migrera: (data) => ({
    ...data,
    program: (data.program ?? []).map((p) => {
      const program = p as { mal?: unknown }
      const mal = Array.isArray(program.mal) ? program.mal : []
      return { ...(p as object), mal: mal.map((m) => ({ min: null, max: null, fran: null, ...(m as object) })) }
    }),
  }),
}

/**
 * Version 4 → 5: pass får simning (null) och källa (program om passet hör till en passmall, annars eget).
 * Fysiska tester får typen annat. Befintliga värden skrivs aldrig över.
 */
export const MIGRERING_4_TILL_5: Migrering = {
  fran: 4,
  till: 5,
  beskrivning: 'Lägger till simning och källa på pass och typ på fysiska tester',
  migrera: (data) => ({
    ...data,
    pass: (data.pass ?? []).map((p) => {
      const pass = p as { passmallId?: unknown }
      return { simning: null, kalla: pass.passmallId ? 'program' : 'eget', ...(p as object) }
    }),
    fysisktTest: (data.fysisktTest ?? []).map((t) => ({ typ: 'annat', ...(t as object) })),
  }),
}

/** En egen måltid i innehållet får naring: null (den egna måltidens värden gäller). Annat lämnas orört. */
function standardMedNaring(innehall: unknown): unknown {
  if (innehall && typeof innehall === 'object' && (innehall as { sort?: unknown }).sort === 'standard') {
    return { naring: null, ...innehall }
  }
  return innehall
}

/**
 * Version 5 → 6: tabellerna extra och dagstagg. Måltider får portionsstorlek 1 och egna måltider
 * naring null, tillagningar betyg och betygAnteckning null och vanor koppling null.
 * Befintliga värden skrivs aldrig över.
 */
export const MIGRERING_5_TILL_6: Migrering = {
  fran: 5,
  till: 6,
  beskrivning: 'Lägger till extra, taggar, portionsstorlek, betyg på tillagningar och koppling på vanor',
  migrera: (data) => ({
    ...data,
    extra: data.extra ?? [],
    dagstagg: data.dagstagg ?? [],
    maltid: (data.maltid ?? []).map((m) => {
      const maltid = { portionsstorlek: 1, ...(m as object) } as { innehall?: unknown; planerat?: unknown }
      return { ...maltid, innehall: standardMedNaring(maltid.innehall), planerat: standardMedNaring(maltid.planerat ?? null) }
    }),
    tillagning: (data.tillagning ?? []).map((t) => ({ betyg: null, betygAnteckning: null, ...(t as object) })),
    vana: (data.vana ?? []).map((v) => ({ koppling: null, ...(v as object) })),
  }),
}

/**
 * Version 6 → 7: tabellen forslag. Profilen får kon null. Huvudprogram får typen viktnedgang
 * (appens första användningsområde, kan ändras under Inställningar → Mål), utmaningar null.
 * Alla program får stabiliseringsbandKg null. Befintliga värden skrivs aldrig över.
 */
export const MIGRERING_6_TILL_7: Migrering = {
  fran: 6,
  till: 7,
  beskrivning: 'Lägger till förslag, kön i profilen och programtyp',
  migrera: (data) => ({
    ...data,
    forslag: data.forslag ?? [],
    profil: (data.profil ?? []).map((p) => ({ kon: null, ...(p as object) })),
    program: (data.program ?? []).map((p) => {
      const program = p as { sort?: unknown }
      return { typ: program.sort === 'huvud' ? 'viktnedgang' : null, stabiliseringsbandKg: null, ...(p as object) }
    }),
  }),
}

/**
 * Version 7 → 8: receptdata. Den gamla källtexten delas i receptets källa och näringens källa
 * (”AI-coach, näring från Livsmedelsverket” → ”AI-coach” och ”Livsmedelsverket”, se delaKalla).
 * Övriga nya fält blir null och näringsstatus uppskattat. Andra befintliga värden skrivs aldrig över.
 */
export const MIGRERING_7_TILL_8: Migrering = {
  fran: 7,
  till: 8,
  beskrivning: 'Delar receptets källa och näringskälla och lägger till kategori, bildfil och näringsstatus',
  migrera: (data) => ({
    ...data,
    recept: (data.recept ?? []).map((r) => {
      const recept = r as { kalla?: unknown; naringskalla?: unknown }
      const harDelning = 'naringskalla' in recept
      const delning = harDelning ? null : delaKalla(typeof recept.kalla === 'string' ? recept.kalla : null)
      return {
        upphovsperson: null,
        receptUrl: null,
        anpassning: null,
        kategori: null,
        bildfil: null,
        bildkalla: null,
        naringsstatus: 'uppskattat',
        ...(r as object),
        ...(delning ?? {}),
      }
    }),
  }),
}

/** Alla migreringar i ordning. */
export const MIGRERINGAR: Migrering[] = [
  MIGRERING_1_TILL_2,
  MIGRERING_2_TILL_3,
  MIGRERING_3_TILL_4,
  MIGRERING_4_TILL_5,
  MIGRERING_5_TILL_6,
  MIGRERING_6_TILL_7,
  MIGRERING_7_TILL_8,
]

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
