/**
 * Fas 7b i databasen: inställningar i meta (portionsminne, extravärden, taggregler, midja, stängda
 * betygsrader), markerade dagar, betyg efter matlagning och midjemått från söndagsgenomgången.
 * Allt som användaren gör kan ångras (ändringslistor).
 */
import { tidpunkt, type Datum } from '../lib/datum'
import { tolkaExtravarden, type Extravarden } from '../plan/extra'
import { tolkaPortionsminne } from '../plan/maltider'
import { sattTagg, taBortTagg, taBortTaggPaDag, tolkaTaggregler, type Taggregler } from '../plan/taggar'
import { betygForTillagning } from '../plan/tillagning'
import { alkoholfriaAndringar } from '../traning/vanor'
import { tillampa, type Andring } from '../plan/andringar'
import { lasMeta, sattMeta, type StadigDatabas } from './databas'
import type { Dagstagg, Skala, Taggtyp } from './typer'

export const META_PORTIONSMINNE = 'portionsminne'
export const META_EXTRAVARDEN = 'extravarden'
export const META_TAGGREGLER = 'taggregler'
export const META_MIDJA_HOPPAD = 'midjaHoppad'
export const META_BETYG_STANGDA = 'betygStangda'

/* ---------- Portionsminne ---------- */

export async function lasPortionsminne(db: StadigDatabas): Promise<Record<string, number>> {
  return tolkaPortionsminne(await lasMeta(db, META_PORTIONSMINNE))
}

/** Minns senaste portionsstorlek för ett recept eller en egen måltid. */
export async function minnsPortionsstorlek(db: StadigDatabas, nyckel: string, storlek: number): Promise<void> {
  await db.transaction('rw', db.meta, async () => {
    const minne = await lasPortionsminne(db)
    if (minne[nyckel] === storlek) return
    await sattMeta(db, META_PORTIONSMINNE, { ...minne, [nyckel]: storlek })
  })
}

/* ---------- Extravärden och taggregler ---------- */

export async function lasExtravarden(db: StadigDatabas): Promise<Extravarden> {
  return tolkaExtravarden(await lasMeta(db, META_EXTRAVARDEN))
}

export async function sparaExtravarden(db: StadigDatabas, varden: Extravarden): Promise<void> {
  await sattMeta(db, META_EXTRAVARDEN, tolkaExtravarden(varden))
}

export async function lasTaggregler(db: StadigDatabas): Promise<Taggregler> {
  return tolkaTaggregler(await lasMeta(db, META_TAGGREGLER))
}

export async function sparaTaggregler(db: StadigDatabas, regler: Taggregler): Promise<void> {
  await sattMeta(db, META_TAGGREGLER, tolkaTaggregler(regler))
}

/* ---------- Alkoholfri dag ---------- */

/**
 * Efter en ändring av extra: vanor kopplade till alkoholregistreringen får Nej på dagar med
 * alkohol (och Nej tas bort när all alkohol tagits bort). Skriver och ger ändringarna.
 */
export async function uppdateraAlkoholfriaVanor(
  db: StadigDatabas,
  datum: readonly Datum[],
  /** Dagar som hade alkohol före ändringen. Bara där kan ett automatiskt Nej tas bort. */
  hadeAlkohol: readonly Datum[] = [],
  nu: string = tidpunkt(),
): Promise<Andring[]> {
  const [vanor, extra] = await Promise.all([db.vana.toArray(), db.extra.toArray()])
  if (!vanor.some((v) => v.koppling === 'alkoholfri')) return []
  const andringar: Andring[] = []
  for (const d of new Set(datum)) {
    const registreringar = await db.vanregistrering.where('datum').equals(d).toArray()
    andringar.push(...alkoholfriaAndringar(vanor, registreringar, extra, d, nu, hadeAlkohol.includes(d)))
  }
  await tillampa(db, andringar)
  return andringar
}

/* ---------- Markerade dagar ---------- */

export async function sattDagstagg(
  db: StadigDatabas,
  typ: Taggtyp,
  fran: Datum,
  till: Datum,
  text: string | null,
  nu: string = tidpunkt(),
): Promise<Andring[]> {
  const andringar = sattTagg(await db.dagstagg.toArray(), typ, fran, till, text, nu, () => crypto.randomUUID())
  await tillampa(db, andringar)
  return andringar
}

export async function taBortDagstaggPaDag(db: StadigDatabas, typ: Taggtyp, datum: Datum, nu: string = tidpunkt()): Promise<Andring[]> {
  const andringar = taBortTaggPaDag(await db.dagstagg.toArray(), typ, datum, nu, () => crypto.randomUUID())
  await tillampa(db, andringar)
  return andringar
}

export async function taBortDagstagg(db: StadigDatabas, tagg: Dagstagg): Promise<Andring[]> {
  const andringar = taBortTagg(tagg)
  await tillampa(db, andringar)
  return andringar
}

/* ---------- Betyg efter matlagning ---------- */

/**
 * Sparar betyget på tillagningen och receptet (receptets betyg blir det senaste). En anteckning
 * läggs till med datum i receptets anteckningar. Ger ändringarna för Ångra.
 */
export async function sparaBetyg(
  db: StadigDatabas,
  tillagningId: string,
  betyg: Skala,
  anteckning: string | null,
  nu: string = tidpunkt(),
): Promise<Andring[]> {
  const t = await db.tillagning.get(tillagningId)
  if (!t) return []
  const recept = await db.recept.get(t.receptId)
  const r = betygForTillagning(t, recept?.anteckningar ?? null, betyg, anteckning)
  const andringar: Andring[] = [
    { tabell: 'tillagning', nyckel: t.id, fore: t, efter: { ...t, betyg, betygAnteckning: r.betygAnteckning, andrad: nu } },
  ]
  if (recept) {
    andringar.push({ tabell: 'recept', nyckel: recept.id, fore: recept, efter: { ...recept, betyg: r.receptBetyg, anteckningar: r.receptAnteckningar, andrad: nu } })
  }
  await tillampa(db, andringar)
  return andringar
}

export async function lasStangdaBetyg(db: StadigDatabas): Promise<string[]> {
  const v = await lasMeta<unknown>(db, META_BETYG_STANGDA)
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []
}

/** Stänger raden ”Hur smakade … i går?”. Bara de senaste 20 sparas. */
export async function stangBetygsrad(db: StadigDatabas, tillagningId: string): Promise<void> {
  const stangda = await lasStangdaBetyg(db)
  await sattMeta(db, META_BETYG_STANGDA, [...stangda.filter((x) => x !== tillagningId), tillagningId].slice(-20))
}

/* ---------- Midjemått ---------- */

export async function lasMidjaHoppad(db: StadigDatabas): Promise<Datum | null> {
  const v = await lasMeta<unknown>(db, META_MIDJA_HOPPAD)
  return typeof v === 'string' ? v : null
}

export async function hoppaOverMidja(db: StadigDatabas, datum: Datum): Promise<void> {
  await sattMeta(db, META_MIDJA_HOPPAD, datum)
}

/** Sparar ett midjemått. Ger ändringarna för Ångra. */
export async function sparaMidja(db: StadigDatabas, datum: Datum, cm: number, nu: string = tidpunkt()): Promise<Andring[]> {
  const post = { id: crypto.randomUUID(), datum, typ: 'midja' as const, namn: null, cm, skapad: nu, andrad: nu }
  const andringar: Andring[] = [{ tabell: 'kroppsmatt', nyckel: post.id, fore: undefined, efter: post }]
  await tillampa(db, andringar)
  return andringar
}
