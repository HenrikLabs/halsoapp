/** Recept i databasen: spara, duplicera, arkivera, bilder, import och exempelrecept. */
import { tidpunkt, tillDatum } from '../lib/datum'
import { EXEMPELRECEPT } from '../recept/exempelrecept'
import { unikKopianamn, type Receptskrivning } from '../recept/import'
import { normaliseraNamn } from '../recept/sok'
import { lasMeta, sattMeta, type StadigDatabas } from './databas'
import type { Recept } from './typer'
import { bytesIDataUrl } from '../recept/bildstorlek'

export const META_EXEMPELDATA_BORTTAGEN = 'exempeldataBorttagen'
export const META_EXEMPELRECEPT_SKAPADE = 'exempelreceptSkapade'

const nyttId = () => crypto.randomUUID()

/**
 * Planerade tillagningar följer receptets namn och näring; lagade är låsta (DATAMODELL.md, Tillagning).
 * Körs inne i en transaktion som omfattar tillagning.
 */
async function uppdateraPlaneradeTillagningar(db: StadigDatabas, recept: readonly Recept[], nu: string): Promise<Map<string, number>> {
  const antal = new Map<string, number>()
  for (const r of recept) {
    const planerade = await db.tillagning.where('receptId').equals(r.id).filter((t) => t.status === 'planerad').toArray()
    for (const t of planerade) {
      if (t.receptNamn === r.namn && JSON.stringify(t.naringPerPortion) === JSON.stringify(r.naringPerPortion)) continue
      await db.tillagning.put({ ...t, receptNamn: r.namn, naringPerPortion: { ...r.naringPerPortion }, andrad: nu })
      antal.set(r.id, (antal.get(r.id) ?? 0) + 1)
    }
  }
  return antal
}

export async function sparaRecept(db: StadigDatabas, recept: Recept): Promise<void> {
  await db.transaction('rw', [db.recept, db.tillagning], async () => {
    await db.recept.put(recept)
    await uppdateraPlaneradeTillagningar(db, [recept], recept.andrad)
  })
}

/** Ändrar några fält (t.ex. betyg eller favorit). */
export async function uppdateraRecept(
  db: StadigDatabas,
  id: string,
  andringar: Partial<Omit<Recept, 'id' | 'skapad'>>,
  nu: string = tidpunkt(),
): Promise<void> {
  await db.recept.update(id, { ...andringar, andrad: nu })
}

/** Arkiverar eller tar fram ett recept. Recept raderas inte – historiken kan bygga på dem. */
export async function arkiveraRecept(db: StadigDatabas, id: string, arkiverad: boolean, nu: string = tidpunkt()): Promise<void> {
  await uppdateraRecept(db, id, { arkiverad }, nu)
}

/** Kopierar ett recept (med bild). Kopian får ett ledigt namn, inget betyg och är ingen favorit. */
export async function dupliceraRecept(db: StadigDatabas, id: string, nu: string = tidpunkt()): Promise<Recept | null> {
  return db.transaction('rw', [db.recept, db.receptbild, db.receptminiatyr], async () => {
    const original = await db.recept.get(id)
    if (!original) return null
    const upptagna = new Set((await db.recept.toArray()).map((r) => normaliseraNamn(r.namn)))
    const kopia: Recept = {
      ...structuredClone(original),
      id: nyttId(),
      namn: unikKopianamn(original.namn, upptagna),
      betyg: null,
      favorit: false,
      arExempel: false,
      arkiverad: false,
      skapad: nu,
      andrad: nu,
    }
    await db.recept.add(kopia)
    const [bild, miniatyr] = await Promise.all([db.receptbild.get(id), db.receptminiatyr.get(id)])
    if (bild) await db.receptbild.add({ ...bild, receptId: kopia.id, skapad: nu, andrad: nu })
    if (miniatyr) await db.receptminiatyr.add({ ...miniatyr, receptId: kopia.id, skapad: nu, andrad: nu })
    return kopia
  })
}

export interface Komprimeradbild {
  bild: string
  miniatyr: string
  bredd: number
  hojd: number
  bytes: number
  miniatyrBytes: number
  kallfil: string | null
}

/** Sparar (eller ersätter) receptets bild och miniatyr i samma transaktion. */
export async function sparaReceptbild(db: StadigDatabas, receptId: string, b: Komprimeradbild, nu: string = tidpunkt()): Promise<void> {
  await db.transaction('rw', [db.receptbild, db.receptminiatyr], async () => {
    const fore = await db.receptbild.get(receptId)
    const skapad = fore?.skapad ?? nu
    await db.receptbild.put({ receptId, bild: b.bild, bredd: b.bredd, hojd: b.hojd, bytes: b.bytes, kallfil: b.kallfil, skapad, andrad: nu })
    await db.receptminiatyr.put({ receptId, bild: b.miniatyr, bytes: b.miniatyrBytes, skapad, andrad: nu })
  })
}

export async function taBortReceptbild(db: StadigDatabas, receptId: string): Promise<void> {
  await db.transaction('rw', [db.receptbild, db.receptminiatyr], async () => {
    await db.receptbild.delete(receptId)
    await db.receptminiatyr.delete(receptId)
  })
}

/**
 * Antal bilder och hur mycket bilderna och miniatyrerna tar tillsammans (GRANSKNING.md, B6).
 * Storleken räknas ur själva bilddatan, så den stämmer även för bilder från äldre versioner
 * och säkerhetskopior, där fältet bytes inte alltid betydde samma sak.
 */
