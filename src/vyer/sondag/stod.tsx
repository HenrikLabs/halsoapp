/** Söndagsgenomgångens läge i databasen, och raden som leder tillbaka till den. */
import { useCallback } from 'react'
import { useFraga, useIdag } from '../../app/hooks'
import { gaTill } from '../../app/navigering'
import { sattMeta, type StadigDatabas } from '../../db/databas'
import { IkonPil } from '../../komponenter/Ikoner'
import { ANTAL_STEG, META_SONDAGSFLODE, pagar, startaFlode, tolkaFlode, type Sondagsflode } from '../../sondag/flode'

/** Sparat läge, null om inget finns. undefined medan det läses. */
export function useSondagsflode(db: StadigDatabas): Sondagsflode | null | undefined {
  return useFraga(useCallback(() => db.meta.get(META_SONDAGSFLODE).then((m) => tolkaFlode(m?.varde)), [db]))
}

export function sparaFlode(db: StadigDatabas, f: Sondagsflode): Promise<void> {
  return sattMeta(db, META_SONDAGSFLODE, f)
}

/** Startar en ny genomgång och öppnar den. */
export async function startaGenomgang(db: StadigDatabas, idag: string): Promise<void> {
  await sparaFlode(db, startaFlode(idag))
  gaTill('sondag')
}

/** Visas överst i Vecka, Handla och Importera medan genomgången pågår. */
export function SondagRad({ db }: { db: StadigDatabas }) {
  const idag = useIdag()
  const f = useSondagsflode(db)
  if (!f || !pagar(f, idag)) return null
  return (
    <button type="button" className="sondagrad" onClick={() => gaTill('sondag')}>
      <span>
        Söndagsgenomgång <span className="siffror">{f.steg}/{ANTAL_STEG}</span>
      </span>
      <span className="sondagrad-atgard">
        Tillbaka <IkonPil />
      </span>
    </button>
  )
}
