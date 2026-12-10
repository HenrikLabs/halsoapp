/**
 * Söndagsgenomgångens steg 1: insikterna i kort form, veckans milstolpar, förslaget och
 * uppföljningar som blev klara. Nya förslag skapas bara här (högst ett var 14:e dag).
 */
import { useEffect, useRef, useState } from 'react'
import { useIdag } from '../../app/hooks'
import type { StadigDatabas } from '../../db/databas'
import { verkstallSondagsbeslut } from '../../db/forslag'
import { aktivtForslag, sondagsbeslut, type Sondagsbeslut } from '../../insikter/forslag'
import { byggsUpp } from '../../insikter/insikter'
import { milstolparI } from '../../insikter/milstolpar'
import { forbranningstext, platatext } from '../../insikter/texter'
import { hashForVy } from '../../app/navigering'
import { laggTillDagar, type Datum } from '../../lib/datum'
import { useAngra } from '../vecka/stod'
import { Forslagskort } from './Forslagskort'
import { useInsikter } from './stod'

export function Sondagsinsikter({ db, vecka }: { db: StadigDatabas; vecka: Datum }) {
  const idag = useIdag()
  const lage = useInsikter(db, idag)
  const { visa, kvitto } = useAngra(db)
  const kord = useRef<Datum | null>(null)
  const [utvarderingar, setUtvarderingar] = useState<Sondagsbeslut['utvarderingar']>([])

  useEffect(() => {
    if (!lage || kord.current === idag) return
    kord.current = idag
    const beslut = sondagsbeslut(lage.insikter, lage.forslag, lage.installningar.golvKcal)
    setUtvarderingar(beslut.utvarderingar)
    if (beslut.inaktuella.length > 0 || beslut.utvarderingar.length > 0 || beslut.nytt) void verkstallSondagsbeslut(db, beslut, idag)
  }, [db, lage, idag])

  if (!lage) return null
  const i = lage.insikter
  const veckans = milstolparI(i.milstolpar, vecka, laggTillDagar(vecka, 6))
  const aktivt = aktivtForslag(lage.forslag, idag)
  const plata = platatext(i.plata)

  return (
    <section className="sektion" aria-labelledby="rubrik-sondag-insikter">
      <h2 id="rubrik-sondag-insikter" className="sektionsrubrik">
        Insikter
      </h2>
      {byggsUpp(i) ? (
        <p className="brodtext">
          Insikterna byggs upp. <a href={hashForVy('utveckling', 'insikter')}>Se vad som samlas in</a>.
        </p>
      ) : (
        <>
          <p className="insikt-status">{i.status}</p>
          {plata && <p className="brodtext">{plata}</p>}
        </>
      )}
      {i.forbranning && <p className="graf-fot">{forbranningstext(i.forbranning)}</p>}
      {i.observationer.length > 0 && (
        <ul className="lista sondag-insikter">
          {i.observationer.slice(0, 3).map((o) => (
            <li key={o.id} className="listrad">
              {o.text}
            </li>
          ))}
        </ul>
      )}
      {veckans.length > 0 && (
        <ul className="lista sondag-insikter">
          {veckans.map((m) => (
            <li key={m.id} className="listrad">
              {m.text}
            </li>
          ))}
        </ul>
      )}
      {utvarderingar.map(({ forslag, utvardering }) => (
        <p key={forslag.id} className="brodtext">
          {utvardering.text}
        </p>
      ))}
      {aktivt && <Forslagskort db={db} forslag={aktivt} idag={idag} onKvitto={visa} />}
      {kvitto}
    </section>
  )
}
