/**
 * + Lägg till (designrunda 2 avsnitt 3.3): ett ark för en dag, från Idag och från varje dag i Vecka.
 * Val: Extra, Alkohol, Mellanmål, Aktivitet, Laga och Markera dag. Varje val öppnar samma blad som tidigare.
 * ”Redan tillagt” visar dagens extra och alkohol, så att de går att ta bort utan att leta.
 */
import { useState } from 'react'
import type { StadigDatabas } from '../../db/databas'
import type { Profil } from '../../db/typer'
import { Blad } from '../../komponenter/Blad'
import { Radlank } from '../../komponenter/Byggstenar'
import type { Ikonnamn } from '../../komponenter/ikondata'
import { formateraDatum, type Datum } from '../../lib/datum'
import type { Andring, Arbetskopia, Planlage } from '../../plan/andringar'
import { dagensExtra } from '../../plan/extra'
import { Taggblad } from '../Taggblad'
import { Passblad } from '../traning/Passblad'
import { Alkoholblad, ExtraLista, Extrablad } from './Extra'
import { Maltidsblad } from './Maltidsblad'
import { Tillagningsblad } from './Tillagningsblad'

type Val = 'extra' | 'alkohol' | 'mellanmal' | 'aktivitet' | 'laga' | 'markera'
type Kor = (text: string, andring: (kopia: Arbetskopia) => string | null | void) => Promise<string | null>

const VAL: { val: Val; ikon: Ikonnamn; titel: string; sub: string }[] = [
  { val: 'extra', ikon: 'extra', titel: 'Extra', sub: 'Snacks, efterrätt, dryck eller annat' },
  { val: 'alkohol', ikon: 'alkohol', titel: 'Alkohol', sub: 'Ett tryck per dryck' },
  { val: 'mellanmal', ikon: 'mellanmal', titel: 'Mellanmål', sub: 'Portion, egen måltid eller okänt' },
  { val: 'aktivitet', ikon: 'aktivitet', titel: 'Aktivitet', sub: 'Ett pass som inte var planerat' },
  { val: 'laga', ikon: 'laga', titel: 'Laga', sub: 'Planera en tillagning den här dagen' },
  { val: 'markera', ikon: 'markera', titel: 'Markera dag', sub: 'Sjuk, resa, fest eller annat' },
]

export function LaggTill({
  db,
  datum,
  idag,
  lage,
  profil,
  kor,
  visa,
  onStang,
}: {
  db: StadigDatabas
  datum: Datum
  idag: Datum
  lage: Planlage
  profil: Profil | null | undefined
  kor: Kor
  visa: (text: string, andringar: Andring[]) => void
  onStang: () => void
}) {
  const [val, setVal] = useState<Val | null>(null)
  // D1: en kommande dag planeras ett pass, i dag och bakåt registreras det som genomfört.
  const valen = datum > idag ? VAL.map((v) => (v.val === 'aktivitet' ? { ...v, sub: 'Planera ett pass' } : v)) : VAL
  const { extra, alkohol } = dagensExtra(lage, datum)
  const harTillagt = extra.length + alkohol.length > 0

  if (val === 'extra') return <Extrablad db={db} datum={datum} visa={visa} onStang={onStang} />
  if (val === 'alkohol') return <Alkoholblad db={db} datum={datum} visa={visa} onStang={onStang} />
  if (val === 'mellanmal')
    return <Maltidsblad db={db} lage={lage} profil={profil} idag={idag} plats={{ datum, typ: 'mellanmal' }} kor={kor} onStang={onStang} />
  if (val === 'laga')
    return <Tillagningsblad db={db} lage={lage} profil={profil} idag={idag} startdatum={datum < idag ? idag : datum} kor={kor} onStang={onStang} />
  if (val === 'markera') return <Taggblad db={db} datum={datum} visa={visa} onStang={onStang} />
  if (val === 'aktivitet')
    return (
      <Passblad
        db={db}
        lage={{ sort: 'nytt', datum, idag }}
        onStang={onStang}
        onSparad={(text, andringar) => {
          onStang()
          visa(text, andringar)
        }}
      />
    )

  return (
    <Blad rubrik={`Lägg till · ${datum === idag ? 'i dag' : formateraDatum(datum, 'kort')}`} onStang={onStang}>
      <ul className="lista radlista blad-val">
        {valen.map((v) => (
          <li key={v.val}>
            <Radlank ikon={v.ikon} handling titel={v.titel} sub={v.sub} pil="ingen" onClick={() => setVal(v.val)} />
          </li>
        ))}
      </ul>
      {harTillagt && (
        <>
          <h3 className="blad-underrubrik">Redan tillagt {datum === idag ? 'i dag' : formateraDatum(datum, 'kort')}</h3>
          <div className="grupp">
            <ExtraLista db={db} lage={lage} datum={datum} visa={visa} />
          </div>
        </>
      )}
    </Blad>
  )
}