export async function bildstatistik(db: StadigDatabas): Promise<{ antal: number; bytes: number }> {
  let bytes = 0
  let antal = 0
  await db.transaction('r', [db.receptbild, db.receptminiatyr], async () => {
    await db.receptbild.each((b) => {
      antal++
      bytes += bytesIDataUrl(b.bild)
    })
    await db.receptminiatyr.each((m) => {
      bytes += bytesIDataUrl(m.bild)
    })
  })
  return { antal, bytes }
}

/**
 * Skriver en granskad import i en transaktion och loggar händelser: en för importen och en per
 * ersatt recept. Ersatta recept behåller id, och därmed bilden. Planerade tillagningar får de nya
 * värdena; lagade tillagningar, måltider och dagsloggar rörs aldrig (DATAMODELL.md, Historik).
 */
export async function importeraRecept(db: StadigDatabas, skrivning: Receptskrivning, nu: Date = new Date()): Promise<number> {
  const antal = skrivning.nya.length + skrivning.ersatta.length
  if (antal === 0) return 0
  await db.transaction('rw', [db.recept, db.handelse, db.tillagning], async () => {
    if (skrivning.nya.length > 0) await db.recept.bulkAdd(skrivning.nya)
    if (skrivning.ersatta.length > 0) {
      await db.recept.bulkPut(skrivning.ersatta)
      const uppdaterade = await uppdateraPlaneradeTillagningar(db, skrivning.ersatta, tidpunkt(nu))
      for (const r of skrivning.ersatta) {
        const falt = skrivning.andringar?.[r.id] ?? []
        const n = uppdaterade.get(r.id) ?? 0
        const planerat = n === 0 ? '' : n === 1 ? ' 1 planerad tillagning fick nya värden.' : ` ${n} planerade tillagningar fick nya värden.`
        await db.handelse.add({
          id: nyttId(),
          tidpunkt: tidpunkt(nu),
          datum: tillDatum(nu),
          typ: 'recept',
          text: `Ersatt vid import: ${r.namn}${falt.length > 0 ? ` (ändrat: ${falt.join(', ')})` : ''}.${planerat}`,
        })
      }
    }
    const delar = [
      skrivning.nya.length > 0 ? `${skrivning.nya.length} nya` : null,
      skrivning.ersatta.length > 0 ? `${skrivning.ersatta.length} ersatta` : null,
    ].filter(Boolean)
    await db.handelse.add({
      id: nyttId(),
      tidpunkt: tidpunkt(nu),
      datum: tillDatum(nu),
      typ: 'import',
      text: `Importerade recept: ${delar.join(', ')}.`,
    })
  })
  return antal
}

/** Lägger in exempelrecepten en gång, när biblioteket är tomt och de inte tagits bort tidigare. */
export async function laggTillExempelreceptOmTomt(db: StadigDatabas, nu: string = tidpunkt()): Promise<boolean> {
  return db.transaction('rw', [db.recept, db.meta], async () => {
    if (await lasMeta<boolean>(db, META_EXEMPELDATA_BORTTAGEN)) return false
    if (await lasMeta<boolean>(db, META_EXEMPELRECEPT_SKAPADE)) return false
    if ((await db.recept.count()) > 0) return false
    await db.recept.bulkAdd(EXEMPELRECEPT.map((r) => ({ ...structuredClone(r), id: nyttId(), skapad: nu, andrad: nu })))
    await sattMeta(db, META_EXEMPELRECEPT_SKAPADE, true)
    return true
  })
}

/**
 * Tar bort alla exempelrecept med bilder. Ett exempelrecept som redan används i en
 * tillagning arkiveras i stället, så att historiken stämmer.
 */
export async function taBortExempelrecept(db: StadigDatabas, nu: string = tidpunkt()): Promise<number> {
  return db.transaction('rw', [db.recept, db.receptbild, db.receptminiatyr, db.tillagning, db.meta], async () => {
    const exempel = await db.recept.filter((r) => r.arExempel).toArray()
    for (const r of exempel) {
      if ((await db.tillagning.where('receptId').equals(r.id).count()) > 0) {
        await db.recept.update(r.id, { arkiverad: true, andrad: nu })
      } else {
        await db.recept.delete(r.id)
        await db.receptbild.delete(r.id)
        await db.receptminiatyr.delete(r.id)
      }
    }
    await sattMeta(db, META_EXEMPELDATA_BORTTAGEN, true)
    return exempel.length
  })
}

/** Nytt tomt recept för redigeraren. */
export function nyttRecept(nu: string = tidpunkt()): Recept {
  return {
    id: nyttId(),
    namn: '',
    beskrivning: null,
    portioner: 4,
    ingredienser: [],
    instruktioner: [],
    aktivTidMin: null,
    totalTidMin: null,
    naringPerPortion: { kcal: null, protein: null, kolhydrater: null, fett: null, fiber: null },
    tillagningssatt: null,
    forvaring: null,
    infrysning: null,
    uppvarmning: null,
    alternativ: null,
    taggar: [],
    anteckningar: null,
    betyg: null,
    favorit: false,
    kalla: 'Egen',
    upphovsperson: null,
    receptUrl: null,
    naringskalla: null,
    anpassning: null,
    kategori: null,
    bildfil: null,
    bildkalla: null,
    naringsstatus: 'uppskattat',
    arExempel: false,
    arkiverad: false,
    skapad: nu,
    andrad: nu,
  }
}
