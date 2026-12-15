/**
 * Uppenbart påhittade poster för varje tabell i databasen, i den form tabellen hade när den kom till.
 * Används av testet som öppnar en databas från varje äldre version direkt med det senaste schemat
 * (src/db/uppgradering.test.ts) och av räddningskopian (B1).
 *
 * Ny tabell i en ny schemaversion: lägg till den här med sin version. Annars blir testet rött.
 */
import { MIGRERINGAR, migreraData, type Tabelldata } from '../db/migreringar'
import { SCHEMAVERSIONER } from '../db/schema'

const NU = '2027-01-10T19:30:00+01:00'
const spara = { skapad: NU, andrad: NU }

/** Version då tabellen kom till, och påhittade poster i den versionens form. */
export const FIKTIVA_TABELLER: Record<string, { version: number; poster: object[] }> = {
  meta: {
    version: 1,
    poster: [
      { nyckel: 'onboardingKlar', varde: true },
      { nyckel: 'testnyckel', varde: { lista: [1, 2, 3] } },
    ],
  },
  profil: {
    version: 1,
    poster: [{ ...spara, id: 'profil', langdCm: 180, fodelsear: 1980, matsal: { latt: { kcal: 500, protein: 30 }, normal: { kcal: 700, protein: 40 }, stor: { kcal: null, protein: null } }, sondagsdag: 7, kylHallbarhetDagar: 3 }],
  },
  program: {
    version: 1,
    poster: [
      {
        ...spara, id: 'prog-test-huvud', sort: 'huvud', namn: 'Testprogram', beskrivning: null, startdatum: '2027-01-04', slutdatum: null,
        mal: [{ id: 'mal-test-kcal', typ: 'kcal', varde: 1900, enhet: 'kcal', text: 'Testmål' }], vanaId: null, arkiverad: false,
      },
      { ...spara, id: 'prog-test-utmaning', sort: 'utmaning', namn: 'Testutmaning', beskrivning: null, startdatum: null, slutdatum: null, mal: [], vanaId: null, arkiverad: false },
    ],
  },
  dagslogg: {
    version: 1,
    poster: [
      { ...spara, datum: '2027-01-11', vikt: 99.9, steg: 1234, stegStatus: 'uppmatt', sovnTimmar: null, sovnKvalitet: null, energi: 3, hunger: null, mattnad: null, foljsamhet: 'ja', kommentar: 'Testkommentar' },
      { ...spara, datum: '2027-01-12', vikt: null, steg: null, stegStatus: 'uppskattat', sovnTimmar: 7.5, sovnKvalitet: 4, energi: null, hunger: 2, mattnad: 5, foljsamhet: null, kommentar: null },
    ],
  },
  kroppsmatt: { version: 1, poster: [{ ...spara, id: 'matt-test-1', datum: '2027-01-11', typ: 'midja', namn: null, cm: 99.5 }] },
  recept: {
    version: 1,
    poster: [
      {
        ...spara, id: 'recept-test-a', namn: 'Testrätt A', beskrivning: null, portioner: 4,
        ingredienser: [{ namn: 'testpotatis', mangd: 800, enhet: 'g', kategori: null, basvara: false, anteckning: null }],
        instruktioner: ['Steg ett.'], aktivTidMin: 20, totalTidMin: null,
        naringPerPortion: { kcal: 500, protein: 40, kolhydrater: null, fett: null, fiber: null },
        tillagningssatt: 'ugn', forvaring: null, infrysning: null, uppvarmning: null, alternativ: null, taggar: ['vardag'],
        anteckningar: null, betyg: 4, favorit: true, kalla: 'Testkälla, näring från Livsmedelsverket', arExempel: false, arkiverad: false,
      },
      {
        ...spara, id: 'recept-test-b', namn: 'Testrätt B', beskrivning: 'Påhittad', portioner: 2, ingredienser: [], instruktioner: ['Steg.'],
        aktivTidMin: null, totalTidMin: null, naringPerPortion: { kcal: null, protein: null, kolhydrater: null, fett: null, fiber: null },
        tillagningssatt: null, forvaring: null, infrysning: null, uppvarmning: null, alternativ: null, taggar: [],
        anteckningar: null, betyg: null, favorit: false, kalla: null, arExempel: false, arkiverad: true,
      },
    ],
  },
  tillagning: {
    version: 1,
    poster: [{ ...spara, id: 'till-test-1', receptId: 'recept-test-a', receptNamn: 'Testrätt A', naringPerPortion: { kcal: 500, protein: 40, kolhydrater: null, fett: null, fiber: null }, datum: '2027-01-10', portioner: 2, status: 'lagad', lagadDatum: '2027-01-10' }],
  },
  portion: {
    version: 1,
    poster: [
      { ...spara, id: 'portion-test-1', tillagningId: 'till-test-1', plats: 'kyl', status: 'uppaten', frystDatum: null },
      { ...spara, id: 'portion-test-2', tillagningId: 'till-test-1', plats: 'frys', status: 'tillganglig', frystDatum: '2027-01-10' },
    ],
  },
  maltid: {
    version: 1,
    poster: [
      { ...spara, id: 'maltid-test-1', datum: '2027-01-10', typ: 'middag', innehall: { sort: 'portion', portionId: 'portion-test-1' }, status: 'genomford' },
      { ...spara, id: 'maltid-test-2', datum: '2027-01-11', typ: 'frukost', innehall: { sort: 'standard', standardmaltidId: 'std-test-1' }, status: 'planerad' },
      { ...spara, id: 'maltid-test-3', datum: '2027-01-11', typ: 'lunch', innehall: { sort: 'matsal', storlek: 'normal', beskrivning: null, kcal: 700, protein: 40 }, status: 'genomford' },
    ],
  },
  standardmaltid: { version: 1, poster: [{ ...spara, id: 'std-test-1', namn: 'Testfrukost', typ: 'frukost', beskrivning: null, naring: { kcal: 400, protein: 25, kolhydrater: null, fett: null, fiber: null }, arkiverad: false }] },
  inkopsperiod: { version: 1, poster: [{ ...spara, id: 'inkopsperiod', fran: '2027-01-11', till: '2027-01-17' }] },
  inkopsstatus: { version: 1, poster: [{ ...spara, nyckel: 'testpotatis', avbockad: true, finnsHemma: false }] },
  egenVara: { version: 1, poster: [{ ...spara, id: 'egen-test-1', text: 'Testvara', kategori: null, avbockad: false }] },
  aterkommandeVara: { version: 1, poster: [{ ...spara, id: 'ater-test-1', namn: 'testmjölk', mangd: 1, enhet: 'l', kategori: null, aktiv: true }] },
  basvara: { version: 1, poster: [{ ...spara, namn: 'salt' }] },
  kategori: { version: 1, poster: [{ ...spara, id: 'kat-test-1', namn: 'Testkategori', ordning: 1 }] },
  varukategori: { version: 1, poster: [{ ...spara, namn: 'testpotatis', kategoriId: 'kat-test-1' }] },
  traningsprogram: { version: 1, poster: [{ ...spara, id: 'tp-test-1', namn: 'Testträning', startdatum: '2027-01-04', slutdatum: null, pass: [], arkiverad: false }] },
  pass: {
    version: 1,
    poster: [
      { ...spara, id: 'pass-test-1', datum: '2027-01-11', typ: 'promenad', namn: 'Testpromenad', status: 'genomford', varaktighetMin: 30, distansKm: 2.5, anstrangning: 2, ovningar: [], passmallId: 'mall-test-1', anteckning: null },
      { ...spara, id: 'pass-test-2', datum: '2027-01-12', typ: 'styrka', namn: 'Teststyrka', status: 'planerad', varaktighetMin: null, distansKm: null, anstrangning: null, ovningar: [], passmallId: null, anteckning: null },
    ],
  },
  fysisktTest: { version: 1, poster: [{ ...spara, id: 'test-test-1', datum: '2027-01-11', namn: 'Testtest', varde: 10, enhet: 'st' }] },
  vana: { version: 1, poster: [{ ...spara, id: 'vana-test-1', namn: 'Testvana', fraga: 'Testfråga?', aktivFran: '2027-01-04', aktivTill: null, ordning: 1, arkiverad: false }] },
  vanregistrering: { version: 1, poster: [{ ...spara, datum: '2027-01-11', vanaId: 'vana-test-1', uppfylld: true }] },
  handelse: { version: 1, poster: [{ id: 'handelse-test-1', tidpunkt: NU, datum: '2027-01-10', typ: 'import', text: 'Testhändelse' }] },
  receptbild: { version: 2, poster: [{ ...spara, receptId: 'recept-test-a', bild: 'data:image/webp;base64,VGVzdGJpbGQ=', bredd: 720, hojd: 540, bytes: 8, kallfil: 'testratt-a.jpg' }] },
  receptminiatyr: { version: 2, poster: [{ ...spara, receptId: 'recept-test-a', bild: 'data:image/webp;base64,VGVzdA==', bytes: 4 }] },
  extra: { version: 6, poster: [{ ...spara, id: 'extra-test-1', datum: '2027-01-11', sort: 'alkohol', storlek: null, dryck: 'vin', antal: 2, kcal: 240, standardglas: 2.4, text: null }] },
  dagstagg: { version: 6, poster: [{ ...spara, id: 'tagg-test-1', typ: 'resa', fran: '2027-01-11', till: '2027-01-12', text: null }] },
  forslag: {
    version: 7,
    poster: [{ ...spara, id: 'forslag-test-1', datum: '2027-01-10', sort: 'datakvalitet', status: 'godkant', paminnFran: null, besvarad: '2027-01-10', rubrik: 'Testförslag', text: 'Påhittat.', underlag: [], andring: null, taktFore: null, utvardering: null }],
  },
}

/**
 * Påhittad data för en schemaversion: version 1-poster migreras steg för steg, och tabeller som
 * kommer till i en version får sina poster i den versionen. Resultatet har exakt den versionens tabeller.
 */
export function fiktivDataForVersion(version: number): Tabelldata {
  let data: Tabelldata = {}
  for (let v = 1; v <= version; v++) {
    if (v > 1) data = migreraData(data, v - 1, v, MIGRERINGAR)
    const schema = SCHEMAVERSIONER.find((s) => s.version === v)
    if (!schema) throw new Error(`Schemaversion ${v} saknas`)
    for (const tabell of Object.keys(schema.tabeller)) {
      const fiktiv = FIKTIVA_TABELLER[tabell]
      if (fiktiv?.version === v) data[tabell] = structuredClone(fiktiv.poster)
    }
  }
  return data
}
