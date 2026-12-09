/** Veckorapporten för en vald vecka (#/rapport/<måndag>), nåbar från Vecka-fliken. */
import { useIdag } from '../../app/hooks'
import { ersattMed, tillbaka, undervagFranHash, useHash } from '../../app/navigering'
import type { StadigDatabas } from '../../db/databas'
import { IkonPil, IkonTillbaka, IkonVanster } from '../../komponenter/Ikoner'
import { arGiltigtDatum, formateraDatum, laggTillDagar, veckansMandag } from '../../lib/datum'
import { rapportvecka } from '../../rapport/veckodata'
import { Veckosammanfattning } from '../sondag/Veckosammanfattning'
import { RapportPanel, useVeckorapport } from './stod'

export function Rapportsida({ db }: { db: StadigDatabas }) {
  const idag = useIdag()
  const [vald] = undervagFranHash(useHash())
  const mandag = vald && arGiltigtDatum(vald) ? veckansMandag(vald) : rapportvecka(idag)
  const rapport = useVeckorapport(db, mandag)
  const sondag = laggTillDagar(mandag, 6)

  return (
    <main className="sida">
      <button type="button" className="tillbaka" onClick={() => tillbaka('vecka')}>
        <IkonTillbaka /> Tillbaka
      </button>
      <header className="sidhuvud">
        <div>
          <h1>Veckorapport</h1>
          <p className="underrubrik siffror">
            Vecka {rapport?.vecka.vecka ?? ''} · {formateraDatum(mandag, 'kort')} – {formateraDatum(sondag, 'kort')}
          </p>
        </div>
      </header>
      <div className="veckobyte">
        <button type="button" className="knapp knapp-text" onClick={() => ersattMed('rapport', laggTillDagar(mandag, -7))}>
          <IkonVanster /> Förra
        </button>
        {mandag < veckansMandag(idag) && (
          <button type="button" className="knapp knapp-text" onClick={() => ersattMed('rapport', laggTillDagar(mandag, 7))}>
            Nästa <IkonPil />
          </button>
        )}
      </div>
      {rapport && (
        <>
          <Veckosammanfattning rapport={rapport} />
          <section className="sektion">
            <h2 className="sektionsrubrik">Till coachen</h2>
            <RapportPanel db={db} rapport={rapport} />
          </section>
        </>
      )}
    </main>
  )
}
