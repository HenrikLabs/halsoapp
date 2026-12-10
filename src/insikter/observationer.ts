/**
 * Observationer (INSIKTER 4.7): de senaste 14 dagarna jämförs med de 14 dagarna före. En observation
 * visas bara när förändringen är tydlig och båda perioderna har tillräckligt underlag. Inga
 * orsakssamband påstås. Perioderna slutar i går, eftersom dagen i dag inte är klar. Rena funktioner.
 */
import type { Malintervall } from '../db/program'
import type { Kroppsmatt, Pass } from '../db/typer'
import { laggTillDagar, type Datum } from '../lib/datum'
import { formateraDecimal, formateraHeltal, formateraKcal } from '../lib/tal'
import { dagarI, type Dagsdata } from './dagdata'
import { beraknaFoljsamhet } from './foljsamhet'
import { OBS_FONSTER_DAGAR } from './konstanter'
import { medel } from './statistik'

export interface Observation {
  id: string
  text: string
}

export interface Observationsunderlag {
  dagdata: ReadonlyMap<Datum, Dagsdata>
  pass: readonly Pass[]
  kroppsmatt: readonly Kroppsmatt[]
  kcalMal: (datum: Datum) => Malintervall | null
}

export interface Perioder {
  nu: { fran: Datum; till: Datum }
  fore: { fran: Datum; till: Datum }
}

/** De två perioderna som jämförs. */
export function perioder(idag: Datum): Perioder {
  const till = laggTillDagar(idag, -1)
  const fran = laggTillDagar(till, -(OBS_FONSTER_DAGAR - 1))
  return {
    nu: { fran, till },
    fore: { fran: laggTillDagar(fran, -OBS_FONSTER_DAGAR), till: laggTillDagar(fran, -1) },
  }
}

const procent = (v: number) => `${Math.round(Math.abs(v) * 100)} %`
const riktning = (okat: boolean, upp = 'ökat', ner = 'minskat') => (okat ? upp : ner)

/** Snitt av ett fält när båda perioderna har minst `min` värden. */
function snittPar(nu: Dagsdata[], fore: Dagsdata[], falt: (d: Dagsdata) => number | null, min: number): [number, number] | null {
  const a = nu.flatMap((d) => {
    const v = falt(d)
    return v === null ? [] : [v]
  })
  const b = fore.flatMap((d) => {
    const v = falt(d)
    return v === null ? [] : [v]
  })
  if (a.length < min || b.length < min) return null
  return [medel(a) as number, medel(b) as number]
}

