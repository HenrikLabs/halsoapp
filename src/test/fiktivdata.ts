/**
 * Uppenbart påhittad testdata. Får aldrig ersättas med verkliga värden.
 */
import type * as T from '../db/typer'

const NU = '2027-01-10T19:30:00+01:00'
const spara = { skapad: NU, andrad: NU }

export function fiktivDagslogg(datum: string, vikt: number | null, steg: number | null): T.Dagslogg {
  return {
    ...spara,
    datum,
    vikt,
    steg,
    stegStatus: 'uppmatt',
    sovnTimmar: null,
    sovnKvalitet: null,
    energi: null,
    hunger: null,
    mattnad: null,
    foljsamhet: null,
    kommentar: null,
  }
}

export const FIKTIV_PROFIL: T.Profil = {
  ...spara,
  id: 'profil',
  langdCm: null,
  fodelsear: null,
  kon: null,
  matsal: {
    latt: { kcal: 500, protein: 30 },
    normal: { kcal: 700, protein: 40 },
    stor: { kcal: 900, protein: 50 },
  },
  sondagsdag: 7,
  kylHallbarhetDagar: 3,
}

export const FIKTIVT_PROGRAM: T.Program = {
  ...spara,
  id: 'program-test-1',
  sort: 'huvud',
  typ: 'viktnedgang',
  stabiliseringsbandKg: null,
  namn: 'Testprogram',
  beskrivning: null,
  startdatum: '2027-01-11',
  slutdatum: null,
  mal: [{ id: 'mal-1', typ: 'steg', varde: 8000, min: null, max: null, fran: null, enhet: 'steg per dag', text: 'Teststeg' }],
  vanaId: null,
  arkiverad: false,
}

export const FIKTIVT_RECEPT: T.Recept = {
  ...spara,
  id: 'recept-test-1',
  namn: 'Testgratäng',
  beskrivning: null,
  portioner: 4,
  ingredienser: [
    { namn: 'testpotatis', mangd: 800, enhet: 'g', kategori: 'Frukt och grönt', basvara: false, anteckning: null },
    { namn: 'salt', mangd: null, enhet: null, kategori: 'Kryddor', basvara: true, anteckning: 'efter smak' },
  ],
  instruktioner: ['Steg ett.', 'Steg två.'],
  aktivTidMin: 20,
  totalTidMin: null,
  naringPerPortion: { kcal: 500, protein: 48, kolhydrater: 40, fett: 15, fiber: 5 },
  tillagningssatt: 'ugn',
  forvaring: null,
  infrysning: null,
  uppvarmning: null,
  alternativ: null,
  taggar: ['vardag', 'gratäng'],
  anteckningar: null,
  betyg: null,
  favorit: false,
  kalla: 'test',
  upphovsperson: null,
  receptUrl: null,
  naringskalla: null,
  anpassning: null,
  kategori: null,
  bildfil: null,
  bildkalla: null,
  naringsstatus: 'uppskattat',
  arExempel: false,
  arkiverad: false,
}

/** Uppenbart påhittad ”bild”: ett par byte som data-URL. */
export const FIKTIV_RECEPTBILD: T.Receptbild = {
  ...spara,
  receptId: 'recept-test-1',
  bild: 'data:image/webp;base64,VGVzdGJpbGQ=',
  bredd: 720,
  hojd: 540,
  bytes: 8,
  kallfil: 'testgratang.jpg',
}

export const FIKTIV_RECEPTMINIATYR: T.Receptminiatyr = {
  ...spara,
  receptId: 'recept-test-1',
  bild: 'data:image/webp;base64,VGVzdA==',
  bytes: 12,
}

/** Ett påhittat recept med valda värden. Allt annat tas från FIKTIVT_RECEPT. */
export function fiktivtRecept(andringar: Partial<T.Recept> & { id: string; namn: string }): T.Recept {
  return { ...FIKTIVT_RECEPT, ...andringar }
}

export const FIKTIV_VANREGISTRERING: T.Vanregistrering = {
  ...spara,
  datum: '2027-01-11',
  vanaId: 'vana-test-1',
  uppfylld: true,
}

let raknare = 0
/** Unikt databasnamn per test, så att testerna inte delar data. */
export function uniktNamn(prefix = 'test'): string {
  raknare += 1
  return `${prefix}-${raknare}-${Math.random().toString(36).slice(2)}`
}

/**
 * E3 (P1, P3, K2): påhittad gryta för 4 portioner med 600 g testkött och 600 kcal per portion.
 * Oljan (20 g) nämns i två steg med mängder i texten (17 g och 3 g), som i uppdragets fynd.
 */
export const FIKTIV_TESTGRYTA: T.Recept = fiktivtRecept({
  id: 'recept-testgryta',
  namn: 'Testgryta',
  portioner: 4,
  ingredienser: [
    { namn: 'testkött', mangd: 600, enhet: 'g', kategori: 'Kött och chark', basvara: false, anteckning: null },
    { namn: 'olja', mangd: 20, enhet: 'g', kategori: 'Skafferi', basvara: true, anteckning: null },
    { namn: 'gul lök', mangd: 1, enhet: 'st', kategori: 'Frukt och grönt', basvara: false, anteckning: null },
    { namn: 'tomatpuré', mangd: 2, enhet: 'msk', kategori: 'Skafferi', basvara: false, anteckning: null },
    { namn: 'krossade tomater', mangd: 400, enhet: 'g', kategori: 'Skafferi', basvara: false, anteckning: null },
  ],
  instruktioner: [
    'Fräs löken i 17 g olja.',
    'Bryn testköttet. Tillsätt tomatpurén och de krossade tomaterna.',
    'Ringla över 3 g olja. Grädda i 225 grader i 20 minuter.',
  ],
  naringPerPortion: { kcal: 600, protein: 40, kolhydrater: 30, fett: 30, fiber: 5 },
})
