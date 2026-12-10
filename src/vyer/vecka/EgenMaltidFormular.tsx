/**
 * ”Spara som min måltid”: namn, måltidstyp och kcal/protein. Används från måltidsbladet och receptsidan.
 * Tipset ”Väg en gång, aldrig mer” påminner om att en återkommande måltid kan vägas en gång.
 */
import { useState, type FormEvent } from 'react'
import type { Maltidstyp, Naring } from '../../db/typer'
import { tolkaDecimal } from '../../lib/tal'
import { MALTIDSNAMN, MALTIDSTYPER } from '../../plan/maltider'

export interface EgenMaltidFalt {
  namn: string
  typ: Maltidstyp
  beskrivning: string | null
  naring: Naring
}

const talText = (x: number | null) => (x === null ? '' : String(Math.round(x)).replace('.', ','))

export function EgenMaltidFormular({
  namn: startnamn,
  typ: starttyp,
  naring,
  knapptext = 'Spara som min måltid',
  onSpara,
}: {
  namn: string
  typ: Maltidstyp
  naring: Naring
  knapptext?: string
  onSpara: (falt: EgenMaltidFalt) => void
}) {
  const [namn, setNamn] = useState(startnamn)
  const [typ, setTyp] = useState<Maltidstyp>(starttyp)
  const [kcal, setKcal] = useState(talText(naring.kcal))
  const [protein, setProtein] = useState(talText(naring.protein))
  const [fel, setFel] = useState<string | null>(null)

  function spara(e: FormEvent) {
    e.preventDefault()
    const k = tolkaDecimal(kcal)
    const p = tolkaDecimal(protein)
    if (namn.trim() === '') return setFel('Skriv ett namn.')
    if (!k.ok || (k.varde !== null && (k.varde < 0 || k.varde > 5000))) return setFel('Skriv kcal som ett tal, eller lämna tomt.')
    if (!p.ok || (p.varde !== null && (p.varde < 0 || p.varde > 500))) return setFel('Skriv protein i gram, eller lämna tomt.')
    // Ändrade kcal eller protein gör att övriga värden inte längre hör ihop – de blir okända.
    const andrad = k.varde !== naring.kcal || p.varde !== naring.protein
    onSpara({
      namn: namn.trim(),
      typ,
      beskrivning: null,
      naring: andrad
        ? { kcal: k.varde === null ? null : Math.round(k.varde), protein: p.varde === null ? null : Math.round(p.varde), kolhydrater: null, fett: null, fiber: null }
        : naring,
    })
  }

  return (
    <form onSubmit={spara} noValidate>
      <label className="falt" style={{ marginTop: 12 }}>
        <span className="falt-etikett">Namn</span>
        <input className="inmatning" value={namn} onChange={(e) => setNamn(e.target.value)} autoComplete="off" />
      </label>
      <fieldset className="val" style={{ marginTop: 12 }}>
        <legend className="falt-etikett">Visas först vid</legend>
        <div className="val-knappar">
          {MALTIDSTYPER.map((t) => (
            <button key={t} type="button" className="val-knapp" aria-pressed={typ === t} onClick={() => setTyp(t)}>
              {MALTIDSNAMN[t]}
            </button>
          ))}
        </div>
      </fieldset>
      <div className="faltpar" style={{ marginTop: 12 }}>
        <label className="falt">
          <span className="falt-etikett">kcal</span>
          <input className="inmatning siffror" inputMode="decimal" value={kcal} onChange={(e) => setKcal(e.target.value)} />
        </label>
        <label className="falt">
          <span className="falt-etikett">Protein, g</span>
          <input className="inmatning siffror" inputMode="decimal" value={protein} onChange={(e) => setProtein(e.target.value)} />
        </label>
      </div>
      <p className="falt-hjalp">Väg en gång, aldrig mer: väg en måltid du äter ofta en enda gång och skriv in exakta värden.</p>
      {fel && <p className="felmeddelande">{fel}</p>}
      <div className="blad-fot">
        <button type="submit" className="knapp knapp-primar">
          {knapptext}
        </button>
      </div>
    </form>
  )
}
