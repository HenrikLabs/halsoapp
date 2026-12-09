/** Inställningar → Mat: standardmåltider, matsalsvärden, kylhållbarhet och veckomall. */
import { tidpunkt } from '../lib/datum'
import { STANDARD_VECKOMALL, type Veckomall } from '../plan/maltider'
import { lasMeta, sattMeta, type StadigDatabas } from './databas'
import { standardprofil } from './standard'
import type { Profil, Standardmaltid } from './typer'

export const META_VECKOMALL = 'veckomall'

export async function lasVeckomall(db: StadigDatabas): Promise<Veckomall> {
  return { ...STANDARD_VECKOMALL, ...(await lasMeta<Partial<Veckomall>>(db, META_VECKOMALL)) }
}

export async function sparaVeckomall(db: StadigDatabas, mall: Veckomall): Promise<void> {
  await sattMeta(db, META_VECKOMALL, mall)
}

/** Sparar en standardmåltid (ny om id saknas). Tomt namn sparas inte. Ger id. */
export async function sparaStandardmaltid(
  db: StadigDatabas,
  maltid: Omit<Standardmaltid, 'id' | 'skapad' | 'andrad' | 'arkiverad'> & { id: string | null },
  nu: string = tidpunkt(),
): Promise<string | null> {
  const namn = maltid.namn.trim()
  if (namn === '') return null
  const fore = maltid.id ? await db.standardmaltid.get(maltid.id) : undefined
  const id = fore?.id ?? crypto.randomUUID()
  await db.standardmaltid.put({
    ...maltid,
    id,
    namn,
    beskrivning: maltid.beskrivning?.trim() || null,
    arkiverad: fore?.arkiverad ?? false,
    skapad: fore?.skapad ?? nu,
    andrad: nu,
  })
  return id
}

/** Arkiverade standardmåltider föreslås inte längre, men gamla måltider som använder dem behåller sin näring. */
export async function arkiveraStandardmaltid(db: StadigDatabas, id: string, arkiverad: boolean, nu: string = tidpunkt()): Promise<void> {
  await db.standardmaltid.update(id, { arkiverad, andrad: nu })
}

export async function sparaProfilfalt(
  db: StadigDatabas,
  falt: Partial<Pick<Profil, 'matsal' | 'kylHallbarhetDagar'>>,
  nu: string = tidpunkt(),
): Promise<void> {
  await db.transaction('rw', db.profil, async () => {
    const fore = (await db.profil.get('profil')) ?? standardprofil(nu)
    await db.profil.put({ ...fore, ...falt, andrad: nu })
  })
}
