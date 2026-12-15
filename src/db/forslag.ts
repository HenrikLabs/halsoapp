/**
 * Förslag från insikterna i databasen. Nya förslag skapas bara i söndagsgenomgången, så att de
 * presenteras en gång i veckan. Varje svar ger en ändringslista som kan ångras.
 */
import { dagarMellan, tidpunkt, type Datum } from '../lib/datum'
import { tillampa, type Andring } from '../plan/andringar'
import { besvaraPost, godkann, nyPost, paminnPost, vantandeForslag, type Godkannande, type Sondagsbeslut } from '../insikter/forslag'
import { FORSLAG_MELLANRUM_DAGAR } from '../insikter/konstanter'
import { META_INSIKTER, tolkaInsiktsinstallningar, type Insiktsinstallningar } from '../insikter/installningar'
import { lasMeta, sattMeta, type StadigDatabas } from './databas'
import type { Forslag } from './typer'

export async function lasForslag(db: StadigDatabas): Promise<Forslag[]> {
  return db.forslag.orderBy('datum').toArray()
}

export async function lasInsiktsinstallningar(db: StadigDatabas): Promise<Insiktsinstallningar> {
  return tolkaInsiktsinstallningar(await lasMeta(db, META_INSIKTER))
}

export async function sparaInsiktsinstallningar(db: StadigDatabas, installningar: Insiktsinstallningar): Promise<void> {
  await sattMeta(db, META_INSIKTER, tolkaInsiktsinstallningar(installningar))
}

/**
 * Söndagsgenomgångens beslut: markerar förslag som inte längre stämmer, sparar utvärderingar och
 * skapar ett nytt förslag om reglerna fortfarande tillåter det (läses om i transaktionen, så att
 * två samtidiga anrop inte ger två förslag). Returnerar det nya förslaget, eller null.
 */
export async function verkstallSondagsbeslut(
  db: StadigDatabas,
  beslut: Sondagsbeslut,
  idag: Datum,
  nu: string = tidpunkt(),
): Promise<Forslag | null> {
  let skapat: Forslag | null = null
  await db.transaction('rw', db.forslag, async () => {
    for (const f of beslut.inaktuella) {
      const nu2 = await db.forslag.get(f.id)
      if (nu2 && (nu2.status === 'aktivt' || nu2.status === 'paminn')) await db.forslag.put(besvaraPost(nu2, 'inaktuellt', idag, nu))
    }
    for (const { forslag, utvardering } of beslut.utvarderingar) {
      const nu2 = await db.forslag.get(forslag.id)
      if (nu2 && nu2.utvardering === null) await db.forslag.put({ ...nu2, utvardering, andrad: nu })
    }
    if (!beslut.nytt) return
    const alla = await db.forslag.toArray()
    if (vantandeForslag(alla) || alla.some((f) => dagarMellan(f.datum, idag) < FORSLAG_MELLANRUM_DAGAR)) return
    skapat = nyPost(beslut.nytt, crypto.randomUUID(), idag, nu)
    await db.forslag.add(skapat)
  })
  return skapat
}

/** Godkänner förslaget: ändrar mål eller program enligt förslaget. Ger ändringarna för Ångra. */
export async function godkannForslag(db: StadigDatabas, forslagId: string, idag: Datum, nu: string = tidpunkt()): Promise<Godkannande | null> {
  const f = await db.forslag.get(forslagId)
  if (!f || (f.status !== 'aktivt' && f.status !== 'paminn')) return null
  const { golvKcal } = await lasInsiktsinstallningar(db)
  const g = godkann(f, await db.program.toArray(), idag, nu, () => crypto.randomUUID(), golvKcal)
  await tillampa(db, g.andringar)
  return g
}

/** Avböj eller, för tips, Uppfattat. Inget annat ändras. */
export async function avbojForslag(db: StadigDatabas, forslagId: string, idag: Datum, nu: string = tidpunkt()): Promise<Andring[]> {
  const f = await db.forslag.get(forslagId)
  if (!f) return []
  const andringar: Andring[] = [{ tabell: 'forslag', nyckel: f.id, fore: f, efter: besvaraPost(f, 'avbojt', idag, nu) }]
  await tillampa(db, andringar)
  return andringar
}

/** Påminn nästa vecka: förslaget visas igen om 7 dagar. */
export async function paminnForslag(db: StadigDatabas, forslagId: string, idag: Datum, nu: string = tidpunkt()): Promise<Andring[]> {
  const f = await db.forslag.get(forslagId)
  if (!f) return []
  const andringar: Andring[] = [{ tabell: 'forslag', nyckel: f.id, fore: f, efter: paminnPost(f, idag, nu) }]
  await tillampa(db, andringar)
  return andringar
}
