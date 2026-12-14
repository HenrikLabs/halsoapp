/**
 * Receptets kategori och symbol för recept utan bild. Finns en vald kategori (schemaversion 8)
 * används den, annars räknas symbolen fram ur namn, taggar och tillagningssätt. Rena funktioner.
 */
import type { Recept, Receptkategori } from '../db/typer'
import { sokform } from './sok'
import { taggnamn } from './taggar'

export type Receptsymbol = 'tacos' | 'pizza' | 'pasta' | 'soppa' | 'sallad' | 'gryta' | 'gratang' | 'ugn' | 'frukost' | 'ovrigt'

/** I prioritetsordning: ”Kycklingtacos i ugn” blir tacos, ”Lasagne” blir pasta. Sökformer (utan å, ä, ö). */
const REGLER: [Receptsymbol, string[]][] = [
  ['tacos', ['taco', 'tortilla', 'burrito', 'wrap', 'quesadilla', 'fajita', 'enchilada']],
  ['pizza', ['pizza', 'calzone', 'flatbrod']],
  ['pasta', ['pasta', 'lasagne', 'lasagn', 'spaghetti', 'makaron', 'penne', 'nudl', 'nudel', 'tagliatelle', 'gnocchi']],
  ['soppa', ['soppa']],
  ['sallad', ['sallad', 'bowl']],
  ['gryta', ['gryta', 'grytor', 'wok', 'curry', 'chili', 'gulasch', 'stroganoff', 'kalops', 'dal ']],
  ['gratang', ['gratang', 'gratin']],
  ['ugn', ['ugn', 'paj', 'pudding', 'fars']],
  ['frukost', ['frukost', 'grot', 'omelett', 'yoghurt', 'overnight', 'smoothie', 'pannkak']],
]

/** Symbolen för en vald kategori. Gratäng har en egen illustration sedan designrunda 4. */
const KATEGORISYMBOL: Record<Receptkategori, Receptsymbol> = {
  pasta: 'pasta',
  gryta: 'gryta',
  gratang: 'gratang',
  ugnsratt: 'ugn',
  soppa: 'soppa',
  sallad: 'sallad',
  tacos: 'tacos',
  pizza: 'pizza',
  frukost: 'frukost',
  ovrigt: 'ovrigt',
}

export function receptsymbol(recept: Pick<Recept, 'namn' | 'taggar' | 'tillagningssatt'> & { kategori?: Receptkategori | null }): Receptsymbol {
  if (recept.kategori) return KATEGORISYMBOL[recept.kategori] ?? 'ovrigt'
  const taggar = ` ${sokform(recept.taggar.join(' '))} ${sokform(recept.tillagningssatt ?? '')} `
  const namn = ` ${sokform(recept.namn)} `
  // Namnet säger oftast mest om rätten; taggar och tillagningssätt används om namnet inte räcker.
  for (const text of [namn, taggar]) {
    for (const [symbol, ord] of REGLER) if (ord.some((o) => text.includes(o))) return symbol
  }
  return 'ovrigt'
}

export const SYMBOLNAMN: Record<Receptsymbol, string> = {
  tacos: 'Tacos och wraps',
  pizza: 'Pizza',
  pasta: 'Pasta',
  soppa: 'Soppa',
  sallad: 'Sallad',
  gryta: 'Gryta',
  gratang: 'Gratäng',
  ugn: 'Ugnsrätt',
  frukost: 'Frukost',
  ovrigt: 'Recept',
}

/** Symbolen som ritas för en kategori. */
export function symbolForKategori(kategori: Receptkategori): Receptsymbol {
  return KATEGORISYMBOL[kategori] ?? 'ovrigt'
}

/** Varje kategori har en av tre dämpade bakgrunder, som en bordsyta (designrunda 4). */
export type Illustrationsbakgrund = 'sand' | 'salvia' | 'aprikos'
export const SYMBOLBAKGRUND: Record<Receptsymbol, Illustrationsbakgrund> = {
  gryta: 'aprikos',
  gratang: 'aprikos',
  ugn: 'sand',
  pasta: 'salvia',
  tacos: 'sand',
  pizza: 'aprikos',
  soppa: 'salvia',
  sallad: 'salvia',
  frukost: 'aprikos',
  ovrigt: 'sand',
}

