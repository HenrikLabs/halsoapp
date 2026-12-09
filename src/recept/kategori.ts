/** Symbol för recept utan bild, härledd från taggar, tillagningssätt och namn. Ren funktion. */
import type { Recept } from '../db/typer'
import { sokform } from './sok'

export type Receptsymbol = 'tacos' | 'pizza' | 'pasta' | 'soppa' | 'sallad' | 'gryta' | 'ugn' | 'frukost' | 'ovrigt'

/** I prioritetsordning: ”Kycklingtacos i ugn” blir tacos, ”Lasagne” blir pasta. Sökformer (utan å, ä, ö). */
const REGLER: [Receptsymbol, string[]][] = [
  ['tacos', ['taco', 'tortilla', 'burrito', 'wrap', 'quesadilla', 'fajita', 'enchilada']],
  ['pizza', ['pizza', 'calzone', 'flatbrod']],
  ['pasta', ['pasta', 'lasagne', 'lasagn', 'spaghetti', 'makaron', 'penne', 'nudl', 'nudel', 'tagliatelle', 'gnocchi']],
  ['soppa', ['soppa']],
  ['sallad', ['sallad', 'bowl']],
  ['gryta', ['gryta', 'grytor', 'wok', 'curry', 'chili', 'gulasch', 'stroganoff', 'kalops', 'dal ']],
  ['ugn', ['gratang', 'ugn', 'paj', 'pudding', 'fars']],
  ['frukost', ['frukost', 'grot', 'omelett', 'yoghurt', 'overnight', 'smoothie', 'pannkak']],
]

export function receptsymbol(recept: Pick<Recept, 'namn' | 'taggar' | 'tillagningssatt'>): Receptsymbol {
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
  ugn: 'Ugnsrätt',
  frukost: 'Frukost',
  ovrigt: 'Recept',
}
