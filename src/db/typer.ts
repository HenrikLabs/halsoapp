/**
 * Typer för databasen. Speglar docs/DATAMODELL.md.
 * Namn i camelCase utan å, ä och ö. Saknat värde är null – aldrig 0.
 */
import type { Datum } from '../lib/datum'

/** Tidpunkt i ISO 8601 med tidszon, se tidpunkt() i src/lib/datum.ts. */
export type Tidpunkt = string

export type Vardestatus = 'uppmatt' | 'uppskattat' | 'planerat' | 'prognos'

export interface Spara {
  skapad: Tidpunkt
  andrad: Tidpunkt
}

export interface Meta {
  nyckel: string
  varde: unknown
}

export interface MatsalVarden {
  kcal: number | null
  protein: number | null
}

export interface Profil extends Spara {
  id: 'profil'
  langdCm: number | null
  fodelsear: number | null
  /** För startvärdet av förbränningen (Mifflin–St Jeor). Frivilligt. (Schemaversion 7.) */
  kon: Kon | null
  matsal: { latt: MatsalVarden; normal: MatsalVarden; stor: MatsalVarden }
  /** Dag för söndagsgenomgången, ISO 1–7 (7 = söndag). */
  sondagsdag: number
  kylHallbarhetDagar: number
}

export type Kon = 'man' | 'kvinna'

export type Maltyp = 'vikt' | 'steg' | 'kcal' | 'protein' | 'pass' | 'vana' | 'annat'

export interface Mal {
  id: string
  typ: Maltyp
  /** Ett enskilt målvärde. */
  varde: number | null
  /** Nedre gräns för ett intervall, t.ex. 1 800 kcal. (Schemaversion 4.) */
  min: number | null
  /** Övre gräns för ett intervall, t.ex. 2 000 kcal. (Schemaversion 4.) */
  max: number | null
  /** Dagen målet gäller från. Ett nytt mål av samma typ ersätter det gamla från sin dag; gamla veckor behåller sitt mål. null = sedan programmets start. (Schemaversion 4.) */
  fran: Datum | null
  enhet: string | null
  text: string
}

export type Programtyp = 'viktnedgang' | 'stabilisering' | 'annat'

export interface Program extends Spara {
  id: string
  sort: 'huvud' | 'utmaning'
  /** Vad programmet går ut på. Styr insikterna. null = inte angivet (utmaningar). (Schemaversion 7.) */
  typ: Programtyp | null
  /** Stabilisering: bandet runt målvikten i kg, ±. null = förvalt 1,5. (Schemaversion 7.) */
  stabiliseringsbandKg: number | null
  namn: string
  beskrivning: string | null
  startdatum: Datum | null
  slutdatum: Datum | null
  mal: Mal[]
  vanaId: string | null
  arkiverad: boolean
}

export type Skala = 1 | 2 | 3 | 4 | 5

export interface Dagslogg extends Spara {
  datum: Datum
  vikt: number | null
  steg: number | null
  stegStatus: 'uppmatt' | 'uppskattat'
  sovnTimmar: number | null
  sovnKvalitet: Skala | null
  energi: Skala | null
  hunger: Skala | null
  mattnad: Skala | null
  foljsamhet: 'ja' | 'delvis' | 'nej' | null
  kommentar: string | null
}

export interface Kroppsmatt extends Spara {
  id: string
  datum: Datum
  typ: 'midja' | 'hoft' | 'brost' | 'lar' | 'overarm' | 'annat'
  namn: string | null
  cm: number
}

export type Enhet = 'g' | 'kg' | 'ml' | 'dl' | 'l' | 'msk' | 'tsk' | 'krm' | 'st'

export interface Ingrediens {
  namn: string
  mangd: number | null
  enhet: Enhet | null
  kategori: string | null
  basvara: boolean
  anteckning: string | null
}

export interface Naring {
  kcal: number | null
  protein: number | null
  kolhydrater: number | null
  fett: number | null
  fiber: number | null
}

