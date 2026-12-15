/** Kontroll av registreringsformuläret. Rena funktioner, testade. */
import type { Dagsloggfalt } from '../db/dagslogg'
import type { Dagslogg, Skala } from '../db/typer'
import { VIKTINTERVALL } from '../lib/radformat'
import { formateraDecimal, tolkaDecimal } from '../lib/tal'

/** Formulärets textfält. Skalor och val är redan typade. */
export interface Dagsformular {
  vikt: string
  steg: string
  stegUppskattat: boolean
  sovnTimmar: string
  sovnKvalitet: Skala | null
  energi: Skala | null
  hunger: Skala | null
  mattnad: Skala | null
  foljsamhet: Dagslogg['foljsamhet']
  kommentar: string
}

export type Formularfel = Partial<Record<'vikt' | 'steg' | 'sovnTimmar', string>>

export type Formulartolkning = { ok: true; falt: Dagsloggfalt } | { ok: false; fel: Formularfel }

/** Fyller formuläret från sparade värden. Okänt blir tomt fält. */
export function formularFran(logg: Partial<Dagslogg> | undefined): Dagsformular {
  return {
    vikt: logg?.vikt != null ? formateraDecimal(logg.vikt, 1) : '',
    steg: logg?.steg != null ? String(logg.steg) : '',
    stegUppskattat: logg?.stegStatus === 'uppskattat',
    sovnTimmar: logg?.sovnTimmar != null ? formateraDecimal(logg.sovnTimmar, logg.sovnTimmar % 1 === 0 ? 0 : 1) : '',
    sovnKvalitet: logg?.sovnKvalitet ?? null,
    energi: logg?.energi ?? null,
    hunger: logg?.hunger ?? null,
    mattnad: logg?.mattnad ?? null,
    foljsamhet: logg?.foljsamhet ?? null,
    kommentar: logg?.kommentar ?? '',
  }
}

export function tolkaFormular(f: Dagsformular): Formulartolkning {
  const fel: Formularfel = {}
  const vikt = tolkaDecimal(f.vikt)
  if (!vikt.ok || (vikt.varde !== null && (vikt.varde < VIKTINTERVALL.min || vikt.varde > VIKTINTERVALL.max))) {
    fel.vikt = `Skriv vikten i kilo, t.ex. 80,4 (${VIKTINTERVALL.min}–${VIKTINTERVALL.max} kg).`
  }
  const steg = tolkaDecimal(f.steg)
  if (!steg.ok || (steg.varde !== null && (!Number.isInteger(steg.varde) || steg.varde < 0 || steg.varde > 100_000))) {
    fel.steg = 'Skriv antal steg som ett heltal, t.ex. 6500.'
  }
  const sovn = tolkaDecimal(f.sovnTimmar)
  if (!sovn.ok || (sovn.varde !== null && (sovn.varde < 0 || sovn.varde > 24))) {
    fel.sovnTimmar = 'Skriv antal timmar, t.ex. 7,5.'
  }
  if (!vikt.ok || !steg.ok || !sovn.ok || Object.keys(fel).length > 0) return { ok: false, fel }
  const kommentar = f.kommentar.trim()
  return {
    ok: true,
    falt: {
      vikt: vikt.varde === null ? null : Math.round(vikt.varde * 10) / 10,
      steg: steg.varde,
      stegStatus: f.stegUppskattat ? 'uppskattat' : 'uppmatt',
      sovnTimmar: sovn.varde,
      sovnKvalitet: f.sovnKvalitet,
      energi: f.energi,
      hunger: f.hunger,
      mattnad: f.mattnad,
      foljsamhet: f.foljsamhet,
      kommentar: kommentar === '' ? null : kommentar,
    },
  }
}
