/** Korta texter om insikterna, gemensamma för fliken, söndagsgenomgången och veckorapporten. */
import type { Forslag } from '../db/typer'
import { formateraDatum } from '../lib/datum'
import { formateraForbranning } from '../lib/tal'
import type { Forbranningsintervall } from './forbranning'
import { medTecken, type Insikter } from './insikter'
import { midjatext, type Plata } from './plata'

const KALLA_TEXT: Record<Forbranningsintervall['kalla'], string> = {
  start: 'uppskattning från kön, ålder, längd, vikt och steg',
  blandad: 'startvärdet och dina data tillsammans',
  data: 'räknat på intag och viktförändring',
}

/** ”≈ 2 650 kcal/dag (2 500–2 800)”. Avrundat till närmaste 50 kcal: en uppskattning, inte ett exakt tal. */
export function forbranningskort(f: Forbranningsintervall): string {
  return `≈ ${formateraForbranning(f.kcal)} kcal/dag (${formateraForbranning(f.lag)}–${formateraForbranning(f.hog)})`
}

/** ”Uppskattad förbränning: ≈ 2 650 kcal/dag (2 500–2 800), räknat på intag och viktförändring.” */
export function forbranningstext(f: Forbranningsintervall): string {
  return `Uppskattad förbränning: ${forbranningskort(f)}, ${KALLA_TEXT[f.kalla]}.`
}

/** Platå eller osäkert underlag i en eller två meningar. null när det inte är aktuellt. */
export function platatext(p: Plata | null): string | null {
  if (!p || p.sort === 'ingen') return null
  const midja = p.midjaMinskadCm !== null ? ` ${midjatext(p.midjaMinskadCm)}` : ''
  if (p.sort === 'plata') {
    return `Vikten har stått still i ${p.dagarMedNoll} dagar, räknat på de enskilda vägningarna, med bra data. Trendvikten släpar efter och kan visa en liten nedgång en tid till.${midja}`
  }
  return `Takten är nära noll sedan ${p.dagarMedNoll} dagar, men underlaget är osäkert: ${p.saknas.join(', ')}.${midja}`
}

/** Förväntad takt med planen: ”Med energimålet väntas ungefär −0,4 kg/vecka.” */
export function forvantadText(i: Insikter): string | null {
  if (i.forvantadTakt === null) return null
  return `Med energimålet väntas ungefär ${medTecken(i.forvantadTakt)} kg/vecka.`
}

/** ”Bandet räknas från 3 mars.” */
export function ankartext(i: Insikter): string | null {
  return i.ankare ? `Det förväntade bandet räknas från ${formateraDatum(i.ankare.datum, 'medAr')}.` : null
}

/** Hur ett förslag besvarades, för historiken och rapporten. */
export function svarstext(f: Forslag): string {
  switch (f.status) {
    case 'aktivt':
      return 'Väntar på svar'
    case 'paminn':
      return 'Påminner nästa vecka'
    case 'godkant':
      return f.andring ? 'Godkänt' : 'Uppfattat'
    case 'avbojt':
      return 'Avböjt'
    case 'inaktuellt':
      return 'Inte längre aktuellt'
  }
}

/** ”Troligen mellan −0,5 och −0,8 kg per vecka”: från den långsammaste till den snabbaste takten. */
export function taktintervalltext(t: { kgPerVecka: number; lag: number; hog: number }): string {
  const [a, b] = t.kgPerVecka < 0 ? [t.hog, t.lag] : [t.lag, t.hog]
  return `Troligen mellan ${medTecken(a)} och ${medTecken(b)} kg per vecka`
}

/** Utvärderingen som en kort rad: ”takten nu −0,6, före −0,3”. null utan båda takterna. */
export function utvarderingskort(f: Forslag): string | null {
  const efter = f.utvardering?.taktEfter
  if (!efter || !f.taktFore) return null
  return `takten nu ${medTecken(efter.kgPerVecka)}, före ${medTecken(f.taktFore.kgPerVecka)}`
}
