/**
 * Inköpslistan räknas fram – den sparas inte. Rena funktioner. Se DATAMODELL.md, avsnitt 5.
 *
 * 1. Planerade tillagningar inom perioden (inte måltider – ingredienserna räknas en gång per tillagning).
 * 2. Skala ingredienserna: mängd × tillagningens portioner / receptets portioner.
 * 3. Normalisera: g och kg → g. ml, dl, l, msk, tsk, krm → ml. st för sig.
 * 4. Summera per namn (gemener, utan extra mellanslag) och enhetsgrupp. Olika grupper slås aldrig
 *    ihop – de visas på samma rad: ”2 st + 150 g”. Okänd mängd blir ”efter behov”, aldrig 0.
 * 5. Återkommande varor läggs till, egna varor visas för sig.
 * 6. Basvaror hamnar under ”Kolla hemma”. Kategorier i butikens ordning.
 * 7. Avbockat och ”finns hemma” gäller den mängd som bekräftades, per källa (tillagning eller
 *    återkommande vecka). Ett större behov kommer tillbaka med ”Behovet har ökat med …”, och en bock
 *    för en annan tillagning kvitterar ingenting (V2, V3).
 */
import { laggTillDagar, veckansMandag, veckodag, type Datum } from '../lib/datum'
import type { AterkommandeVara, EgenVara, Enhet, Enhetsgrupp, Inkopsbehov, Inkopsbekraftelse, Inkopsstatus, Kategori, Recept, Tidpunkt, Tillagning } from '../db/typer'
import { avrundaSked, skalaIngredienser, formateraMangd } from '../recept/skalning'
import { formateraDecimal } from '../lib/tal'
import { normaliseraNamn } from '../recept/sok'

export type { Enhetsgrupp } from '../db/typer'

const ML: Partial<Record<Enhet, number>> = { ml: 1, dl: 100, l: 1000, msk: 15, tsk: 5, krm: 1 }

/** Normaliserad mängd: g för vikt, ml för volym, antal för st. */
export function normaliseraMangd(mangd: number, enhet: Enhet | null): { grupp: Enhetsgrupp; mangd: number } {
  if (enhet === 'g') return { grupp: 'vikt', mangd }
  if (enhet === 'kg') return { grupp: 'vikt', mangd: mangd * 1000 }
  const ml = enhet ? ML[enhet] : undefined
  if (ml !== undefined) return { grupp: 'volym', mangd: mangd * ml }
  if (enhet === 'st') return { grupp: 'st', mangd }
  return { grupp: 'utan', mangd }
}

/** Ett tal med upp till två decimaler, utan nollor på slutet: 1,25 → ”1,25”, 1,20 → ”1,2”, 1,00 → ”1”. */
function tvaDecimaler(varde: number): string {
  return formateraDecimal(varde, 2).replace(/(,\d*?)0+$/, '$1').replace(/,$/, '')
}

/** Halva steg, avrundat uppåt: ⅓ → ½, 1,2 → 1 ½. Små avrundningsfel räknas inte som ett steg till. */
function uppatTillHalva(varde: number): number {
  return Math.ceil(varde * 2 - 1e-9) / 2
}

/**
 * Mängd i läsbar enhet. Avrundar först och väljer enhet sedan, så att 999,6 g blir ”1 kg” och
 * aldrig ”1000 g”. Vikt: 1 000 g eller mer som kg. Volymer summeras i ml men visas i köksmått:
 * 10 dl eller mer som l, 50 ml eller mer som dl, 3 tsk eller mer som msk, 5 krm eller mer som tsk,
 * annars krm. kg och l med upp till två decimaler (”1,25 l”), skedmått i halvor (”1 ½ msk”).
 * Styck avrundas uppåt till närmaste halva (⅓ st → ½ st), så att listan aldrig visar för lite.
 */
