/** Kontroll av uppgifterna i första starten. Rena funktioner, testade. */
import { arGiltigtDatum, dagarMellan } from '../lib/datum'
import { tolkaDecimal } from '../lib/tal'

export interface Profiluppgifter {
  langdCm: number | null
  fodelsear: number | null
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
