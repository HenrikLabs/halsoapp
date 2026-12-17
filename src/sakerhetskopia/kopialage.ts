/**
 * E1 · S2: tillståndet för Spara säkerhetskopia. Ren funktion.
 *
 * Den väntande filen (om delningen nekades eller inte stöds) hör till ett bildläge. Byte av läge eller
 * en ny export ökar generationen och tömmer den väntande filen. Svar från en äldre generation ignoreras,
 * så att en fil som skapades före bytet aldrig kan delas efteråt.
 */
import { formateraBytes } from '../lib/tal'

export interface Vantande<F> {
  fil: F
  kanDela: boolean
  /** Bildläget som filen skapades med. */
  medBilder: boolean
}

export interface Kopialage<F> {
  medBilder: boolean
  generation: number
  vantande: Vantande<F> | null
  meddelande: string | null
}

export type Kopiahandelse<F> =
  | { typ: 'valjLage'; medBilder: boolean }
  | { typ: 'start' }
  | { typ: 'vantar'; generation: number; vantande: Vantande<F>; meddelande: string | null }
  | { typ: 'besked'; generation: number; meddelande: string | null }

export const STARTLAGE: Kopialage<never> = { medBilder: true, generation: 0, vantande: null, meddelande: null }

export function kopiaReducer<F>(l: Kopialage<F>, h: Kopiahandelse<F>): Kopialage<F> {
  switch (h.typ) {
    case 'valjLage':
      if (h.medBilder === l.medBilder) return l
      return { medBilder: h.medBilder, generation: l.generation + 1, vantande: null, meddelande: null }
    case 'start':
      return { ...l, generation: l.generation + 1, vantande: null, meddelande: null }
    case 'vantar':
      if (h.generation !== l.generation || h.vantande.medBilder !== l.medBilder) return l
      return { ...l, vantande: h.vantande, meddelande: h.meddelande }
    case 'besked':
      if (h.generation !== l.generation) return l
      return { ...l, vantande: null, meddelande: h.meddelande }
  }
}

/** Det faktiska innehållet i filen: ”med bilder, 6,4 MB”. */
export function innehallstext(medBilder: boolean, bytes: number): string {
  return `${medBilder ? 'med bilder' : 'utan bilder'}, ${formateraBytes(bytes)}`
}
