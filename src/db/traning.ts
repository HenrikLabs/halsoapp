/**
 * Träning, stegmål och vanor i databasen. Beräkningarna finns som rena funktioner i src/traning.
 * Ändringar som kan ångras returneras i det gemensamma formatet (src/plan/andringar.ts).
 */
import { arGiltigtDatum, idag as dagensDatum, tidpunkt, type Datum } from '../lib/datum'
import { tillampa, type Andring } from '../plan/andringar'
import { laggUtPass, markeraGenomfort, nyttPass } from '../traning/pass'
import { tillampaProgression, type Progressionsforslag } from '../traning/progression'
import { sattStegmal, stegmalVid } from '../traning/stegmal'
import { kanLaggaTillVana, MAX_AKTIVA_VANOR, nastaOrdning } from '../traning/vanor'
import { lasMeta, sattMeta, type StadigDatabas } from './databas'
import type { FysisktTest, Pass, Passstatus, Testtyp, Traningsprogram, Vana } from './typer'
import { formateraHeltal } from '../lib/tal'

export const META_BASSANG = 'bassangM'
export const META_STEGFORSLAG_AVBOJT = 'stegforslagAvbojt'
const metaProgression = (mallId: string) => `progression:${mallId}`
const metaUtlagda = (mandag: Datum) => `passUtlagda:${mandag}`

/* ---------- Planerade pass ---------- */

/**
 * Lägger ut träningsprogrammets pass för en vecka – en gång per program och vecka, så att pass som
 * flyttats eller tagits bort inte kommer tillbaka. Dagar före `idag` får inga nya pass.
 */
export async function sakerstallVeckansPass(db: StadigDatabas, mandag: Datum, idag: Datum, nu: string = tidpunkt()): Promise<number> {
  return db.transaction('rw', [db.traningsprogram, db.pass, db.meta], async () => {
    const program = (await db.traningsprogram.toArray()).filter((p) => !p.arkiverad)
    const utlagda = (await lasMeta<string[]>(db, metaUtlagda(mandag))) ?? []
    const nya = program.filter((p) => !utlagda.includes(p.id))
    if (nya.length === 0) return 0
    const pass = nya.flatMap((p) => laggUtPass(p, mandag, idag, () => crypto.randomUUID(), nu))
    if (pass.length > 0) await db.pass.bulkAdd(pass)
    await sattMeta(db, metaUtlagda(mandag), [...utlagda, ...nya.map((p) => p.id)])
    return pass.length
  })
}

/**
 * Lägger ut ett nytt eller ändrat program på nytt från och med i dag: kommande planerade pass från
 * programmet tas bort och läggs ut igen för innevarande och nästa vecka. Genomförda pass rörs aldrig.
 */
export async function laggUtProgramPaNytt(db: StadigDatabas, program: Traningsprogram, idag: Datum, mandagar: Datum[], nu: string = tidpunkt()): Promise<void> {
  const mallar = new Set(program.pass.map((m) => m.id))
  await db.transaction('rw', [db.pass, db.meta], async () => {
    const gamla = await db.pass.where('datum').aboveOrEqual(idag).filter((p) => p.status === 'planerad' && p.passmallId !== null && mallar.has(p.passmallId)).toArray()
    await db.pass.bulkDelete(gamla.map((p) => p.id))
    for (const mandag of mandagar) {
      const pass = laggUtPass(program, mandag, idag, () => crypto.randomUUID(), nu)
      if (pass.length > 0) await db.pass.bulkAdd(pass)
      const utlagda = (await lasMeta<string[]>(db, metaUtlagda(mandag))) ?? []
      if (!utlagda.includes(program.id)) await sattMeta(db, metaUtlagda(mandag), [...utlagda, program.id])
    }
  })
}

/**
 * Sparar ett importerat program. Med `ersatt` behåller programmet det gamla id:t och de gamla
 * mallarnas kommande planerade pass tas bort; genomförda pass ligger kvar. Passen läggs ut från i dag.
 */
