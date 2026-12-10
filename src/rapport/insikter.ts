/** Avsnittet ”Insikter” i veckorapporten. Rena funktioner. */
import type { Forslag } from '../db/typer'
import { formateraDatum, type Datum } from '../lib/datum'
import { byggsUpp, datakvalitetstext, PLANJAMFORELSE_TEXT, type Insikter } from '../insikter/insikter'
import { forbranningstext, forvantadText, platatext, svarstext } from '../insikter/texter'

/** Raderna (markdown-punkter och stycken) för veckan mandag–sondag. */
export function rapportinsikter(i: Insikter, forslag: readonly Forslag[], mandag: Datum, sondag: Datum): string[] {
  const ut: string[] = []
  if (byggsUpp(i)) {
    ut.push('Insikterna byggs upp. Det här samlas in:')
    for (const r of i.insamling.filter((x) => !x.klar)) ut.push(`- ${r.namn}: ${r.framsteg}${r.nar ? `, tillgänglig ${r.nar}` : ''}`)
  } else {
    ut.push(`- **Läge:** ${i.status}`)
  }
  if (i.forbranning) ut.push(`- ${forbranningstext(i.forbranning)}`)
  const forvantad = forvantadText(i)
  if (forvantad && i.planjamforelse) ut.push(`- **Förväntat mot faktiskt:** ${forvantad} Den faktiska takten är ${PLANJAMFORELSE_TEXT[i.planjamforelse]}.`)
  const plata = platatext(i.plata)
  if (plata) ut.push(`- ${plata}`)
  if (i.prognos?.sort === 'visas') ut.push(`- **Prognos:** ${i.prognos.text}`)
  if (i.observationer.length > 0) {
    ut.push('', 'Senaste två veckorna jämfört med de två före:')
    for (const o of i.observationer) ut.push(`- ${o.text}`)
  }
  const iVeckan = (d: Datum | null) => d !== null && d >= mandag && d <= sondag
  const veckansForslag = forslag.filter((f) => iVeckan(f.datum) || iVeckan(f.besvarad))
  const utvarderade = forslag.filter((f) => f.utvardering && iVeckan(f.utvardering.datum))
  if (veckansForslag.length > 0 || utvarderade.length > 0) ut.push('')
  for (const f of veckansForslag) ut.push(`- **Förslag ${formateraDatum(f.datum, 'kort')}:** ${f.rubrik}. ${f.text} Svar: ${svarstext(f).toLowerCase()}.`)
  for (const f of utvarderade) ut.push(`- **Uppföljning:** ${f.utvardering?.text ?? ''}`)
  ut.push('', `${datakvalitetstext(i.datakvalitet)} Markerade dagar och datakvalitet för veckan står längre ner.`)
  ut.push('Insikterna är appens egna beräkningar och uppskattningar, inte medicinska råd.')
  return ut
}