export function visaMangd(grupp: Enhetsgrupp, mangd: number): string {
  switch (grupp) {
    case 'vikt': {
      const gram = mangd < 10 ? Math.round(mangd * 10) / 10 : Math.round(mangd)
      return gram >= 1000 ? `${tvaDecimaler(gram / 1000)} kg` : formateraMangd(gram, 'g')
    }
    case 'volym': {
      if (Math.round(mangd / 10) >= 100) return `${tvaDecimaler(mangd / 1000)} l`
      if (mangd >= 50) return formateraMangd(mangd / 100, 'dl')
      if (avrundaSked(mangd / 5) >= 3) return formateraMangd(mangd / 15, 'msk')
      if (avrundaSked(mangd) >= 5) return formateraMangd(mangd / 5, 'tsk')
      return formateraMangd(mangd, 'krm')
    }
    case 'st':
      return formateraMangd(uppatTillHalva(mangd), 'st')
    case 'utan':
      return formateraMangd(mangd, null)
  }
}

const GRUPPORDNING: Enhetsgrupp[] = ['st', 'vikt', 'volym', 'utan']

export interface Varurad {
  /** Nyckel för avbockning: normaliserat namn, eller `egen:<id>` för egna varor. */
  nyckel: string
  namn: string
  /** ”2 st + 150 g”, ”efter behov” eller tom text för egna varor utan mängd. */
  mangdtext: string
  kategoriId: string | null
  basvara: boolean
  /** Varan kommer varje vecka. */
  aterkommande: boolean
  egenVaraId: string | null
  /** Recepten varan behövs till. */
  recept: string[]
  avbockad: boolean
  finnsHemma: boolean
  /** Behovet per källa (tillagningens id eller `aterkommande:<måndag>`). Tomt för egna varor. */
  behov: Record<string, Inkopsbehov>
  /** Varför en bekräftad vara frågas på nytt: ”Behovet har ökat med 300 g”. Annars null. */
  andring: string | null
}

export interface Inkopssektion {
  kategoriId: string | null
  namn: string
  rader: Varurad[]
}

export interface Inkopslista {
  sektioner: Inkopssektion[]
  kollaHemma: Varurad[]
  iKorgen: Varurad[]
  finnsHemma: Varurad[]
  /** Antal varor kvar att handla (utan Kolla hemma). */
  kvar: number
  /** Tillagningar som listan bygger på. */
  tillagningar: number
  /** Tillagningar vars recept saknas – deras ingredienser kan inte räknas. */
  saknarRecept: string[]
}

export interface Inkopsindata {
  fran: Datum
  till: Datum
  tillagningar: readonly Tillagning[]
  recept: readonly Recept[]
  aterkommande: readonly AterkommandeVara[]
  egna: readonly EgenVara[]
  /** Normaliserade namn som alltid räknas som basvaror. */
  basvaror: readonly string[]
  kategorier: readonly Kategori[]
  /** Normaliserat namn → kategori-id, sparat när användaren flyttat en vara. */
  varukategorier: ReadonlyMap<string, string>
  status: readonly Inkopsstatus[]
}

interface Samling {
  namn: string
  mangder: Map<Enhetsgrupp, number>
  efterBehov: boolean
  kategori: string | null
  basvara: boolean
  aterkommande: boolean
  recept: Set<string>
  kallor: Map<string, { mangder: Map<Enhetsgrupp, number>; efterBehov: boolean }>
}

/** Matchar en kategori från ett recept (namn) eller en egen vara (id) mot butikens kategorier. */
export function hittaKategori(kategorier: readonly Kategori[], angiven: string | null): string | null {
  if (!angiven) return null
  const n = normaliseraNamn(angiven)
  return kategorier.find((k) => k.id === angiven)?.id ?? kategorier.find((k) => normaliseraNamn(k.namn) === n)?.id ?? null
}