export interface Recept extends Spara {
  id: string
  namn: string
  beskrivning: string | null
  portioner: number
  ingredienser: Ingrediens[]
  instruktioner: string[]
  aktivTidMin: number | null
  totalTidMin: number | null
  naringPerPortion: Naring
  tillagningssatt: string | null
  forvaring: string | null
  infrysning: string | null
  uppvarmning: string | null
  alternativ: string | null
  taggar: string[]
  anteckningar: string | null
  betyg: Skala | null
  favorit: boolean
  /** Receptets källa, t.ex. ”RecipeTin Eats”, ”AI-coach” eller ”Egen”. (Före schemaversion 8 även näringens källa.) */
  kalla: string | null
  /** Den som skrev originalreceptet. (Schemaversion 8.) */
  upphovsperson: string | null
  /** Länk till originalet, bara http eller https. Öppnas när användaren trycker – appen hämtar aldrig något. (Schemaversion 8.) */
  receptUrl: string | null
  /** Var näringsvärdena kommer ifrån, t.ex. ”Matvaretabellen”. (Schemaversion 8.) */
  naringskalla: string | null
  /** Vad som ändrats från originalet. (Schemaversion 8.) */
  anpassning: string | null
  /** Vald kategori. null = räknas fram ur namn och taggar. (Schemaversion 8.) */
  kategori: Receptkategori | null
  /** Exakt filnamn på receptets bild, t.ex. ”kycklinggratang.jpg”. Se docs/BILDER.md. (Schemaversion 8.) */
  bildfil: string | null
  /** Var bilden kommer ifrån, t.ex. ”Eget foto”. (Schemaversion 8.) */
  bildkalla: string | null
  /** Hur säker näringsuppskattningen är. Värdena är alltid uppskattade (≈). (Schemaversion 8.) */
  naringsstatus: Naringsstatus
  arExempel: boolean
  arkiverad: boolean
}

export type Receptkategori = 'pasta' | 'gryta' | 'gratang' | 'ugnsratt' | 'soppa' | 'sallad' | 'tacos' | 'pizza' | 'frukost' | 'ovrigt'

/** uppskattat: helheten uppskattad. beraknat: alla ingredienser näringsberäknade. kontrollerat: beräkning och recept granskade. */
export type Naringsstatus = 'uppskattat' | 'beraknat' | 'kontrollerat'

/**
 * Receptets bild, komprimerad i telefonen. Sparas som data-URL-text så att den
 * följer med oförändrad i säkerhetskopian. Hämtas aldrig från internet.
 */
export interface Receptbild extends Spara {
  receptId: string
  /** data:image/webp;base64,… (eller jpeg) */
  bild: string
  bredd: number
  hojd: number
  /** Ungefärlig storlek i byte efter komprimering. */
  bytes: number
  /** Filnamnet bilden valdes från, om det finns. */
  kallfil: string | null
}

/** Liten version av bilden för receptlistan. */
export interface Receptminiatyr extends Spara {
  receptId: string
  bild: string
  /** Bildens och miniatyrens sammanlagda storlek i byte – för lagringsstatus utan att läsa de stora bilderna. */
  bytes: number
}

export interface Tillagning extends Spara {
  id: string
  receptId: string
  receptNamn: string
  naringPerPortion: Naring
  datum: Datum
  portioner: number
  status: 'planerad' | 'lagad' | 'struken'
  lagadDatum: Datum | null
  /** Hur blev den? 1–5 efter matlagningen. null = inget betyg. (Schemaversion 6.) */
  betyg: Skala | null
  /** Valfri anteckning till betyget. (Schemaversion 6.) */
  betygAnteckning: string | null
}

export interface Portion extends Spara {
  id: string
  tillagningId: string
  plats: 'kyl' | 'frys'
  status: 'kommande' | 'tillganglig' | 'uppaten' | 'kastad'
  frystDatum: Datum | null
  /** Dagen portionen togs ur frysen. Kylhållbarheten räknas därifrån. (Schemaversion 3.) */
  tinadDatum: Datum | null
}

export type Maltidstyp = 'frukost' | 'lunch' | 'middag' | 'mellanmal'

export type Maltidsinnehall =
  | { sort: 'portion'; portionId: string }
  | {
      sort: 'standard'
      standardmaltidId: string
      /**
       * Låsta värden för just den här måltiden. null = den egna måltidens aktuella värden gäller.
       * Sätts när en egen måltid får nya värden ”från i dag”, så att tidigare dagar behåller sina. (Schemaversion 6.)
       */
      naring: Naring | null
    }
  | {
      sort: 'matsal'
      storlek: 'latt' | 'normal' | 'stor'
      beskrivning: string | null
      kcal: number | null
      protein: number | null
    }
  | { sort: 'ute'; beskrivning: string | null; kcal: number | null }
  | { sort: 'okant' }

