/**
 * Dagslogg i radformat: `datum;vikt;steg`, en rad per dag. Se docs/IMPORTFORMAT.md, avsnitt 7.
 * Ren funktion – ändrar ingenting i databasen.
 */
import { arGiltigtDatum, type Datum } from './datum'
import { formateraDecimal, tolkaDecimal } from './tal'

export interface Radformatrad {
  radnummer: number
  datum: Datum
  /** null = okänt (tomt fält). */
  vikt: number | null
  steg: number | null
  varningar: string[]
}

export interface Radfel {
  radnummer: number
  text: string
  orsak: string
}

export interface Radtolkning {
  rader: Radformatrad[]
  fel: Radfel[]
}

/** Vikt utanför 30–300 kg stoppar raden i importen och i morgonregistreringen (S8). */
export const VIKTINTERVALL = { min: 30, max: 300 }

export function orimligVikt(vikt: number): string {
  return `Vikten ${formateraDecimal(vikt)} kg är orimlig (${VIKTINTERVALL.min}–${VIKTINTERVALL.max} kg) och importeras inte.`
}
export const STEGINTERVALL = { min: 0, max: 100_000 }

export function tolkaRadformat(text: string, idag: Datum): Radtolkning {
  const rader: Radformatrad[] = []
  const fel: Radfel[] = []
  const settaDatum = new Map<Datum, number>()

  text.split(/\r?\n/).forEach((radtext, index) => {
    const radnummer = index + 1
    const rad = radtext.trim()
    if (rad === '' || rad.startsWith('#')) return
    const falt = rad.split(';').map((f) => f.trim())
    if (radnummer === 1 && falt[0]?.toLowerCase() === 'datum') return // rubrikrad
    const nyttFel = (orsak: string) => fel.push({ radnummer, text: rad, orsak })

    if (falt.length > 3) return nyttFel('För många fält. Formatet är datum;vikt;steg.')
    const [datum = '', viktText = '', stegText = ''] = falt
    if (!arGiltigtDatum(datum)) return nyttFel('Datumet ska skrivas ÅÅÅÅ-MM-DD.')

    const vikt = tolkaDecimal(viktText)
    if (!vikt.ok || (vikt.varde !== null && vikt.varde <= 0)) return nyttFel(`Vikten ”${viktText}” är inget giltigt tal.`)
    const steg = tolkaDecimal(stegText)
    if (!steg.ok || (steg.varde !== null && (!Number.isInteger(steg.varde) || steg.varde < 0))) {
      return nyttFel(`Stegen ”${stegText}” är inget giltigt heltal.`)
    }
    if (vikt.varde === null && steg.varde === null) return nyttFel('Raden saknar både vikt och steg.')
    if (vikt.varde !== null && (vikt.varde < VIKTINTERVALL.min || vikt.varde > VIKTINTERVALL.max)) return nyttFel(orimligVikt(vikt.varde))

    const tidigare = settaDatum.get(datum)
    if (tidigare !== undefined) return nyttFel(`Datumet finns redan på rad ${tidigare}.`)
    settaDatum.set(datum, radnummer)

    const varningar: string[] = []
    if (steg.varde !== null && steg.varde > STEGINTERVALL.max) {
      varningar.push(`${formateraDecimal(steg.varde, 0)} steg ser orimligt ut.`)
    }
    if (datum > idag) varningar.push('Datumet ligger i framtiden.')

    rader.push({ radnummer, datum, vikt: vikt.varde, steg: steg.varde, varningar })
  })

  return { rader, fel }
}
