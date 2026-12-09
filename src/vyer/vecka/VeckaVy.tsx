/** Vecka-fliken med undersidor: veckan, kyl och frys, och en tillagning. */
import { useLayoutEffect } from 'react'
import { undervagFranHash, useHash } from '../../app/navigering'
import type { StadigDatabas } from '../../db/databas'
import { KylFrys } from './KylFrys'
import { Tillagningssida } from './Tillagningssida'
import { Veckoplan } from './Veckoplan'

export function VeckaVy({ db }: { db: StadigDatabas }) {
  const hash = useHash()
  const [under, id] = undervagFranHash(hash)

  useLayoutEffect(() => {
    if (under) window.scrollTo(0, 0)
  }, [hash, under])

  if (under === 'kyl') return <KylFrys db={db} />
  if (under === 'tillagning' && id) return <Tillagningssida db={db} id={id} />
  return <Veckoplan db={db} />
}
