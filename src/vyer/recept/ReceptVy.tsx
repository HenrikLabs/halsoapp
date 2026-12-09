/** Recept-fliken med undersidor: lista, recept, kokläge, redigering och bilder. */
import { useEffect, useLayoutEffect } from 'react'
import { undervagFranHash, useHash } from '../../app/navigering'
import type { StadigDatabas } from '../../db/databas'
import { laggTillExempelreceptOmTomt } from '../../db/recept'
import { Bilder } from './Bilder'
import { Koklage } from './Koklage'
import { Receptlista } from './Receptlista'
import { Receptredigering } from './Receptredigering'
import { Receptsida } from './Receptsida'

export function ReceptVy({ db }: { db: StadigDatabas }) {
  const hash = useHash()
  const [id, under, extra, tillagningId] = undervagFranHash(hash)

  useEffect(() => {
    void laggTillExempelreceptOmTomt(db)
  }, [db])

  // Undersidor börjar högst upp. Listan återställer själv sin egen scroll.
  useLayoutEffect(() => {
    if (id) window.scrollTo(0, 0)
  }, [hash, id])

  if (!id) return <Receptlista db={db} />
  if (id === 'ny') return <Receptredigering db={db} id={null} />
  if (id === 'bilder') return <Bilder db={db} />
  if (under === 'redigera') return <Receptredigering db={db} id={id} />
  if (under === 'laga') return <Koklage db={db} id={id} portioner={extra ? Number(extra) : null} tillagningId={tillagningId ?? null} />
  return <Receptsida db={db} id={id} />
}
