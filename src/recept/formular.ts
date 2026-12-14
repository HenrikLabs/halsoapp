/** Receptredigeraren: formulär ↔ recept. Rena funktioner, testade. */
import type { Naring, Naringsstatus, Recept, Receptkategori } from '../db/typer'
import { formateraDecimal, tolkaDecimal } from '../lib/tal'
import { tolkaReceptUrl } from './import'
import { ingrediensTillRad, tolkaIngredienstext } from './ingrediensrad'
import { tolkaTaggtext } from './taggar'

export const NARINGSFALT = ['kcal', 'protein', 'kolhydrater', 'fett', 'fiber'] as const

export interface Receptformular {
  namn: string
  beskrivning: string
  portioner: string
  aktivTid: string
  totalTid: string
  ingredienser: string
  instruktioner: string
  naring: Record<(typeof NARINGSFALT)[number], string>
  taggar: string
  tillagningssatt: string
  forvaring: string
  infrysning: string
  uppvarmning: string
  alternativ: string
  anteckningar: string
  kalla: string
  upphovsperson: string
  receptUrl: string
  naringskalla: string
  anpassning: string
  /** '' = räknas fram. */
  kategori: Receptkategori | ''
  bildfil: string
  bildkalla: string
  naringsstatus: Naringsstatus
}

export type Receptformularfel = Partial<Record<'namn' | 'portioner' | 'aktivTid' | 'totalTid' | 'ingredienser' | 'naring' | 'receptUrl', string>>

const talText = (v: number | null) => (v === null ? '' : formateraDecimal(v, v % 1 === 0 ? 0 : 1).replace(/\s/g, ''))

export function formularFranRecept(r: Recept): Receptformular {
  return {
    namn: r.namn,
    beskrivning: r.beskrivning ?? '',
    portioner: talText(r.portioner),
    aktivTid: talText(r.aktivTidMin),
    totalTid: talText(r.totalTidMin),
    ingredienser: r.ingredienser.map(ingrediensTillRad).join('\n'),
    instruktioner: r.instruktioner.join('\n'),
    naring: {
      kcal: talText(r.naringPerPortion.kcal),
      protein: talText(r.naringPerPortion.protein),
      kolhydrater: talText(r.naringPerPortion.kolhydrater),
      fett: talText(r.naringPerPortion.fett),
      fiber: talText(r.naringPerPortion.fiber),
    },
    taggar: r.taggar.join(', '),
    tillagningssatt: r.tillagningssatt ?? '',
    forvaring: r.forvaring ?? '',
    infrysning: r.infrysning ?? '',
    uppvarmning: r.uppvarmning ?? '',
    alternativ: r.alternativ ?? '',
    anteckningar: r.anteckningar ?? '',
    kalla: r.kalla ?? '',
    upphovsperson: r.upphovsperson ?? '',
    receptUrl: r.receptUrl ?? '',
    naringskalla: r.naringskalla ?? '',
    anpassning: r.anpassning ?? '',
    kategori: r.kategori ?? '',
    bildfil: r.bildfil ?? '',
    bildkalla: r.bildkalla ?? '',
    naringsstatus: r.naringsstatus,
  }
}

const textEllerNull = (t: string) => (t.trim() === '' ? null : t.trim())

/**
 * Bygger receptet från formuläret. `bas` är receptet som redigeras (eller ett nytt tomt).
 * Ett redigerat exempelrecept blir ett eget recept.
 */
export function receptFranFormular(
  f: Receptformular,
  bas: Recept,
  nu: string,
): { ok: true; recept: Recept } | { ok: false; fel: Receptformularfel } {
  const fel: Receptformularfel = {}
  const namn = f.namn.trim().replace(/\s+/g, ' ')
  if (namn === '') fel.namn = 'Skriv ett namn.'

  const portioner = tolkaDecimal(f.portioner)
  if (!portioner.ok || portioner.varde === null || portioner.varde < 1 || portioner.varde > 50) {
    fel.portioner = 'Skriv antal portioner, 1–50.'
  }
  const tid = (text: string, falt: 'aktivTid' | 'totalTid') => {
    const t = tolkaDecimal(text)
    if (!t.ok || (t.varde !== null && (t.varde < 0 || t.varde > 24 * 60))) {
      fel[falt] = 'Skriv tiden i minuter.'
      return null
    }
    return t.varde === null ? null : Math.round(t.varde)
  }
  const aktivTidMin = tid(f.aktivTid, 'aktivTid')
  const totalTidMin = tid(f.totalTid, 'totalTid')

  const rader = tolkaIngredienstext(f.ingredienser, bas.ingredienser)
  if (rader.length === 0) fel.ingredienser = 'Skriv minst en ingrediens, en per rad.'

  const naring: Naring = { kcal: null, protein: null, kolhydrater: null, fett: null, fiber: null }
  for (const n of NARINGSFALT) {
    const t = tolkaDecimal(f.naring[n])
    if (!t.ok || (t.varde !== null && t.varde < 0)) fel.naring = 'Skriv näringen som tal, t.ex. 48 eller 12,5.'
    else naring[n] = t.varde
  }

  const receptUrl = tolkaReceptUrl(textEllerNull(f.receptUrl))
  if (receptUrl.varning) fel.receptUrl = 'Skriv en webbadress som börjar med https:// eller lämna fältet tomt.'

  if (Object.keys(fel).length > 0 || !portioner.ok || portioner.varde === null) return { ok: false, fel }

  const taggar = tolkaTaggtext(f.taggar)

  return {
    ok: true,
    recept: {
      ...bas,
      namn,
      beskrivning: textEllerNull(f.beskrivning),
      portioner: portioner.varde,
      aktivTidMin,
      totalTidMin,
      ingredienser: rader.map((r) => r.ingrediens),
      instruktioner: f.instruktioner.split(/\r?\n/).map((s) => s.trim()).filter(Boolean),
      naringPerPortion: naring,
      taggar,
      tillagningssatt: textEllerNull(f.tillagningssatt),
      forvaring: textEllerNull(f.forvaring),
      infrysning: textEllerNull(f.infrysning),
      uppvarmning: textEllerNull(f.uppvarmning),
      alternativ: textEllerNull(f.alternativ),
      anteckningar: textEllerNull(f.anteckningar),
      kalla: textEllerNull(f.kalla),
      upphovsperson: textEllerNull(f.upphovsperson),
      receptUrl: receptUrl.url,
      naringskalla: textEllerNull(f.naringskalla),
      anpassning: textEllerNull(f.anpassning),
      kategori: f.kategori === '' ? null : f.kategori,
      bildfil: textEllerNull(f.bildfil),
      bildkalla: textEllerNull(f.bildkalla),
      naringsstatus: f.naringsstatus,
      arExempel: false,
      andrad: nu,
    },
  }
}