export async function importeraTraningsprogram(
  db: StadigDatabas,
  program: Traningsprogram,
  ersatt: Traningsprogram | null,
  idag: Datum,
  mandagar: Datum[],
  nu: string = tidpunkt(),
): Promise<void> {
  const nytt = ersatt ? { ...program, id: ersatt.id, skapad: ersatt.skapad, andrad: nu } : program
  await db.transaction('rw', [db.traningsprogram, db.pass, db.handelse, db.meta], async () => {
    if (ersatt) {
      const gamla = new Set(ersatt.pass.map((m) => m.id))
      const kommande = await db.pass.where('datum').aboveOrEqual(idag).filter((p) => p.status === 'planerad' && p.passmallId !== null && gamla.has(p.passmallId)).primaryKeys()
      await db.pass.bulkDelete(kommande)
    }
    await db.traningsprogram.put(nytt)
    await laggUtProgramPaNytt(db, nytt, idag, mandagar, nu)
    await db.handelse.add({ id: crypto.randomUUID(), tidpunkt: nu, datum: idag, typ: 'import', text: `${ersatt ? 'Ersatt' : 'Importerat'} träningsprogram: ${nytt.namn}` })
  })
}

/* ---------- Pass ---------- */

const passandring = (fore: Pass | undefined, efter: Pass | undefined): Andring => ({
  tabell: 'pass',
  nyckel: (efter ?? fore)?.id ?? '',
  fore,
  efter,
})

/**
 * Ett genomfört pass måste ha ett giltigt datum senast i dag (D1). Kastas av skrivvägen; inget sparas.
 * Planerade pass och ”Blev inte av” får ligga framåt i tiden.
 */
export class FramtidaPassFel extends Error {
  constructor(datum: Datum) {
    super(`Ett genomfört pass kan inte ha datumet ${datum}. Det kan markeras som klart tidigast den dagen.`)
    this.name = 'FramtidaPassFel'
  }
}

/** Kan passet sparas som det är? Ett genomfört pass får inte ligga efter `idag` (lokal kalenderdag). */
export function kontrolleraPass(pass: Pick<Pass, 'status' | 'datum'>, idag: Datum): void {
  if (pass.status === 'genomford' && (!arGiltigtDatum(pass.datum) || pass.datum > idag)) throw new FramtidaPassFel(pass.datum)
}

/**
 * Sparar ett nytt eller ändrat pass. Returnerar ändringen för Ångra. Ett genomfört pass efter i dag
 * stoppas (`FramtidaPassFel`). `idag` är enhetens lokala kalenderdag, aldrig UTC.
 */
export async function sparaPass(db: StadigDatabas, pass: Pass, idag: Datum = dagensDatum()): Promise<Andring[]> {
  kontrolleraPass(pass, idag)
  const fore = await db.pass.get(pass.id)
  const andringar = [passandring(fore, pass)]
  await tillampa(db, andringar)
  return andringar
}

/** Nytt eget pass (genomfört). Datumet måste vara senast i dag. */
export async function registreraPass(
  db: StadigDatabas,
  datum: Datum,
  varden: Partial<Pass> & Pick<Pass, 'typ'>,
  nu: string = tidpunkt(),
  idag: Datum = dagensDatum(),
): Promise<Andring[]> {
  const pass = nyttPass(crypto.randomUUID(), datum, { ...varden, status: 'genomford' }, nu)
  kontrolleraPass(pass, idag)
  if (pass.simning) await sattMeta(db, META_BASSANG, pass.simning.bassangM)
  return sparaPass(db, pass, idag)
}

/** Nytt eget pass som planeras (D1). Kan markeras som klart den dagen. Kan ångras. */
export async function planeraPass(db: StadigDatabas, datum: Datum, varden: Partial<Pass> & Pick<Pass, 'typ'>, nu: string = tidpunkt()): Promise<Andring[]> {
  return sparaPass(db, nyttPass(crypto.randomUUID(), datum, { ...varden, status: 'planerad' }, nu))
}

/** Markerar ett pass: Klar (genomfört med de planerade värdena), Blev inte av, eller tillbaka till planerat. */
export async function markeraPass(db: StadigDatabas, id: string, status: Passstatus, nu: string = tidpunkt(), idag: Datum = dagensDatum()): Promise<Andring[]> {
  const fore = await db.pass.get(id)
  if (!fore) return []
  const efter = status === 'genomford' ? markeraGenomfort(fore, nu) : { ...fore, status, andrad: nu }
  return sparaPass(db, efter, idag)
}