export function mangdtext(mangder: ReadonlyMap<Enhetsgrupp, number>, efterBehov: boolean): string {
  const delar = GRUPPORDNING.filter((g) => mangder.has(g)).map((g) => visaMangd(g, mangder.get(g) ?? 0))
  if (delar.length === 0) return efterBehov ? 'efter behov' : ''
  return efterBehov ? `${delar.join(' + ')} + efter behov` : delar.join(' + ')
}

export function byggInkopslista(d: Inkopsindata): Inkopslista {
  const receptPerId = new Map(d.recept.map((r) => [r.id, r]))
  const basvaror = new Set(d.basvaror.map(normaliseraNamn))
  const status = new Map(d.status.map((s) => [s.nyckel, s]))
  const samlingar = new Map<string, Samling>()
  const saknarRecept: string[] = []

  const lagg = (
    namn: string,
    mangd: number | null,
    enhet: Enhet | null,
    kategori: string | null,
    basvara: boolean,
    kalla: { id: string; recept?: string; aterkommande?: boolean },
  ) => {
    const nyckel = normaliseraNamn(namn)
    if (nyckel === '') return
    const s = samlingar.get(nyckel) ?? {
      namn: namn.trim(),
      mangder: new Map(),
      efterBehov: false,
      kategori: null,
      basvara: false,
      aterkommande: false,
      recept: new Set(),
      kallor: new Map(),
    }
    const k = s.kallor.get(kalla.id) ?? { mangder: new Map<Enhetsgrupp, number>(), efterBehov: false }
    s.kallor.set(kalla.id, k)
    if (mangd === null || !Number.isFinite(mangd)) {
      s.efterBehov = true
      k.efterBehov = true
    } else {
      const n = normaliseraMangd(mangd, enhet)
      s.mangder.set(n.grupp, (s.mangder.get(n.grupp) ?? 0) + n.mangd)
      k.mangder.set(n.grupp, (k.mangder.get(n.grupp) ?? 0) + n.mangd)
    }
    s.kategori ??= kategori
    s.basvara ||= basvara
    s.aterkommande ||= kalla.aterkommande === true
    if (kalla.recept) s.recept.add(kalla.recept)
    samlingar.set(nyckel, s)
  }

  const valda = d.tillagningar.filter((t) => t.status === 'planerad' && t.datum >= d.fran && t.datum <= d.till)
  for (const t of valda) {
    const r = receptPerId.get(t.receptId)
    if (!r) {
      saknarRecept.push(t.receptNamn)
      continue
    }
    for (const i of skalaIngredienser(r.ingredienser, r.portioner, t.portioner)) {
      lagg(i.namn, i.mangd, i.enhet, i.kategori, i.basvara, { id: t.id, recept: t.receptNamn })
    }
  }
  const aterkommandeId = aterkommandeKalla(d.till)
  for (const a of d.aterkommande) {
    if (a.aktiv) lagg(a.namn, a.mangd, a.enhet, a.kategori, false, { id: aterkommandeId, aterkommande: true })
  }

  const rader: Varurad[] = []
  for (const [nyckel, s] of samlingar) {
    const behov: Record<string, Inkopsbehov> = {}
    for (const [id, k] of s.kallor) behov[id] = { mangder: Object.fromEntries(k.mangder), efterBehov: k.efterBehov }
    const bedomning = bedomStatus(status.get(nyckel), behov)
    const flyttad = d.varukategorier.get(nyckel)
    rader.push({
      nyckel,
      namn: s.namn,
      mangdtext: mangdtext(s.mangder, s.efterBehov),
      kategoriId: (flyttad && d.kategorier.some((k) => k.id === flyttad) ? flyttad : null) ?? hittaKategori(d.kategorier, s.kategori),
      basvara: (s.basvara || basvaror.has(nyckel)) && !s.aterkommande,
      aterkommande: s.aterkommande,
      egenVaraId: null,
      recept: [...s.recept].sort((a, b) => a.localeCompare(b, 'sv')),
      ...bedomning,
      behov,
    })
  }
  for (const e of d.egna) {
    rader.push({
      nyckel: `egen:${e.id}`,
      namn: e.text,
      mangdtext: '',
      kategoriId: hittaKategori(d.kategorier, e.kategori),
      basvara: false,
      aterkommande: false,
      egenVaraId: e.id,
      recept: [],
      avbockad: e.avbockad,
      finnsHemma: false,
      behov: {},
      andring: null,
    })
  }

  const svenska = new Intl.Collator('sv', { sensitivity: 'base', numeric: true })
  rader.sort((a, b) => svenska.compare(a.namn, b.namn))

  const kategorier = [...d.kategorier].sort((a, b) => a.ordning - b.ordning)
  const sektioner: Inkopssektion[] = kategorier.map((k) => ({ kategoriId: k.id, namn: k.namn, rader: [] }))
  const ovrigt: Inkopssektion = { kategoriId: null, namn: 'Utan kategori', rader: [] }
  const kollaHemma: Varurad[] = []
  const iKorgen: Varurad[] = []
  const finnsHemma: Varurad[] = []
  for (const r of rader) {
    if (r.finnsHemma) finnsHemma.push(r)
    else if (r.avbockad) iKorgen.push(r)
    else if (r.basvara) kollaHemma.push(r)
    else (sektioner.find((s) => s.kategoriId === r.kategoriId) ?? ovrigt).rader.push(r)
  }
  const allaSektioner = [...sektioner, ovrigt].filter((s) => s.rader.length > 0)
  return {
    sektioner: allaSektioner,
    kollaHemma,
    iKorgen,
    finnsHemma,
    kvar: allaSektioner.reduce((n, s) => n + s.rader.length, 0),
    tillagningar: valda.length,
    saknarRecept,
  }
}