export interface Maltid extends Spara {
  id: string
  datum: Datum
  typ: Maltidstyp
  innehall: Maltidsinnehall
  status: 'planerad' | 'genomford' | 'ej_aten'
  /** Det som var planerat när användaren valde ”Åt något annat”. null = inget avsteg. (Schemaversion 3.) */
  planerat: Maltidsinnehall | null
  /** Portionsstorlek för portioner och egna måltider: 0,75, 1, 1,25 eller 1,5. Näringen räknas om, portionsförrådet påverkas inte. (Schemaversion 6.) */
  portionsstorlek: number
}

/** Kategori för ”+ Extra” och ”+ Alkohol”. (Schemaversion 6.) */
export type Extrasort = 'snacks' | 'efterratt' | 'dryck' | 'annat' | 'alkohol'
export type Extrastorlek = 'liten' | 'mellan' | 'stor'
export type Alkoholdryck = 'ol33' | 'ol50' | 'vin' | 'drink' | 'sprit'

/**
 * Något utöver måltiderna: snacks och godis, efterrätt, dryck, annat eller alkohol. Flera per dag.
 * kcal och standardglas är uppskattningar som sparas när posten registreras, så att ändrade
 * inställningar aldrig skriver om historiken. (Schemaversion 6.)
 */
export interface Extra extends Spara {
  id: string
  datum: Datum
  sort: Extrasort
  /** Storlek för allt utom alkohol. */
  storlek: Extrastorlek | null
  /** Dryck för alkohol. */
  dryck: Alkoholdryck | null
  antal: number
  /** Uppskattad energi för alla `antal` tillsammans. */
  kcal: number
  /** Standardglas (12 g alkohol) för alla `antal` tillsammans. 0 för annat än alkohol. */
  standardglas: number
  text: string | null
}

export type Taggtyp = 'sjuk' | 'resa' | 'fest' | 'hard_traning' | 'dalig_somn' | 'salt_mat' | 'annat'

/** En markering av en dag eller period (fran–till, båda med). (Schemaversion 6.) */
export interface Dagstagg extends Spara {
  id: string
  typ: Taggtyp
  fran: Datum
  till: Datum
  /** Fritext, främst för ”annat”. */
  text: string | null
}

export interface Standardmaltid extends Spara {
  id: string
  namn: string
  typ: Maltidstyp
  beskrivning: string | null
  naring: Naring
  arkiverad: boolean
}

export interface Inkopsperiod extends Spara {
  id: 'inkopsperiod'
  fran: Datum
  till: Datum
}

/** Inköpslistans enhetsgrupper: g, ml, st och mängd utan enhet. Olika grupper slås aldrig ihop. */
export type Enhetsgrupp = 'vikt' | 'volym' | 'st' | 'utan'

/** Ett behov på inköpslistan från en källa: mängd per enhetsgrupp, och om något är ”efter behov”. */
export interface Inkopsbehov {
  mangder: Partial<Record<Enhetsgrupp, number>>
  efterBehov: boolean
}

/** Det som bekräftades för en källa: behovet då, och om varan fanns hemma eller köptes (V3). */
export interface Inkopsbekraftelse extends Inkopsbehov {
  hemma: boolean
}

export interface Inkopsstatus extends Spara {
  nyckel: string
  /** Avbockad för någon källa. Hålls i takt med `bekraftat` för äldre appversioner. */
  avbockad: boolean
  /** Finns hemma för någon källa. Hålls i takt med `bekraftat` för äldre appversioner. */
  finnsHemma: boolean
  /**
   * Mängden som bekräftades, per källa: tillagningens id, eller `aterkommande:<måndag>` för
   * återkommande varor. Saknas (eller null) i poster från före 0.16.0 – då är mängden okänd och
   * varan frågas på nytt. Inget index, så ingen ny databasversion (V3).
   */
  bekraftat?: Record<string, Inkopsbekraftelse> | null
}

export interface EgenVara extends Spara {
  id: string
  text: string
  kategori: string | null
  avbockad: boolean
}

export interface AterkommandeVara extends Spara {
  id: string
  namn: string
  mangd: number | null
  enhet: Enhet | null
  kategori: string | null
  aktiv: boolean
}

export interface Basvara extends Spara {
  namn: string
}

export interface Kategori extends Spara {
  id: string
  namn: string
  ordning: number
}

export interface Varukategori extends Spara {
  namn: string
  kategoriId: string
}

