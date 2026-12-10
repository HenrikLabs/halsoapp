/**
 * Vad är nytt, per version. Den senaste överst. Ny post vid varje fas eller justering
 * (och höj versionen i package.json). Kort och på enkel svenska.
 */
export interface Nyhet {
  version: string
  /** YYYY-MM-DD. */
  datum: string
  punkter: string[]
}

export const NYHETER: readonly Nyhet[] = [
  {
    version: '0.7.1',
    datum: '2026-12-10',
    punkter: [
      'Platå visas tidigare – efter cirka 3 veckor i stället för 5–6. Den räknas nu på de enskilda vägningarna, och en enstaka avvikande vägning påverkar inte.',
    ],
  },
  {
    version: '0.7.0',
    datum: '2026-12-10',
    punkter: [
      'Ny flik Insikter under Utveckling: takt, uppskattad förbränning, förväntat band i viktgrafen, platå, prognos och observationer.',
      'När det finns för lite data visar Insikter vad som samlas in och ungefär när varje insikt blir tillgänglig.',
      'Förslag i söndagsgenomgången, högst ett var 14:e dag: godkänn, avböj eller påminn nästa vecka. Godkända ändringar följs upp efter tre veckor.',
      'Stabilisering: när målvikten är nådd kan energin trappas upp stegvis mot förbränningen.',
      'Milstolpar, och avsnittet Insikter i veckorapporten.',
      'Inställningar → Mål: programtyp, målvikt, golv för energimålet och kön, födelseår och längd.',
      'Tydligare uppdatering: ”Uppdaterar …”, besked efter omstarten och den här listan. Under Inställningar går det alltid att uppdatera.',
    ],
  },
]

/** Nyheterna för en version, eller null. */
export function nyheterFor(version: string, lista: readonly Nyhet[] = NYHETER): Nyhet | null {
  return lista.find((n) => n.version === version) ?? null
}