/* ---------- Bekräftade mängder (V3) och perioder (V2) ---------- */

/** Källan för återkommande varor: veckan som perioden slutar i, så att den inte byts varje dag. */
export function aterkommandeKalla(till: Datum): string {
  return `aterkommande:${veckansMandag(till)}`
}

const GRUPPER: readonly Enhetsgrupp[] = ['st', 'vikt', 'volym', 'utan']
/** Mer än avrundningsfel: ett behov som är större än det bekräftade. */
const storre = (behov: number, bekraftat: number) => behov - bekraftat > 1e-6 * Math.max(1, Math.abs(bekraftat))

export const KONTROLLERA_IGEN_OKAND = 'Kontrollera igen – mängden sparades inte förut'
export const KONTROLLERA_IGEN_EFTER_BEHOV = 'Ny mängd: efter behov – kontrollera igen'

/**
 * Om en vara är bekräftad (avbockad eller hemma) för det behov den har nu (V2, V3):
 * - Ingen källa bekräftad (t.ex. förra veckans bock och en ny tillagning) → inte bekräftad, ingen text.
 * - Någon källa bekräftad men behovet större, en ny enhet eller en ny tillagning i samma lista →
 *   inte bekräftad, ”Behovet har ökat med 300 g”. Nytt ”efter behov” frågas på nytt med egen text.
 * - En bekräftelse från före 0.16.0, utan mängd → okänd mängd, frågas på nytt.
 * - Allt bekräftat och inget har ökat → hemma om alla källor fanns hemma, annars avbockad.
 */
