/**
 * Sparar energi- och proteinmål på programmet och loggar ändringen som händelse (syns i veckorapporten).
 * Ändras energimålet för hand tas kommande steg (t.ex. en upptrappning) bort – formuläret säger det.
 */
import { tidpunkt, type Datum } from '../lib/datum'
import type { StadigDatabas } from './databas'
import { formateraVikt } from '../lib/tal'
import { kommandeMal, malVid, maltext, naringsmal, sattMalvikt, sattNaringsmal, utanKommandeMal, type Malintervall, type Naringsmaltyp } from './program'
import { nyttProgram, standardprofil } from './standard'
import type { Handelse, Profil, Programtyp } from './typer'

const lika = (a: Malintervall | null, b: Malintervall | null) => a?.min === b?.min && a?.max === b?.max

/** Sparar målen från och med `datum`. Returnerar antalet mål som ändrades. */
export async function sparaNaringsmal(
  db: StadigDatabas,
  programId: string,
  nya: Record<Naringsmaltyp, Malintervall | null>,
  datum: Datum,
  nu: string = tidpunkt(),
): Promise<number> {
  let antal = 0
  await db.transaction('rw', [db.program, db.handelse], async () => {
    let program = await db.program.get(programId)
    if (!program) throw new Error('Programmet finns inte')
    const fore = naringsmal(program, datum)
    const handelser: Handelse[] = []
    for (const typ of ['kcal', 'protein'] as const) {
      if (lika(fore[typ], nya[typ])) continue
      const kommande = kommandeMal(program, typ, datum).length
      program = utanKommandeMal(program, typ, datum, nu)
      program = sattNaringsmal(program, typ, nya[typ], datum, () => crypto.randomUUID(), nu)
      handelser.push({
        id: crypto.randomUUID(),
        tidpunkt: nu,
        datum,
        typ: 'mal',
        text:
          `Ändrat mål: ${typ === 'kcal' ? 'energi' : 'protein'} ${maltext(typ, nya[typ])} (tidigare ${maltext(typ, fore[typ])})` +
          (kommande > 0 ? `. ${kommande === 1 ? 'Ett kommande steg' : `${kommande} kommande steg`} togs bort.` : ''),
      })
    }
    if (handelser.length === 0) return
    await db.program.put(program)
    await db.handelse.bulkAdd(handelser)
    antal = handelser.length
  })
  return antal
}

const viktText = (kg: number | null) => (kg === null ? 'ingen' : `${formateraVikt(kg)} kg`)

/** Sparar målvikten från och med `datum` och loggar ändringen. Returnerar true om något ändrades. */
export async function sparaMalvikt(db: StadigDatabas, programId: string, kg: number | null, datum: Datum, nu: string = tidpunkt()): Promise<boolean> {
  let andrad = false
  await db.transaction('rw', [db.program, db.handelse], async () => {
    const program = await db.program.get(programId)
    if (!program) throw new Error('Programmet finns inte')
    const fore = malVid(program, 'vikt', datum)?.varde ?? null
    if (fore === kg) return
    await db.program.put(sattMalvikt(program, kg, datum, () => crypto.randomUUID(), nu))
    await db.handelse.add({ id: crypto.randomUUID(), tidpunkt: nu, datum, typ: 'mal', text: `Ändrat mål: målvikt ${viktText(kg)} (tidigare ${viktText(fore)})` })
    andrad = true
  })
  return andrad
}

/** Skapar ett huvudprogram som börjar i dag, för den som hoppade över programmet i introduktionen. */
export async function skapaHuvudprogram(db: StadigDatabas, namn: string, datum: Datum, nu: string = tidpunkt()): Promise<string> {
  const id = crypto.randomUUID()
  await db.transaction('rw', [db.program, db.handelse], async () => {
    await db.program.put(nyttProgram(id, namn, datum, null, nu))
    await db.handelse.add({ id: crypto.randomUUID(), tidpunkt: nu, datum, typ: 'program', text: `Nytt program: ${namn}` })
  })
  return id
}

const PROGRAMTYP_TEXT: Record<Programtyp, string> = { viktnedgang: 'viktnedgång', stabilisering: 'stabilisering', annat: 'annat' }

/** Sparar programtyp och stabiliseringsband. En ändrad typ loggas som händelse. */
export async function sparaProgramtyp(
  db: StadigDatabas,
  programId: string,
  typ: Programtyp | null,
  bandKg: number | null,
  datum: Datum,
  nu: string = tidpunkt(),
): Promise<boolean> {
  let andrad = false
  await db.transaction('rw', [db.program, db.handelse], async () => {
    const program = await db.program.get(programId)
    if (!program) throw new Error('Programmet finns inte')
    if (program.typ === typ && program.stabiliseringsbandKg === bandKg) return
    await db.program.put({ ...program, typ, stabiliseringsbandKg: bandKg, andrad: nu })
    if (program.typ !== typ) {
      await db.handelse.add({ id: crypto.randomUUID(), tidpunkt: nu, datum, typ: 'program', text: `Programtyp: ${typ ? PROGRAMTYP_TEXT[typ] : 'inte angiven'}` })
    }
    andrad = true
  })
  return andrad
}

/** Sparar kön, födelseår och längd (används för förbränningens startvärde). */
export async function sparaKroppsuppgifter(db: StadigDatabas, uppgifter: Pick<Profil, 'kon' | 'fodelsear' | 'langdCm'>, nu: string = tidpunkt()): Promise<void> {
  await db.transaction('rw', db.profil, async () => {
    const p = (await db.profil.get('profil')) ?? standardprofil(nu)
    await db.profil.put({ ...p, ...uppgifter, andrad: nu })
  })
}
