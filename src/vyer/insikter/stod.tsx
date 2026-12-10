/** Läsning och beräkning av insikterna för vyerna. */
import { useCallback, useMemo } from 'react'
import { useFraga } from '../../app/hooks'
import type { StadigDatabas } from '../../db/databas'
import type { Forslag, Handelse } from '../../db/typer'
import { beraknaInsikter, type Insikter } from '../../insikter/insikter'
import type { Insiktsinstallningar } from '../../insikter/installningar'
import { lasInsiktsunderlag } from '../../insikter/underlag'
import type { Datum } from '../../lib/datum'

export interface Insiktslage {
  insikter: Insikter
  forslag: Forslag[]
  handelser: Handelse[]
  installningar: Insiktsinstallningar
}

/** Insikterna för i dag. Läses om automatiskt när datan ändras. undefined medan det laddas. */
export function useInsikter(db: StadigDatabas, idag: Datum): Insiktslage | undefined {
  const lasning = useFraga(useCallback(() => lasInsiktsunderlag(db), [db]))
  return useMemo(() => {
    if (!lasning) return undefined
    return {
      insikter: beraknaInsikter(lasning.underlag, idag),
      forslag: lasning.forslag,
      handelser: lasning.handelser,
      installningar: lasning.underlag.installningar,
    }
  }, [lasning, idag])
}
