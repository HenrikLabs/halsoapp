/**
 * Regler för när ögonblicksbilder tas bort (S15). Rena funktioner.
 *
 * - En bild som blev klar (uppgraderingen eller återställningen lyckades) tas bort 30 dagar efter det.
 * - Den senaste bilden sparas alltid.
 * - En bild från en uppgradering som inte blev klar tas aldrig bort automatiskt – den kan behövas.
 * - Äldre bilder utan `klar`: en bild före en uppgradering räknas från sin tidpunkt om databasen
 *   redan är nyare än bilden. En bild före en återställning räknas från sin tidpunkt
 *   (en återställning som misslyckas ändrar ingenting, så bilden är då samma som databasen).
 */
import { datumForTidpunkt, formateraDatum, laggTillDagar, type Datum } from '../lib/datum'

export const RENSA_EFTER_DAGAR = 30

export interface Bildinfo {
  id: number
  tidpunkt: string
  orsak: 'fore-migrering' | 'fore-aterstallning'
  schemaversion: number
  /** Tidpunkt då uppgraderingen eller återställningen lyckades. Saknas på äldre bilder. */
  klar?: string
}

/** Dagen då bilden får tas bort, eller null om den inte tas bort automatiskt. Den senaste skyddas av `attTaBort`. */
export function borttagningsdatum(bild: Bildinfo, databasversion: number): Datum | null {
  let fran: string | undefined = bild.klar
  if (!fran) {
    if (bild.orsak === 'fore-aterstallning' || databasversion > bild.schemaversion) fran = bild.tidpunkt
  }
  const dag = fran ? datumForTidpunkt(fran) : null
  return dag ? laggTillDagar(dag, RENSA_EFTER_DAGAR) : null
}

/** Id för bilderna som ska tas bort i dag. Den senaste (högsta id) tas aldrig bort. */
export function attTaBort(bilder: readonly Bildinfo[], databasversion: number, idag: Datum): number[] {
  if (bilder.length === 0) return []
  const senaste = Math.max(...bilder.map((b) => b.id))
  return bilder
    .filter((b) => b.id !== senaste)
    .filter((b) => {
      const dag = borttagningsdatum(b, databasversion)
      return dag !== null && dag <= idag
    })
    .map((b) => b.id)
}

/** Texten om när bilden tas bort, som den visas under Lagring. */
export function borttagningstext(bild: Bildinfo, senaste: boolean, databasversion: number): string {
  if (senaste) return 'Sparas – den senaste behålls alltid'
  const dag = borttagningsdatum(bild, databasversion)
  if (dag === null) return 'Tas inte bort automatiskt – uppgraderingen blev inte klar'
  return `Tas bort ${formateraDatum(dag, 'kortMedAr')}`
}