export function bedomStatus(
  st: Inkopsstatus | undefined,
  behov: Readonly<Record<string, Inkopsbehov>>,
): { avbockad: boolean; finnsHemma: boolean; andring: string | null } {
  const ingen = { avbockad: false, finnsHemma: false, andring: null }
  if (!st || (!st.avbockad && !st.finnsHemma && !st.bekraftat)) return ingen
  if (!st.bekraftat) return { ...ingen, andring: KONTROLLERA_IGEN_OKAND }
  const kallor = Object.entries(behov)
  const bekraftat = st.bekraftat
  if (!kallor.some(([id]) => bekraftat[id])) return ingen
  const okning = new Map<Enhetsgrupp, number>()
  let nyttEfterBehov = false
  for (const [id, b] of kallor) {
    const fore = bekraftat[id]
    for (const g of GRUPPER) {
      const nu = b.mangder[g] ?? 0
      const da = fore?.mangder[g] ?? 0
      if (storre(nu, da)) okning.set(g, (okning.get(g) ?? 0) + nu - da)
    }
    if (b.efterBehov && !fore?.efterBehov) nyttEfterBehov = true
  }
  if (okning.size > 0) return { ...ingen, andring: `Behovet har ökat med ${mangdtext(okning, false)}` }
  if (nyttEfterBehov) return { ...ingen, andring: KONTROLLERA_IGEN_EFTER_BEHOV }
  const hemma = kallor.every(([id]) => bekraftat[id]?.hemma)
  return { avbockad: !hemma, finnsHemma: hemma, andring: null }
}

/**
 * Den nya statusen när en vara bockas av, markeras hemma eller bocken tas bort (V3). Radens källor
 * får behovet som visas nu; andra källor (en annan periods inköp) står kvar. Att ta bort bocken tar
 * bara bort radens källor. Källor för tillagningar som har raderats städas bort, men inte för lagade:
 * en ångrad lagning ska inte ta tillbaka redan köpta varor. Återkommande varor från veckor som har
 * gått städas också bort. Utan källor kvar tas posten bort (undefined).
 */
export function nyStatus(
  fore: Inkopsstatus | undefined,
  rad: Pick<Varurad, 'nyckel' | 'avbockad' | 'finnsHemma' | 'behov'>,
  falt: { avbockad?: boolean; finnsHemma?: boolean },
  finns: { tillagningar: ReadonlySet<string>; idag: Datum },
  nu: Tidpunkt,
): Inkopsstatus | undefined {
  const hemma = falt.finnsHemma ?? rad.finnsHemma
  const avbockad = falt.avbockad ?? rad.avbockad
  const denhaVeckan = veckansMandag(finns.idag)
  const bekraftat: Record<string, Inkopsbekraftelse> = {}
  for (const [id, b] of Object.entries(fore?.bekraftat ?? {})) {
    const kvar = id.startsWith('aterkommande:') ? id.slice('aterkommande:'.length) >= denhaVeckan : finns.tillagningar.has(id)
    if (kvar) bekraftat[id] = b
  }
  for (const [id, b] of Object.entries(rad.behov)) {
    if (hemma || avbockad) bekraftat[id] = { mangder: { ...b.mangder }, efterBehov: b.efterBehov, hemma }
    else delete bekraftat[id]
  }
  const varden = Object.values(bekraftat)
  if (varden.length === 0) return undefined
  return {
    nyckel: rad.nyckel,
    avbockad: varden.some((b) => !b.hemma),
    finnsHemma: varden.some((b) => b.hemma),
    bekraftat,
    skapad: fore?.skapad ?? nu,
    andrad: nu,
  }
}

/**
 * Nästa planerade tillagning efter perioden, med veckan att visa: från dagen efter perioden (eller
 * tillagningsveckans måndag om den kommer senare) till och med veckans söndag. null om ingen finns.
 */
export function nastaEfterPerioden(tillagningar: readonly Pick<Tillagning, 'datum' | 'status'>[], till: Datum): { datum: Datum; fran: Datum; till: Datum } | null {
  const forsta = tillagningar
    .filter((t) => t.status === 'planerad' && t.datum > till)
    .map((t) => t.datum)
    .sort()[0]
  if (!forsta) return null
  const mandag = veckansMandag(forsta)
  const dagenEfter = laggTillDagar(till, 1)
  return { datum: forsta, fran: mandag > dagenEfter ? mandag : dagenEfter, till: laggTillDagar(mandag, 6) }
}

