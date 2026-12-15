/** Kontroll av uppgifterna i första starten. Rena funktioner, testade. */
import { arGiltigtDatum, dagarMellan } from '../lib/datum'
import { formateraHeltal, tolkaDecimal } from '../lib/tal'

export interface Profiluppgifter {
  langdCm: number | null
  fodelsear: number | null
}

/** Målvikt i kg. Tomt = ingen målvikt. */
export function valideraMalvikt(text: string): Resultat<number | null> {
  const v = tolkaDecimal(text)
  if (!v.ok || (v.varde !== null && (v.varde < 30 || v.varde > 300))) return { ok: false, fel: 'Skriv målvikten i kilo, t.ex. 82,5.' }
  return { ok: true, varde: v.varde === null ? null : Math.round(v.varde * 10) / 10 }
}

/** Stabiliseringsbandet: ± kg kring målvikten. Tomt = förvalet. */
export function valideraBand(text: string): Resultat<number | null> {
  const v = tolkaDecimal(text)
  if (!v.ok || (v.varde !== null && (v.varde < 0.5 || v.varde > 5))) return { ok: false, fel: 'Bandet ska vara mellan 0,5 och 5 kg.' }
  return { ok: true, varde: v.varde === null ? null : Math.round(v.varde * 10) / 10 }
}

/** Golvet för energimålet i förslag, kcal per dag. */
export function valideraGolv(text: string, min: number, max: number): Resultat<number> {
  const v = tolkaDecimal(text)
  if (!v.ok || v.varde === null || !Number.isInteger(v.varde) || v.varde < min || v.varde > max) {
    return { ok: false, fel: `Golvet ska vara ett heltal mellan ${formateraHeltal(min)} och ${formateraHeltal(max)} kcal.` }
  }
  return { ok: true, varde: v.varde }
}

export type Resultat<T> = { ok: true; varde: T } | { ok: false; fel: string }

export function valideraProfil(langd: string, fodelsear: string, iAr: number): Resultat<Profiluppgifter> {
  const l = tolkaDecimal(langd)
  if (!l.ok || (l.varde !== null && (l.varde < 100 || l.varde > 250))) {
    return { ok: false, fel: 'Längden ska vara i centimeter, t.ex. 175.' }
  }
  const f = tolkaDecimal(fodelsear)
  if (!f.ok || (f.varde !== null && (!Number.isInteger(f.varde) || f.varde < iAr - 110 || f.varde > iAr - 10))) {
    return { ok: false, fel: 'Födelseåret ska skrivas med fyra siffror, t.ex. 1980.' }
  }
  return { ok: true, varde: { langdCm: l.varde, fodelsear: f.varde } }
}

export interface Programuppgifter {
  namn: string
  startdatum: string | null
  slutdatum: string | null
}

/** Ett tomt namn betyder att inget program skapas (varde: null). */
export function valideraProgram(namn: string, start: string, slut: string): Resultat<Programuppgifter | null> {
  const rensatNamn = namn.trim()
  if (rensatNamn === '') return { ok: true, varde: null }
  if (start !== '' && !arGiltigtDatum(start)) return { ok: false, fel: 'Startdagen är inte ett giltigt datum.' }
  if (slut !== '' && !arGiltigtDatum(slut)) return { ok: false, fel: 'Slutdagen är inte ett giltigt datum.' }
  if (start !== '' && slut !== '' && dagarMellan(start, slut) < 0) {
    return { ok: false, fel: 'Slutdagen kan inte vara före startdagen.' }
  }
  return { ok: true, varde: { namn: rensatNamn, startdatum: start || null, slutdatum: slut || null } }
}
