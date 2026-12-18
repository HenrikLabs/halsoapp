/**
 * Inköpslistans data i databasen: startdata, period, avbockning, egna varor och kategorier.
 * Själva listan räknas fram i src/plan/inkopslista.ts. Ändringarna ges i ångra-formatet.
 */
import { arGiltigtDatum, idag as dagensDatum, tidpunkt, type Datum } from '../lib/datum'
import { tillampa, type Andring } from '../plan/andringar'
import { STANDARDBASVAROR, STANDARDKATEGORIER, flyttaIOrdning, forvaldPeriod, nyStatus, type Inkopsindata, type Varurad } from '../plan/inkopslista'
import { normaliseraNamn } from '../recept/sok'
import { lasMeta, sattMeta, type StadigDatabas } from './databas'
import type { AterkommandeVara, Inkopsperiod, Inkopsstatus } from './typer'

export const META_INKOPSSTARTDATA = 'inkopsstartdataSkapad'

const nyttId = () => crypto.randomUUID()

/** Lägger in butikens kategorier och vanliga basvaror en gång, om tabellerna är tomma. */
export async function laggTillInkopsstartdata(db: StadigDatabas, nu: string = tidpunkt()): Promise<void> {
  await db.transaction('rw', [db.kategori, db.basvara, db.meta], async () => {
    if (await lasMeta<boolean>(db, META_INKOPSSTARTDATA)) return
    if ((await db.kategori.count()) === 0) {
      await db.kategori.bulkAdd(STANDARDKATEGORIER.map((namn, ordning) => ({ id: nyttId(), namn, ordning, skapad: nu, andrad: nu })))
    }
    if ((await db.basvara.count()) === 0) {
      await db.basvara.bulkAdd(STANDARDBASVAROR.map((namn) => ({ namn, skapad: nu, andrad: nu })))
    }
    await sattMeta(db, META_INKOPSSTARTDATA, true)
  })
}

/** Perioden listan gäller. Saknas den, eller har den passerat, används i dag till och med nästa söndag. */
export function aktuellPeriod(sparad: Inkopsperiod | undefined, idag: Datum): { fran: Datum; till: Datum; sparad: boolean } {
  if (sparad && sparad.till >= idag) return { fran: sparad.fran, till: sparad.till, sparad: true }
  return { ...forvaldPeriod(idag), sparad: false }
}

export interface Period {
  fran: Datum
  till: Datum
}

/** En period att visa från en adress (`#/handla/<från>/<till>`), eller null om datumen inte är giltiga. */
export function tolkaVisadPeriod(delar: readonly string[]): Period | null {
  const [fran, till] = delar
  return fran && till && arGiltigtDatum(fran) && arGiltigtDatum(till) && fran <= till ? { fran, till } : null
}

/**
 * Underlaget för inköpslistan. Med `visa` räknas listan för den perioden, utan att den aktiva
 * (sparade) perioden ändras (V2). `aktiv` är alltid den aktiva listans period.
 */
export async function lasInkopsindata(db: StadigDatabas, idag: Datum, visa?: Period | null): Promise<Inkopsindata & { aktiv: Period }> {
  const [period, tillagningar, recept, aterkommande, egna, basvaror, kategorier, varukategorier, status] = await Promise.all([
    db.inkopsperiod.get('inkopsperiod'),
    db.tillagning.where('status').equals('planerad').toArray(),
    db.recept.toArray(),
    db.aterkommandeVara.toArray(),
    db.egenVara.toArray(),
    db.basvara.toArray(),
    db.kategori.toArray(),
    db.varukategori.toArray(),
    db.inkopsstatus.toArray(),
  ])
  const aktiv = aktuellPeriod(period, idag)
  return {
    fran: visa?.fran ?? aktiv.fran,
    till: visa?.till ?? aktiv.till,
    aktiv: { fran: aktiv.fran, till: aktiv.till },
    tillagningar,
    recept,
    aterkommande,
    egna,
    basvaror: basvaror.map((b) => b.namn),
    kategorier,
    varukategorier: new Map(varukategorier.map((v) => [v.namn, v.kategoriId])),
    status,
  }
}

export async function sattPeriod(db: StadigDatabas, fran: Datum, till: Datum, nu: string = tidpunkt()): Promise<void> {
  const fore = await db.inkopsperiod.get('inkopsperiod')
  await db.inkopsperiod.put({ id: 'inkopsperiod', fran, till, skapad: fore?.skapad ?? nu, andrad: nu })
}

/**
 * Ändrar en varas status (avbockad eller finns hemma). Ger ändringen för ångra. Mängden som visas
 * sparas per källa (V3), så att ett större behov senare frågas på nytt och en bock bara gäller det
 * inköp den gjordes för (V2). Läsning och skrivning sker i en transaktion.
 */