/** Inköpsperioden för en vecka i Vecka: från i dag om veckan har börjat, till och med söndag. null om veckan har gått. */
export function veckansInkopsperiod(mandag: Datum, idag: Datum): { fran: Datum; till: Datum } | null {
  const sondag = laggTillDagar(mandag, 6)
  if (sondag < idag) return null
  return { fran: mandag > idag ? mandag : idag, till: sondag }
}

/** Förvald period: i dag till och med nästa söndag (på en söndag: söndagen veckan efter). */
export function forvaldPeriod(idag: Datum): { fran: Datum; till: Datum } {
  const dag = veckodag(idag)
  return { fran: idag, till: laggTillDagar(idag, dag === 7 ? 7 : 7 - dag) }
}

/** Butikens kategorier vid första start. Samma som i IMPORTFORMAT.md. Användaren kan byta namn och ordning. */
export const STANDARDKATEGORIER = ['Frukt och grönt', 'Kött och chark', 'Mejeri och ägg', 'Bröd', 'Skafferi', 'Fryst', 'Kryddor', 'Övrigt']

/** Vanliga basvaror vid första start. Hamnar under ”Kolla hemma”. */
export const STANDARDBASVAROR = ['salt', 'svartpeppar', 'peppar', 'olja', 'olivolja', 'rapsolja', 'smör', 'vatten', 'socker', 'vetemjöl', 'buljongtärning']

/**
 * Flyttar en kategori ett steg upp (−1) eller ner (+1) i butikens ordning.
 * Ger kategorierna med ordningen numrerad 0, 1, 2 … Längst upp eller ner händer inget.
 */
export function flyttaIOrdning<T extends { id: string; ordning: number }>(lista: readonly T[], id: string, riktning: -1 | 1): T[] {
  const sorterad = [...lista].sort((a, b) => a.ordning - b.ordning)
  const i = sorterad.findIndex((k) => k.id === id)
  const j = i + riktning
  if (i >= 0 && j >= 0 && j < sorterad.length) [sorterad[i], sorterad[j]] = [sorterad[j]!, sorterad[i]!]
  return sorterad.map((k, ordning) => ({ ...k, ordning }))
}

/**
 * Listan som ren text för Androids delningsmeny: en rubrik per kategori i butikens ordning,
 * ”Kolla hemma” sist. Avbockade varor och det som finns hemma tas inte med.
 */
export function inkopslistaSomText(lista: Pick<Inkopslista, 'sektioner' | 'kollaHemma'>, rubrik = 'Inköpslista'): string {
  const rad = (r: Varurad) => `- ${r.namn}${r.mangdtext ? `, ${r.mangdtext}` : ''}`
  const block: string[] = []
  for (const s of lista.sektioner) {
    const rader = s.rader.filter((r) => !r.avbockad && !r.finnsHemma)
    if (rader.length > 0) block.push([s.namn, ...rader.map(rad)].join('\n'))
  }
  const kolla = lista.kollaHemma.filter((r) => !r.avbockad && !r.finnsHemma)
  if (kolla.length > 0) block.push(['Kolla hemma', ...kolla.map(rad)].join('\n'))
  if (block.length === 0) return `${rubrik}\n\nListan är tom.`
  return `${rubrik}\n\n${block.join('\n\n')}`
}

/**
 * Raden med mätare i Handlas sidhuvud: ”16 av 17 kvar ▬ 1 i korgen”.
 * Kolla hemma räknas som kvar. Det som redan finns hemma räknas inte alls.
 */
export function handlaforlopp(lista: Pick<Inkopslista, 'kvar' | 'kollaHemma' | 'iKorgen'>): { kvar: number; av: number; iKorgen: number } {
  const kvar = lista.kvar + lista.kollaHemma.length
  return { kvar, av: kvar + lista.iKorgen.length, iKorgen: lista.iKorgen.length }
}