export type Passtyp = 'promenad' | 'kroppsvikt' | 'styrka' | 'kondition' | 'simning' | 'annat'

export interface Ovning {
  namn: string
  set: number | null
  reps: number | null
  sekunder: number | null
  belastningKg: number | null
}

export interface Passmall {
  id: string
  namn: string
  typ: Passtyp
  /** ISO-veckodagar, 1 = måndag … 7 = söndag. */
  veckodagar: number[]
  varaktighetMin: number | null
  ovningar: Ovning[]
}

export interface Traningsprogram extends Spara {
  id: string
  namn: string
  startdatum: Datum | null
  slutdatum: Datum | null
  pass: Passmall[]
  arkiverad: boolean
}

/** Simpass: antal längder och bassängens längd. Distansen sparas också i Pass.distansKm. (Schemaversion 5.) */
export interface Simning {
  langder: number
  bassangM: number
}

export type Passstatus = 'planerad' | 'genomford' | 'ej_genomford'

/** Var passet kom ifrån. (Schemaversion 5.) */
export type Passkalla = 'program' | 'eget' | 'import'

export interface Pass extends Spara {
  id: string
  datum: Datum
  typ: Passtyp
  namn: string
  status: Passstatus
  varaktighetMin: number | null
  /** Distans i km för alla typer (simning: längder × bassäng). null = okänd eller inte relevant. */
  distansKm: number | null
  /** Upplevd ansträngning (intensitet) 1–5. */
  anstrangning: Skala | null
  ovningar: Ovning[]
  passmallId: string | null
  anteckning: string | null
  /** (Schemaversion 5.) */
  simning: Simning | null
  /** (Schemaversion 5.) */
  kalla: Passkalla
}

export type Testtyp = 'armhavningar' | 'knaboj30s' | 'planka' | 'promenad2km' | 'sim100m' | 'annat'

export interface FysisktTest extends Spara {
  id: string
  datum: Datum
  /** (Schemaversion 5.) */
  typ: Testtyp
  namn: string
  varde: number
  enhet: string | null
}

export interface Vana extends Spara {
  id: string
  namn: string
  fraga: string
  aktivFran: Datum
  aktivTill: Datum | null
  ordning: number
  arkiverad: boolean
  /** ”alkoholfri”: dagar med registrerad alkohol blir automatiskt Nej. (Schemaversion 6.) */
  koppling: 'alkoholfri' | null
}

export interface Vanregistrering extends Spara {
  datum: Datum
  vanaId: string
  uppfylld: boolean
}

export interface Handelse {
  id: string
  tidpunkt: Tidpunkt
  datum: Datum
  typ: string
  text: string
}

/* ---------- Förslag (schemaversion 7) ---------- */

export type Forslagssort = 'starta_stabilisering' | 'datakvalitet' | 'foljsamhet' | 'aktivitet' | 'intag' | 'oka_intag'

export type Forslagsstatus = 'aktivt' | 'paminn' | 'godkant' | 'avbojt' | 'inaktuellt'

export interface Energiintervall {
  min: number | null
  max: number | null
}

/** Ett steg i en planerad ändring av energimålet. */
export interface Energisteg {
  fran: Datum
  kcal: Energiintervall
}

export interface Forslagsandring {
  programId: string
  kcalFore: Energiintervall | null
  /** Stegen i ordning. Ett vanligt förslag har ett steg; starta stabilisering trappar upp. */
  steg: Energisteg[]
}

export interface Taktvarde {
  kgPerVecka: number
  lag: number
  hog: number
}

export interface Utvardering {
  datum: Datum
  text: string
  underlagSvagt: boolean
  taktEfter: Taktvarde | null
}

export interface Forslag extends Spara {
  id: string
  /** Dagen förslaget skapades. */
  datum: Datum
  sort: Forslagssort
  status: Forslagsstatus
  /** Påminn nästa vecka: förslaget blir aktivt igen från den här dagen. */
  paminnFran: Datum | null
  /** Dagen förslaget godkändes, avböjdes eller blev inaktuellt. */
  besvarad: Datum | null
  rubrik: string
  text: string
  /** ”Därför föreslås detta”: siffrorna förslaget bygger på. */
  underlag: string[]
  /** Ändringen av energimålet, om förslaget ändrar något. */
  andring: Forslagsandring | null
  /** Takten när förslaget skapades, för utvärderingen. */
  taktFore: Taktvarde | null
  utvardering: Utvardering | null
}
