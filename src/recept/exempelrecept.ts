/**
 * Exempelrecept – tydligt märkta (arExempel) och möjliga att ta bort med ett tryck.
 * Rimliga portioner, fullständiga ingredienslistor och näring som är uppskattningar.
 */
import type { Ingrediens, Recept } from '../db/typer'

type Ny = Omit<Recept, 'id' | 'skapad' | 'andrad'>

const i = (
  namn: string,
  mangd: number | null,
  enhet: Ingrediens['enhet'],
  kategori: string,
  extra: Partial<Ingrediens> = {},
): Ingrediens => ({ namn, mangd, enhet, kategori, basvara: false, anteckning: null, ...extra })

const bas = { basvara: true }

const GEMENSAMT = {
  anteckningar: null,
  betyg: null,
  favorit: false,
  kalla: 'Exempel',
  arExempel: true,
  arkiverad: false,
} as const

export const EXEMPELRECEPT: Ny[] = [
  {
    ...GEMENSAMT,
    namn: 'Kycklinggratäng med potatis',
    beskrivning: 'Krämig vardagsgratäng som räcker flera dagar.',
    portioner: 4,
    aktivTidMin: 20,
    totalTidMin: 60,
    ingredienser: [
      i('kycklingfilé', 600, 'g', 'Kött och chark', { anteckning: 'i bitar' }),
      i('potatis', 800, 'g', 'Frukt och grönt', { anteckning: 'tunna skivor' }),
      i('gul lök', 1, 'st', 'Frukt och grönt', { anteckning: 'finhackad' }),
      i('broccoli', 150, 'g', 'Fryst'),
      i('matlagningsgrädde 15 %', 2, 'dl', 'Mejeri och ägg'),
      i('riven ost 17 %', 100, 'g', 'Mejeri och ägg'),
      i('salt', 1, 'tsk', 'Kryddor', bas),
      i('svartpeppar', null, null, 'Kryddor', { ...bas, anteckning: 'efter smak' }),
    ],
    instruktioner: [
      'Sätt ugnen på 200 °C.',
      'Lägg potatis, lök och broccoli i en smord ugnsform.',
      'Lägg kycklingen ovanpå. Krydda med salt och peppar.',
      'Häll över grädden och strö över osten.',
      'Baka mitt i ugnen i cirka 40 minuter, tills potatisen är mjuk och kycklingen genomstekt.',
    ],
    naringPerPortion: { kcal: 500, protein: 48, kolhydrater: 40, fett: 15, fiber: 5 },
    tillagningssatt: 'ugn',
    forvaring: 'Kyl i upp till 3 dagar.',
    infrysning: 'Frys i portionslådor, håller cirka 3 månader.',
    uppvarmning: 'Mikro 3–4 minuter eller ugn 150 °C i 15 minuter.',
    alternativ: 'Byt broccoli mot blomkål.',
    taggar: ['vardag', 'gratäng', 'ugnsrätt', 'meal prep', 'proteinrikt', 'frysvänligt'],
  },
  {
    ...GEMENSAMT,
    namn: 'Chili con carne',
    beskrivning: 'Mustig gryta som blir godare dag två. Bra att laga dubbelt och frysa.',
    portioner: 6,
    aktivTidMin: 25,
    totalTidMin: 60,
    ingredienser: [
      i('nötfärs 10 %', 800, 'g', 'Kött och chark'),
      i('gul lök', 2, 'st', 'Frukt och grönt', { anteckning: 'hackad' }),
      i('vitlöksklyfta', 3, 'st', 'Frukt och grönt', { anteckning: 'pressad' }),
      i('krossade tomater', 800, 'g', 'Skafferi'),
      i('kidneybönor', 760, 'g', 'Skafferi', { anteckning: 'avrunna och sköljda' }),
      i('tomatpuré', 2, 'msk', 'Skafferi'),
      i('köttbuljongtärning', 1, 'st', 'Skafferi'),
      i('chilipulver', 2, 'tsk', 'Kryddor', bas),
      i('spiskummin', 2, 'tsk', 'Kryddor', bas),
      i('olja', 1, 'msk', 'Skafferi', bas),
      i('salt', 1, 'tsk', 'Kryddor', bas),
      i('jasminris', 4.5, 'dl', 'Skafferi'),
    ],
    instruktioner: [
      'Hetta upp oljan i en stor gryta och fräs löken och vitlöken mjuk, cirka 3 minuter.',
      'Lägg i färsen och stek den smulig.',
      'Rör ner chilipulver, spiskummin och tomatpuré och fräs en minut till.',
      'Tillsätt krossade tomater, buljongtärningen och 2 dl vatten. Låt puttra under lock i 25 minuter.',
      'Rör ner bönorna och låt dem bli varma, cirka 5 minuter. Smaka av med salt.',
      'Koka riset enligt förpackningen och servera till chilin.',
    ],
    naringPerPortion: { kcal: 620, protein: 40, kolhydrater: 72, fett: 17, fiber: 10 },
    tillagningssatt: 'gryta',
    forvaring: 'Kyl i upp till 3 dagar.',
    infrysning: 'Frys chilin och riset i portionslådor, håller cirka 3 månader.',
    uppvarmning: 'Mikro 3–4 minuter, rör om halvvägs.',
    alternativ: 'Byt hälften av färsen mot fler bönor eller linser.',
    taggar: ['vardag', 'gryta', 'meal prep', 'proteinrikt', 'frysvänligt'],
  },
  {
    ...GEMENSAMT,
    namn: 'Kycklingtacos i ugn',
    beskrivning: 'Tacos som gratineras i ugnen – lite disk och lätt att variera.',
    portioner: 4,
    aktivTidMin: 20,
    totalTidMin: 35,
    ingredienser: [
      i('kycklingfilé', 600, 'g', 'Kött och chark', { anteckning: 'i strimlor' }),
      i('gul lök', 1, 'st', 'Frukt och grönt', { anteckning: 'hackad' }),
      i('tacokrydda', 2, 'msk', 'Kryddor'),
      i('krossade tomater', 400, 'g', 'Skafferi'),
      i('majs', 150, 'g', 'Fryst'),
      i('mjuka tortillabröd', 8, 'st', 'Bröd'),
      i('riven ost 17 %', 100, 'g', 'Mejeri och ägg'),
      i('lätt crème fraiche', 1.5, 'dl', 'Mejeri och ägg'),
      i('isbergssallad', 0.5, 'st', 'Frukt och grönt', { anteckning: 'strimlad' }),
      i('olja', 1, 'msk', 'Skafferi', bas),
    ],
    instruktioner: [
      'Sätt ugnen på 225 °C.',
      'Hetta upp oljan i en stekpanna och stek kycklingen och löken tills kycklingen är genomstekt.',
      'Rör ner tacokrydda, krossade tomater och majs och låt puttra i 5 minuter.',
      'Fördela fyllningen i tortillabröden, rulla ihop dem och lägg dem tätt i en ugnsform.',
      'Strö över osten och gratinera mitt i ugnen i cirka 10 minuter.',
      'Servera med crème fraiche och salladen.',
    ],
    naringPerPortion: { kcal: 630, protein: 50, kolhydrater: 54, fett: 22, fiber: 5 },
    tillagningssatt: 'ugn',
    forvaring: 'Kyl fyllningen i upp till 3 dagar. Rulla tacosen samma dag som de äts.',
    infrysning: 'Fyllningen kan frysas.',
    uppvarmning: 'Ugn 200 °C i 10–15 minuter.',
    alternativ: 'Byt kycklingen mot nötfärs.',
    taggar: ['vardag', 'ugnsrätt', 'proteinrikt'],
  },
]