export function observationer(u: Observationsunderlag, idag: Datum): Observation[] {
  const p = perioder(idag)
  const nuAlla = dagarI(u.dagdata, p.nu.fran, p.nu.till)
  const foreAlla = dagarI(u.dagdata, p.fore.fran, p.fore.till)
  const nu = nuAlla.filter((d) => !d.bortraknad)
  const fore = foreAlla.filter((d) => !d.bortraknad)
  const ut: Observation[] = []

  // Steg
  const steg = snittPar(nu, fore, (d) => d.steg, 7)
  if (steg) {
    const [a, b] = steg
    const andel = (a - b) / b
    if (b > 0 && Math.abs(andel) >= 0.2 && Math.abs(a - b) >= 1000) {
      ut.push({ id: 'steg', text: `Stegsnittet har ${riktning(a > b)} med ${procent(andel)} (${formateraHeltal(Math.round(b / 100) * 100)} → ${formateraHeltal(Math.round(a / 100) * 100)} per dag).` })
    }
  }

  // Följsamhet
  const fa = beraknaFoljsamhet(nuAlla, u.kcalMal)
  const fb = beraknaFoljsamhet(foreAlla, u.kcalMal)
  if (fa.andel !== null && fb.andel !== null && Math.abs(fa.andel - fb.andel) >= 0.15) {
    ut.push({ id: 'foljsamhet', text: `Följsamheten har ${riktning(fa.andel > fb.andel, 'ökat', 'sjunkit')} från ${procent(fb.andel)} till ${procent(fa.andel)}.` })
  }

  // Alkohol och extra: bara när intaget registrerats ordentligt i båda perioderna.
  const registrerat = (d: Dagsdata[]) => d.filter((x) => x.intagKomplett).length >= 7
  if (registrerat(nu) && registrerat(fore)) {
    const summa = (d: Dagsdata[], f: 'alkohol' | 'extra') => d.reduce((s, x) => ({ antal: s.antal + x[f].antal, kcal: s.kcal + x[f].kcal }), { antal: 0, kcal: 0 })
    const an = summa(nu, 'alkohol')
    const ab = summa(fore, 'alkohol')
    if (Math.abs(an.antal - ab.antal) >= 3) {
      const t = (s: { antal: number; kcal: number }) => `${s.antal} ${s.antal === 1 ? 'dryck' : 'drycker'}${s.antal > 0 ? ` ≈ ${formateraKcal(s.kcal)} kcal` : ''}`
      ut.push({ id: 'alkohol', text: `Alkohol: ${t(an)} de senaste 14 dagarna, mot ${t(ab)} de 14 dagarna före.` })
    }
    const en = summa(nu, 'extra')
    const eb = summa(fore, 'extra')
    if (Math.abs(en.antal - eb.antal) >= 3 && Math.abs(en.kcal - eb.kcal) >= Math.max(300, 0.2 * Math.max(en.kcal, eb.kcal))) {
      const t = (s: { antal: number; kcal: number }) => `${s.antal} st${s.antal > 0 ? ` ≈ ${formateraKcal(s.kcal)} kcal` : ''}`
      ut.push({ id: 'extra', text: `Extra: ${t(en)} de senaste 14 dagarna, mot ${t(eb)} de 14 dagarna före.` })
    }
  }

  // Sömn, energi och hunger
  const sovn = snittPar(nu, fore, (d) => d.sovnTimmar, 5)
  if (sovn && Math.abs(sovn[0] - sovn[1]) >= 0.5) {
    ut.push({ id: 'sovn', text: `Sömnen har ${riktning(sovn[0] > sovn[1])} från ${formateraDecimal(sovn[1], 1)} till ${formateraDecimal(sovn[0], 1)} timmar per natt.` })
  }
  for (const [id, namn, falt] of [
    ['energi', 'Energin', (d: Dagsdata) => d.energi],
    ['hunger', 'Hungern', (d: Dagsdata) => d.hunger],
  ] as const) {
    const par = snittPar(nu, fore, falt, 5)
    if (par && Math.abs(par[0] - par[1]) >= 0.7) {
      ut.push({ id, text: `${namn} har ${riktning(par[0] > par[1])} från ${formateraDecimal(par[1], 1)} till ${formateraDecimal(par[0], 1)} i snitt (skala 1–5).` })
    }
  }

  // Dagar med vikt och kompletta dagar
  const [viktNu, viktFore] = [nuAlla.filter((d) => d.vikt !== null).length, foreAlla.filter((d) => d.vikt !== null).length]
  if (foreAlla.length === OBS_FONSTER_DAGAR && Math.abs(viktNu - viktFore) >= 3) {
    ut.push({ id: 'vagningar', text: `Vikt registrerad ${viktNu} av 14 dagar, mot ${viktFore} av 14 dagarna före.` })
  }
  const [kompNu, kompFore] = [nuAlla.filter((d) => d.status === 'komplett').length, foreAlla.filter((d) => d.status === 'komplett').length]
  if (foreAlla.length === OBS_FONSTER_DAGAR && Math.abs(kompNu - kompFore) >= 3) {
    ut.push({ id: 'kompletta', text: `Kompletta dagar: ${kompNu} av 14, mot ${kompFore} av 14 dagarna före.` })
  }

  // Midja: senaste måttet i perioden mot senaste före.
  const midja = u.kroppsmatt.filter((m) => m.typ === 'midja').sort((a, b) => a.datum.localeCompare(b.datum))
  const mNu = midja.filter((m) => m.datum >= p.nu.fran && m.datum <= p.nu.till).at(-1)
  const mFore = midja.filter((m) => m.datum < p.nu.fran && m.datum >= p.fore.fran).at(-1)
  if (mNu && mFore && Math.abs(mNu.cm - mFore.cm) >= 1) {
    ut.push({ id: 'midja', text: `Midjan har ${riktning(mNu.cm > mFore.cm)} från ${formateraDecimal(mFore.cm, 1)} till ${formateraDecimal(mNu.cm, 1)} cm.` })
  }

  // Träningspass
  const genomforda = (fran: Datum, till: Datum) => u.pass.filter((x) => x.status === 'genomford' && x.datum >= fran && x.datum <= till).length
  const pa = genomforda(p.nu.fran, p.nu.till)
  const pb = genomforda(p.fore.fran, p.fore.till)
  if (Math.abs(pa - pb) >= 2 && Math.abs(pa - pb) >= 0.2 * Math.max(pa, pb)) {
    ut.push({ id: 'pass', text: `Träningspassen har ${riktning(pa > pb)} från ${pb} till ${pa} på 14 dagar.` })
  }
  return ut
}
