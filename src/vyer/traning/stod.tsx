/** Gemensamt för träningsvyerna: utläggning av planerade pass och raden för ett pass. */
import { useEffect } from 'react'
import type { StadigDatabas } from '../../db/databas'
import { sakerstallVeckansPass } from '../../db/traning'
import type { Pass } from '../../db/typer'
import { IkonPasstyp } from '../../komponenter/Ikoner'
import { Markor } from '../../komponenter/Markor'
import { laggTillDagar, veckansMandag, type Datum } from '../../lib/datum'
import { ANSTRANGNING_TEXT, passdetaljer } from '../../traning/pass'

/** Lägger ut träningsprogrammets pass för innevarande och nästa vecka (en gång per vecka och program). */
export function usePassutlaggning(db: StadigDatabas, idag: Datum): void {
  useEffect(() => {
    const mandag = veckansMandag(idag)
    void sakerstallVeckansPass(db, mandag, idag).then(() => sakerstallVeckansPass(db, laggTillDagar(mandag, 7), idag))
  }, [db, idag])
}

/** Status som markör: fylld = genomfört, ring = planerat, streck = blev inte av. */
export function passmarkor(pass: Pass) {
  return <Markor status={pass.status === 'genomford' ? 'aten' : pass.status === 'planerad' ? 'planerad' : 'tom'} />
}

const STATUSTEXT = { genomford: 'genomfört', planerad: 'planerat', ej_genomford: 'blev inte av' } as const

/** Passets innehåll på en rad: ikon, namn och detaljer. */
export function Passinnehall({ pass }: { pass: Pass }) {
  const detaljer = passdetaljer(pass)
  if (pass.anstrangning !== null && pass.status === 'genomford') detaljer.push(ANSTRANGNING_TEXT[pass.anstrangning].toLocaleLowerCase('sv'))
  return (
    <>
      <span className="radikon">
        <IkonPasstyp typ={pass.typ} />
      </span>
      <span className={`radtext ${pass.status === 'planerad' ? 'planerat' : pass.status === 'ej_genomford' ? 'ej-aten' : ''}`}>
        {pass.namn}
        <small className="siffror">
          <span className="dold">{STATUSTEXT[pass.status]}. </span>
          {pass.status === 'ej_genomford' ? 'Blev inte av' : detaljer.join(' · ') || (pass.status === 'planerad' ? 'Planerat' : 'Genomfört')}
        </small>
      </span>
    </>
  )
}
