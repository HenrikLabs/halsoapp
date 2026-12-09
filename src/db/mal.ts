/** Sparar energi- och proteinmål på programmet och loggar ändringen som händelse (syns i veckorapporten). */
import { tidpunkt, type Datum } from '../lib/datum'
import type { StadigDatabas } from './databas'
import { maltext, naringsmal, sattNaringsmal, type Malintervall, type Naringsmaltyp } from './program'
import { nyttProgram } from './standard'
import type { Handelse } from './typer'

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
      program = sattNaringsmal(program, typ, nya[typ], datum, () => crypto.randomUUID(), nu)
      handelser.push({
        id: crypto.randomUUID(),
        tidpunkt: nu,
        datum,
        typ: 'mal',
        text: `Ändrat mål: ${typ === 'kcal' ? 'energi' : 'protein'} ${maltext(typ, nya[typ])} (tidigare ${maltext(typ, fore[typ])})`,
      })
    }
    if (handelser.length === 0) return
    await db.program.put(program)
    await db.handelse.bulkAdd(handelser)
    antal = handelser.length
  })
  return antal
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