/** Tar bort ett pass på riktigt (framtida plan, eller ett felregistrerat pass). Kan ångras. */
export async function taBortPass(db: StadigDatabas, id: string): Promise<Andring[]> {
  const fore = await db.pass.get(id)
  if (!fore) return []
  const andringar = [passandring(fore, undefined)]
  await tillampa(db, andringar)
  return andringar
}

export async function senasteBassang(db: StadigDatabas): Promise<number | undefined> {
  return lasMeta<number>(db, META_BASSANG)
}

/* ---------- Stegmål ---------- */

/** Sätter stegmålet från och med `datum` och loggar ändringen som händelse. Returnerar true om något ändrades. */
export async function sparaStegmal(db: StadigDatabas, programId: string, steg: number | null, datum: Datum, orsak: string | null = null, nu: string = tidpunkt()): Promise<boolean> {
  return db.transaction('rw', [db.program, db.handelse], async () => {
    const program = await db.program.get(programId)
    if (!program) throw new Error('Programmet finns inte')
    const fore = stegmalVid(program, datum)
    if (fore === steg) return false
    await db.program.put(sattStegmal(program, steg, datum, () => crypto.randomUUID(), nu))
    const text = (v: number | null) => (v === null ? 'inget mål' : `${formateraHeltal(v)} steg/dag`)
    await db.handelse.add({
      id: crypto.randomUUID(),
      tidpunkt: nu,
      datum,
      typ: 'mal',
      text: `Ändrat mål: steg ${text(steg)} (tidigare ${text(fore)})${orsak ? ` – ${orsak}` : ''}`,
    })
    return true
  })
}

export async function avbojStegforslag(db: StadigDatabas, idag: Datum): Promise<void> {
  await sattMeta(db, META_STEGFORSLAG_AVBOJT, idag)
}

export async function lasStegforslagAvbojt(db: StadigDatabas): Promise<Datum | null> {
  return (await lasMeta<Datum>(db, META_STEGFORSLAG_AVBOJT)) ?? null
}

/* ---------- Progression ---------- */

export async function lasProgressionsbeslut(db: StadigDatabas, mallIds: readonly string[]): Promise<Record<string, Datum | null>> {
  const resultat: Record<string, Datum | null> = {}
  for (const id of mallIds) resultat[id] = (await lasMeta<Datum>(db, metaProgression(id))) ?? null
  return resultat
}

/**
 * Godkänner ett progressionsförslag: passmallen ändras, kommande planerade pass av mallen får de
 * nya värdena och ändringen loggas som händelse. Genomförda pass rörs aldrig.
 */
export async function godkannProgression(db: StadigDatabas, programId: string, forslag: Progressionsforslag, idag: Datum, nu: string = tidpunkt()): Promise<void> {
  await db.transaction('rw', [db.traningsprogram, db.pass, db.handelse, db.meta], async () => {
    const program = await db.traningsprogram.get(programId)
    if (!program) throw new Error('Träningsprogrammet finns inte')
    await db.traningsprogram.put(tillampaProgression(program, forslag.efter, nu))
    const kommande = await db.pass.where('passmallId').equals(forslag.mallId).filter((p) => p.status === 'planerad' && p.datum >= idag).toArray()
    await db.pass.bulkPut(kommande.map((p) => ({ ...p, varaktighetMin: forslag.efter.varaktighetMin, ovningar: forslag.efter.ovningar.map((o) => ({ ...o })), andrad: nu })))
    await db.handelse.add({ id: crypto.randomUUID(), tidpunkt: nu, datum: idag, typ: 'traning', text: `Progression godkänd: ${forslag.andringar.join(', ')}` })
    await sattMeta(db, metaProgression(forslag.mallId), idag)
  })
}

export async function avbojProgression(db: StadigDatabas, mallId: string, idag: Datum): Promise<void> {
  await sattMeta(db, metaProgression(mallId), idag)
}

/* ---------- Fysiska tester ---------- */

