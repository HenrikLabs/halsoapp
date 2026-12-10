/** Läser allt som insikterna bygger på, i en läsning (används i en liveQuery). */
import type { StadigDatabas } from '../db/databas'
import { lasForslag, lasInsiktsinstallningar } from '../db/forslag'
import { lasTaggregler } from '../db/intag'
import type { Forslag, Handelse } from '../db/typer'
import { lasPlanlage } from '../plan/andringar'
import type { Insiktsunderlag } from './insikter'

export interface Insiktslasning {
  underlag: Insiktsunderlag
  forslag: Forslag[]
  /** Plan- och måländringar, för grafen. */
  handelser: Handelse[]
}

export async function lasInsiktsunderlag(db: StadigDatabas): Promise<Insiktslasning> {
  const [dagsloggar, program, lage, taggar, regler, kroppsmatt, pass, tester, profil, installningar, forslag, handelser] = await Promise.all([
    db.dagslogg.toArray(),
    db.program.toArray(),
    lasPlanlage(db),
    db.dagstagg.toArray(),
    lasTaggregler(db),
    db.kroppsmatt.toArray(),
    db.pass.toArray(),
    db.fysisktTest.toArray(),
    db.profil.get('profil'),
    lasInsiktsinstallningar(db),
    lasForslag(db),
    db.handelse.toArray(),
  ])
  return {
    underlag: { dagsloggar, program, lage, taggar, regler, kroppsmatt, pass, tester, profil: profil ?? null, installningar },
    forslag,
    handelser: handelser.filter((h) => h.typ === 'mal' || h.typ === 'program'),
  }
}
