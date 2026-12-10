/**
 * Markerade dagar och perioder: sjuk, resa, fest/julbord, hård träning, dålig sömn, salt mat, annat.
 * En tagg av samma typ som ligger dagen före eller efter slås ihop till en period, så att tre
 * sjukdagar i rad blir en period med ett tryck per dag. Rena funktioner som ger ändringar för Ångra.
 */
import { dagarMellan, formateraDatum, laggTillDagar, type Datum } from '../lib/datum'
import type { Dagstagg, Taggtyp, Tidpunkt } from '../db/typer'
import type { Andring } from './andringar'

export const TAGGTYPER: readonly Taggtyp[] = ['sjuk', 'resa', 'fest', 'hard_traning', 'dalig_somn', 'salt_mat', 'annat']

export const TAGG_NAMN: Record<Taggtyp, string> = {
  sjuk: 'Sjuk',
  resa: 'Resa',
  fest: 'Fest/julbord',
  hard_traning: 'Hård träning',
  dalig_somn: 'Dålig sömn',
  salt_mat: 'Salt mat',
  annat: 'Annat',
}

/** Räknas en dag med taggen bort från analysen? Sparas i meta under `taggregler`. */
export type Taggregler = Record<Taggtyp, boolean>

export const STANDARD_TAGGREGLER: Taggregler = {
  sjuk: true,
  resa: true,
  fest: false,
  hard_traning: false,
  dalig_somn: false,
  salt_mat: false,
  annat: false,
}

export function tolkaTaggregler(varde: unknown): Taggregler {
  const v = (varde ?? {}) as Record<string, unknown>
  const regler = { ...STANDARD_TAGGREGLER }
  for (const t of TAGGTYPER) if (typeof v[t] === 'boolean') regler[t] = v[t]
  return regler
}

/** Taggar som gäller ett datum. */
export function taggarPa(taggar: readonly Dagstagg[], datum: Datum): Dagstagg[] {
  return taggar.filter((t) => t.fran <= datum && t.till >= datum).sort((a, b) => TAGGTYPER.indexOf(a.typ) - TAGGTYPER.indexOf(b.typ))
}

/** Taggar som berör ett intervall (båda dagarna med). */
export function taggarIIntervall(taggar: readonly Dagstagg[], fran: Datum, till: Datum): Dagstagg[] {
  return taggar.filter((t) => t.fran <= till && t.till >= fran).sort((a, b) => a.fran.localeCompare(b.fran))
}

/** Räknas dagen bort från analysen? */
export function arBortraknad(taggar: readonly Dagstagg[], datum: Datum, regler: Taggregler): boolean {
  return taggarPa(taggar, datum).some((t) => regler[t.typ])
}

/** ”Sjuk” eller ”Annat: flytt”. */
export function taggtext(t: Pick<Dagstagg, 'typ' | 'text'>): string {
  return t.text ? `${TAGG_NAMN[t.typ]}: ${t.text}` : TAGG_NAMN[t.typ]
}

/** ”Sjuk 3–5 jan” eller ”Sjuk 3 jan”. */
export function taggperiodtext(t: Pick<Dagstagg, 'typ' | 'text' | 'fran' | 'till'>): string {
  const period = t.fran === t.till ? formateraDatum(t.fran) : `${formateraDatum(t.fran)}–${formateraDatum(t.till)}`
  return `${taggtext(t)} ${period}`
}

/**
 * Sätter en tagg på perioden fran–till. Taggar av samma typ (och samma text för ”annat”) som
 * överlappar eller ligger dagen intill slås ihop till en period. Ger ändringarna.
 */
export function sattTagg(
  taggar: readonly Dagstagg[],
  typ: Taggtyp,
  fran: Datum,
  till: Datum,
  text: string | null,
  nu: Tidpunkt,
  nyttId: () => string,
): Andring[] {
  if (till < fran) [fran, till] = [till, fran]
  const t = text?.trim() || null
  const grannar = taggar.filter(
    (x) => x.typ === typ && (typ !== 'annat' || x.text === t) && x.fran <= laggTillDagar(till, 1) && x.till >= laggTillDagar(fran, -1),
  )
  if (grannar.length === 0) {
    const ny: Dagstagg = { id: nyttId(), typ, fran, till, text: t, skapad: nu, andrad: nu }
    return [{ tabell: 'dagstagg', nyckel: ny.id, fore: undefined, efter: ny }]
  }
  const [forsta, ...ovriga] = [...grannar].sort((a, b) => a.fran.localeCompare(b.fran))
  if (!forsta) return []
  const nyFran = [fran, ...grannar.map((g) => g.fran)].sort()[0] ?? fran
  const nyTill = [till, ...grannar.map((g) => g.till)].sort().at(-1) ?? till
  const andringar: Andring[] = []
  if (nyFran !== forsta.fran || nyTill !== forsta.till) {
    andringar.push({ tabell: 'dagstagg', nyckel: forsta.id, fore: forsta, efter: { ...forsta, fran: nyFran, till: nyTill, andrad: nu } })
  }
  for (const o of ovriga) andringar.push({ tabell: 'dagstagg', nyckel: o.id, fore: o, efter: undefined })
  return andringar
}

/**
 * Tar bort en typ av tagg från en dag. Ligger dagen mitt i en period delas perioden i två;
 * i början eller slutet krymper den. Ger ändringarna.
 */
export function taBortTaggPaDag(taggar: readonly Dagstagg[], typ: Taggtyp, datum: Datum, nu: Tidpunkt, nyttId: () => string): Andring[] {
  const andringar: Andring[] = []
  for (const t of taggar) {
    if (t.typ !== typ || t.fran > datum || t.till < datum) continue
    if (t.fran === datum && t.till === datum) {
      andringar.push({ tabell: 'dagstagg', nyckel: t.id, fore: t, efter: undefined })
    } else if (t.fran === datum) {
      andringar.push({ tabell: 'dagstagg', nyckel: t.id, fore: t, efter: { ...t, fran: laggTillDagar(datum, 1), andrad: nu } })
    } else if (t.till === datum) {
      andringar.push({ tabell: 'dagstagg', nyckel: t.id, fore: t, efter: { ...t, till: laggTillDagar(datum, -1), andrad: nu } })
    } else {
      andringar.push({ tabell: 'dagstagg', nyckel: t.id, fore: t, efter: { ...t, till: laggTillDagar(datum, -1), andrad: nu } })
      const ny: Dagstagg = { ...t, id: nyttId(), fran: laggTillDagar(datum, 1), skapad: nu, andrad: nu }
      andringar.push({ tabell: 'dagstagg', nyckel: ny.id, fore: undefined, efter: ny })
    }
  }
  return andringar
}

/** Tar bort en hel tagg (hela perioden). */
export function taBortTagg(tagg: Dagstagg): Andring[] {
  return [{ tabell: 'dagstagg', nyckel: tagg.id, fore: tagg, efter: undefined }]
}

/** Antal dagar i taggens period inom intervallet. */
export function taggdagar(t: Pick<Dagstagg, 'fran' | 'till'>, fran: Datum, till: Datum): number {
  const a = t.fran > fran ? t.fran : fran
  const b = t.till < till ? t.till : till
  return b < a ? 0 : dagarMellan(a, b) + 1
}