/** Kategorierna i den ordning de visas. Värdet är det som står i importfilen. */
export const KATEGORIER: readonly Receptkategori[] = ['pasta', 'gryta', 'gratang', 'ugnsratt', 'soppa', 'sallad', 'tacos', 'pizza', 'frukost', 'ovrigt']

export const KATEGORINAMN: Record<Receptkategori, string> = {
  pasta: 'Pasta',
  gryta: 'Gryta',
  gratang: 'Gratäng',
  ugnsratt: 'Ugnsrätt',
  soppa: 'Soppa',
  sallad: 'Sallad',
  tacos: 'Tacos och wraps',
  pizza: 'Pizza',
  frukost: 'Frukost',
  ovrigt: 'Övrigt',
}

/** Synonymer i sökform (utan å, ä, ö, gemener). */
const KATEGORISYNONYMER: Record<string, Receptkategori> = {
  grytor: 'gryta',
  gratanger: 'gratang',
  ugnsratter: 'ugnsratt',
  ugn: 'ugnsratt',
  soppor: 'soppa',
  sallader: 'sallad',
  taco: 'tacos',
  wrap: 'tacos',
  wraps: 'tacos',
  'tacos och wraps': 'tacos',
  annat: 'ovrigt',
}

/**
 * Kategori ur importen: värdet (”gratang”), namnet (”Gratäng”) eller en synonym (”grytor”).
 * Okänd text ger null – då räknas kategorin fram som vanligt.
 */
export function tolkaKategori(text: string): Receptkategori | null {
  const s = sokform(text)
  if (s === '') return null
  const direkt = KATEGORIER.find((k) => k === s || sokform(KATEGORINAMN[k]) === s)
  return direkt ?? KATEGORISYNONYMER[s] ?? null
}

/** Den kategori som visas: vald, annars framräknad (Ugnsrätt för symbolen ugn). */
export function visadKategori(recept: Pick<Recept, 'namn' | 'taggar' | 'tillagningssatt' | 'kategori'>): Receptkategori {
  if (recept.kategori) return recept.kategori
  const symbol = receptsymbol({ ...recept, kategori: null })
  return symbol === 'ugn' ? 'ugnsratt' : symbol
}

/**
 * Kategorierna som har minst ett recept, i den fasta ordningen, med antal. Arkiverade räknas inte.
 * Används av kategorirutnätet och filterarket: en kategori utan recept visas inte.
 */
export function kategorierMedRecept(
  recept: readonly Pick<Recept, 'namn' | 'taggar' | 'tillagningssatt' | 'kategori' | 'arkiverad'>[],
): { kategori: Receptkategori; antal: number }[] {
  const antal = new Map<Receptkategori, number>()
  for (const r of recept) {
    if (r.arkiverad) continue
    const k = visadKategori(r)
    antal.set(k, (antal.get(k) ?? 0) + 1)
  }
  return KATEGORIER.filter((k) => antal.has(k)).map((kategori) => ({ kategori, antal: antal.get(kategori) ?? 0 }))
}

/** Taggraden i receptet: kategorin först, sedan taggarna (med stor första bokstav) utan den tagg som bara upprepar kategorin. */
export function kategoriOchTaggar(recept: Pick<Recept, 'namn' | 'taggar' | 'tillagningssatt' | 'kategori'>): string[] {
  const kategori = visadKategori(recept)
  const namn = KATEGORINAMN[kategori]
  const upprepar = (tagg: string): boolean => {
    const t = tagg.trim().toLocaleLowerCase('sv')
    return t === namn.toLocaleLowerCase('sv') || tolkaKategori(t) === kategori
  }
  return [namn, ...recept.taggar.filter((t) => !upprepar(t)).map(taggnamn)]
}
