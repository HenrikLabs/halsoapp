/**
 * Söndagsgenomgångens steg 1: veckans milstolpar, uppföljningar som blev klara, platå och förslaget.
 * Nya förslag skapas bara här (högst ett var 14:e dag). Takten och förändringarna visas av veckosammanfattningen.
 */
import { useEffect, useRef, useState } from 'react'
import { useIdag } from '../../app/hooks'
import type { StadigDatabas } from '../../db/databas'
import { verkstallSondagsbeslut } from '../../db/forslag'
import { aktivtForslag, sondagsbeslut, type Sondagsbeslut } from '../../insikter/forslag'
import { milstolparI } from '../../insikter/milstolpar'
import { platatext } from '../../insikter/texter'
import { Avsnitt, Status, Statusrad } from '../../komponenter/Byggstenar'
import { laggTillDagar, type Datum } from '../../lib/datum'
import { useAngra } from '../vecka/stod'
import { Forslagskort } from './Forslagskort'
import type { Insiktslage } from './stod'

export function Sondagsinsikter({ db, vecka, lage }: { db: StadigDatabas; vecka: Datum; lage: Insiktslage }) {
  const idag = useIdag()
  const { visa, kvitto } = useAngra(db)
  const kord = useRef<Datum | null>(null)
  const [utvarderingar, setUtvarderingar] = useState<Sondagsbeslut['utvarderingar']>([])

  useEffect(() => {
    if (kord.current === idag) return
    kord.current = idag
    const beslut = sondagsbeslut(lage.insikter, lage.forslag, lage.installningar.golvKcal)
    setUtvarderingar(beslut.utvarderingar)
    if (beslut.inaktuella.length > 0 || beslut.utvarderingar.length > 0 || beslut.nytt) void verkstallSondagsbeslut(db, beslut, idag)
  }, [db, lage, idag])

  const i = lage.insikter
  const veckans = milstolparI(i.milstolpar, vecka, laggTillDagar(vecka, 6))
  const aktivt = aktivtForslag(lage.forslag, idag)
  const plata = platatext(i.plata)

  return (
    <>
      {(veckans.length > 0 || utvarderingar.length > 0 || plata) && (
        <Avsnitt id="sondag-insikter" titel="Insikter">
          <div className="kort kort-text">
            {veckans.length > 0 && (
              <Statusrad lodrat>
                {veckans.map((m) => (
                  <Status key={m.id} ikon="milstolpe">
                    {m.text}
                  </Status>
                ))}
              </Statusrad>
            )}
            {utvarderingar.map(({ forslag, utvardering }) => (
              <p key={forslag.id}>{utvardering.text}</p>
            ))}
            {plata && <p>{plata}</p>}
          </div>
        </Avsnitt>
      )}
      {aktivt && (
        <Avsnitt id="sondag-forslag" titel="Förslag" antal={1}>
          <Forslagskort db={db} forslag={aktivt} idag={idag} onKvitto={visa} />
        </Avsnitt>
      )}
      {kvitto}
    </>
  )
}