export async function sparaTest(db: StadigDatabas, datum: Datum, typ: Testtyp, namn: string, varde: number, enhet: string | null, nu: string = tidpunkt()): Promise<Andring[]> {
  const test: FysisktTest = { id: crypto.randomUUID(), datum, typ, namn, varde, enhet, skapad: nu, andrad: nu }
  const andringar: Andring[] = [{ tabell: 'fysisktTest', nyckel: test.id, fore: undefined, efter: test }]
  await tillampa(db, andringar)
  return andringar
}

export async function taBortTest(db: StadigDatabas, id: string): Promise<Andring[]> {
  const fore = await db.fysisktTest.get(id)
  if (!fore) return []
  const andringar: Andring[] = [{ tabell: 'fysisktTest', nyckel: id, fore, efter: undefined }]
  await tillampa(db, andringar)
  return andringar
}

/* ---------- Vanor ---------- */

/** Lägger till en vana från och med `datum`. Högst fem aktiva. */
export async function laggTillVana(
  db: StadigDatabas,
  namn: string,
  fraga: string,
  datum: Datum,
  nu: string = tidpunkt(),
  koppling: Vana['koppling'] = null,
): Promise<string | null> {
  return db.transaction('rw', [db.vana, db.handelse], async () => {
    const vanor = await db.vana.toArray()
    if (!kanLaggaTillVana(vanor, datum)) return `Högst ${MAX_AKTIVA_VANOR} vanor kan vara aktiva samtidigt.`
    const vana: Vana = { id: crypto.randomUUID(), namn, fraga, aktivFran: datum, aktivTill: null, ordning: nastaOrdning(vanor), arkiverad: false, koppling, skapad: nu, andrad: nu }
    await db.vana.add(vana)
    await db.handelse.add({ id: crypto.randomUUID(), tidpunkt: nu, datum, typ: 'vana', text: `Ny vana: ${namn}` })
    return null
  })
}

/** Ändrar namn och fråga. Kopplingen till alkoholregistreringen ändras bara om den anges. */
export async function andraVana(
  db: StadigDatabas,
  id: string,
  namn: string,
  fraga: string,
  nu: string = tidpunkt(),
  koppling?: Vana['koppling'],
): Promise<void> {
  const vana = await db.vana.get(id)
  if (vana) await db.vana.put({ ...vana, namn, fraga, koppling: koppling === undefined ? vana.koppling : koppling, andrad: nu })
}

/**
 * Avslutar en vana. Historiken finns kvar: vanan arkiveras och gäller till och med i går, eftersom
 * frågan i morgonregistreringen gäller gårdagen. En vana som börjat i dag tas bort helt.
 */
export async function avslutaVana(db: StadigDatabas, id: string, idag: Datum, igar: Datum, nu: string = tidpunkt()): Promise<void> {
  await db.transaction('rw', [db.vana, db.vanregistrering, db.handelse], async () => {
    const vana = await db.vana.get(id)
    if (!vana) return
    const harHistorik = (await db.vanregistrering.where('vanaId').equals(id).count()) > 0
    if (vana.aktivFran >= idag && !harHistorik) await db.vana.delete(id)
    else await db.vana.put({ ...vana, aktivTill: igar < vana.aktivFran ? vana.aktivFran : igar, arkiverad: true, andrad: nu })
    await db.handelse.add({ id: crypto.randomUUID(), tidpunkt: nu, datum: idag, typ: 'vana', text: `Avslutad vana: ${vana.namn}` })
  })
}

/** Svar på vanorna för ett datum. `null` tar bort svaret (okänt). Returnerar ändringarna för Ångra. */
export async function vanandringar(db: StadigDatabas, datum: Datum, svar: Record<string, boolean | null>, nu: string = tidpunkt()): Promise<Andring[]> {
  const andringar: Andring[] = []
  for (const [vanaId, uppfylld] of Object.entries(svar)) {
    const fore = await db.vanregistrering.get([datum, vanaId])
    if ((fore?.uppfylld ?? null) === uppfylld) continue
    andringar.push({
      tabell: 'vanregistrering',
      nyckel: [datum, vanaId],
      fore,
      efter: uppfylld === null ? undefined : { datum, vanaId, uppfylld, skapad: fore?.skapad ?? nu, andrad: nu },
    })
  }
  return andringar
}
