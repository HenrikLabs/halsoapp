/**
 * Genvägarna överst i receptbläddringen (designrunda 4, del 2). En genväg slår bara på ett befintligt
 * filter, och visas sedan som ett chip bland de aktiva filtren. Nästa tryck slår av det. Rena funktioner.
 * Gränserna står i docs/BESLUT.md och docs/AI-INSTRUKTION.md.
 */
import type { Receptfilter } from './lista'

/** Snabbt: högst så här många minuter total tid. */
export const SNABBT_MINUTER = 30
/** Proteinrikt: minst så här många gram protein per portion. */
export const PROTEINRIKT_GRAM = 40

export type Genvag = 'snabbt' | 'proteinrikt' | 'mealprep' | 'helgmat'

interface Genvagsdef {
  id: Genvag
  text: string
  arAktiv: (f: Receptfilter) => boolean
  pa: (f: Receptfilter) => Receptfilter
  av: (f: Receptfilter) => Receptfilter
}

function taggGenvag(id: Genvag, text: string, tagg: string): Genvagsdef {
  return {
    id,
    text,
    arAktiv: (f) => f.taggar.includes(tagg),
    pa: (f) => ({ ...f, taggar: [...f.taggar, tagg] }),
    av: (f) => ({ ...f, taggar: f.taggar.filter((t) => t !== tagg) }),
  }
}

export const GENVAGAR: readonly Genvagsdef[] = [
  {
    id: 'snabbt',
    text: 'Snabbt',
    arAktiv: (f) => f.maxTid === SNABBT_MINUTER,
    pa: (f) => ({ ...f, maxTid: SNABBT_MINUTER }),
    av: (f) => ({ ...f, maxTid: null }),
  },
  {
    id: 'proteinrikt',
    text: 'Proteinrikt',
    arAktiv: (f) => f.minProtein === PROTEINRIKT_GRAM,
    pa: (f) => ({ ...f, minProtein: PROTEINRIKT_GRAM }),
    av: (f) => ({ ...f, minProtein: null }),
  },
  taggGenvag('mealprep', 'Meal prep', 'meal prep'),
  taggGenvag('helgmat', 'Helgmat', 'helg'),
]

function hitta(id: Genvag): Genvagsdef {
  const g = GENVAGAR.find((x) => x.id === id)
  if (!g) throw new Error(`Okänd genväg: ${id}`)
  return g
}

export function genvagAktiv(f: Receptfilter, id: Genvag): boolean {
  return hitta(id).arAktiv(f)
}

/** Slår på genvägens filter, eller av det om det redan är på. */
export function vaxlaGenvag(f: Receptfilter, id: Genvag): Receptfilter {
  const g = hitta(id)
  return g.arAktiv(f) ? g.av(f) : g.pa(f)
}