export async function andraVarustatus(
  db: StadigDatabas,
  rad: Varurad,
  falt: Partial<Pick<Inkopsstatus, 'avbockad' | 'finnsHemma'>>,
  nu: string = tidpunkt(),
  idag: Datum = dagensDatum(),
): Promise<Andring[]> {
  return db.transaction('rw', [db.egenVara, db.inkopsstatus, db.tillagning], async () => {
    let andringar: Andring[]
    if (rad.egenVaraId) {
      const fore = await db.egenVara.get(rad.egenVaraId)
      if (!fore) return []
      andringar = [{ tabell: 'egenVara', nyckel: fore.id, fore, efter: { ...fore, avbockad: falt.avbockad ?? fore.avbockad, andrad: nu } }]
    } else {
      const fore = await db.inkopsstatus.get(rad.nyckel)
      // Alla tillagningar som finns, även lagade: bara en raderad tillagnings bekräftelse städas bort.
      const tillagningar = new Set((await db.tillagning.toCollection().primaryKeys()) as string[])
      const efter = nyStatus(fore, rad, falt, { tillagningar, idag }, nu)
      if (fore === undefined && efter === undefined) return []
      andringar = [{ tabell: 'inkopsstatus', nyckel: rad.nyckel, fore, efter }]
    }
    await tillampa(db, andringar)
    return andringar
  })
}

export async function laggTillEgenVara(db: StadigDatabas, text: string, kategoriId: string | null, nu: string = tidpunkt()): Promise<void> {
  const t = text.trim()
  if (t === '') return
  await db.egenVara.add({ id: nyttId(), text: t, kategori: kategoriId, avbockad: false, skapad: nu, andrad: nu })
}

/** Flyttar en vara till en annan kategori. Platsen sparas, så att varan hamnar där även nästa vecka. */
export async function flyttaVara(db: StadigDatabas, rad: Varurad, kategoriId: string, nu: string = tidpunkt()): Promise<void> {
  if (rad.egenVaraId) {
    await db.egenVara.update(rad.egenVaraId, { kategori: kategoriId, andrad: nu })
    return
  }
  const namn = normaliseraNamn(rad.namn)
  const fore = await db.varukategori.get(namn)
  await db.varukategori.put({ namn, kategoriId, skapad: fore?.skapad ?? nu, andrad: nu })
}

/**
 * Börjar om listan inför nästa handling: alla avbockningar och ”finns hemma” nollställs och
 * avbockade egna varor tas bort. Ger ändringarna för ångra.
 */
export async function borjaOm(db: StadigDatabas): Promise<Andring[]> {
  const status = await db.inkopsstatus.toArray()
  const egna = (await db.egenVara.toArray()).filter((e) => e.avbockad)
  const andringar: Andring[] = [
    ...status.map((fore) => ({ tabell: 'inkopsstatus', nyckel: fore.nyckel, fore, efter: undefined })),
    ...egna.map((fore) => ({ tabell: 'egenVara', nyckel: fore.id, fore, efter: undefined })),
  ]
  await tillampa(db, andringar)
  return andringar
}

// Inställningar → Inköp

export async function flyttaKategori(db: StadigDatabas, id: string, riktning: -1 | 1, nu: string = tidpunkt()): Promise<void> {
  await db.transaction('rw', db.kategori, async () => {
    const fore = await db.kategori.toArray()
    const efter = flyttaIOrdning(fore, id, riktning)
    const andrade = efter.filter((k) => fore.find((f) => f.id === k.id)?.ordning !== k.ordning)
    await db.kategori.bulkPut(andrade.map((k) => ({ ...k, andrad: nu })))
  })
}

/** Lägger till en kategori sist, eller byter namn på en befintlig. Tomt namn sparas inte. */
export async function sparaKategori(db: StadigDatabas, id: string | null, namn: string, nu: string = tidpunkt()): Promise<void> {
  const n = namn.trim()
  if (n === '') return
  await db.transaction('rw', db.kategori, async () => {
    if (id) {
      await db.kategori.update(id, { namn: n, andrad: nu })
      return
    }
    const alla = await db.kategori.toArray()
    const ordning = alla.reduce((max, k) => Math.max(max, k.ordning + 1), 0)
    await db.kategori.add({ id: nyttId(), namn: n, ordning, skapad: nu, andrad: nu })
  })
}

/** Tar bort en kategori. Varor som låg där hamnar under Övrigt tills de flyttas. */
export async function taBortKategori(db: StadigDatabas, id: string): Promise<void> {
  await db.transaction('rw', [db.kategori, db.varukategori], async () => {
    await db.kategori.delete(id)
    await db.varukategori.filter((v) => v.kategoriId === id).delete()
  })
}

export async function laggTillBasvara(db: StadigDatabas, namn: string, nu: string = tidpunkt()): Promise<void> {
  const n = namn.trim()
  if (n === '') return
  const finns = (await db.basvara.toArray()).some((b) => normaliseraNamn(b.namn) === normaliseraNamn(n))
  if (!finns) await db.basvara.add({ namn: n, skapad: nu, andrad: nu })
}

export async function taBortBasvara(db: StadigDatabas, namn: string): Promise<void> {
  await db.basvara.delete(namn)
}

export async function sparaAterkommandeVara(
  db: StadigDatabas,
  vara: Omit<AterkommandeVara, 'id' | 'skapad' | 'andrad'> & { id: string | null },
  nu: string = tidpunkt(),
): Promise<void> {
  const namn = vara.namn.trim()
  if (namn === '') return
  const fore = vara.id ? await db.aterkommandeVara.get(vara.id) : undefined
  await db.aterkommandeVara.put({ ...vara, namn, id: fore?.id ?? nyttId(), skapad: fore?.skapad ?? nu, andrad: nu })
}

export async function taBortAterkommandeVara(db: StadigDatabas, id: string): Promise<void> {
  await db.aterkommandeVara.delete(id)
}
