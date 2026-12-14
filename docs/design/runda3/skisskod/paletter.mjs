// Färgerna i de tre riktningarna i designrunda 3, i ljust och mörkt läge.
// Grunden är appens nuvarande värden (src/stil/tokens.css). Bara det som står här är nytt eller ändrat.
// Kontrasten räknas av kontrast.mjs, med samma formel som src/lib/kontrast.ts (WCAG 2.x).

/** Appens nuvarande värden efter designrunda 2. Alla tre riktningarna utgår från dem. */
export const GRUND = {
  ljust: {
    bakgrund: '#eae8e2', yta: '#fefdfb', 'yta-hog': '#efede8', 'yta-hogst': '#dcd9d1', linje: '#dcd9d1', avdelare: '#efede8', spar: '#eae8e2',
    kontur: '#7c7f77', text: '#1b1d1a', 'text-svag': '#4d5049',
    accent: '#1d6656', 'accent-text': '#ffffff', 'accent-yta': '#cfe6dd', 'pa-accent-yta': '#0b3a30',
    data: '#3d5671', 'data-svag': '#738496', 'data-band': 'rgb(61 86 113 / 0.1)',
    'invers-yta': '#2a2d29', 'invers-text': '#fbfaf7', 'invers-accent': '#a9d2c3', tryck: 'rgb(27 29 26 / 0.08)',
  },
  morkt: {
    bakgrund: '#0e100e', yta: '#1e211e', 'yta-hog': '#2b2f2b', 'yta-hogst': '#323631', linje: '#323631', avdelare: '#2b2f2b', spar: '#2b2f2b',
    kontur: '#8b8f88', text: '#e5e5e0', 'text-svag': '#b4b7b0',
    accent: '#8dcdb8', 'accent-text': '#08302a', 'accent-yta': '#1f3b34', 'pa-accent-yta': '#cdebe0',
    data: '#a9bed6', 'data-svag': '#6f7d8c', 'data-band': 'rgb(169 190 214 / 0.12)',
    'invers-yta': '#e5e5e0', 'invers-text': '#1b1d1a', 'invers-accent': '#1d6656', tryck: 'rgb(229 229 224 / 0.1)',
  },
}

/**
 * A – Levande färgspråk. Fyra områdesfärger, var och en med
 *   ton (ikoner, linjer, text på ytor), yta (tonad behållare), pa-yta (text på den tonade ytan), svag (planerat, punkter).
 * Kropp har dessutom en fylld variant för huvudkortet.
 * Plan och handlingar är appens gran (accent), oförändrad.
 */
export const A = {
  ljust: {
    ...GRUND.ljust,
    mat: '#a3472a', 'mat-yta': '#fae4d8', 'pa-mat-yta': '#5e2311', 'mat-svag': '#c98067',
    akt: '#17628e', 'akt-yta': '#d9eaf4', 'pa-akt-yta': '#0b3550', 'akt-svag': '#6f9fbe',
    kropp: '#30377a', 'kropp-yta': '#e3e5f4', 'pa-kropp-yta': '#1b2050', 'kropp-svag': '#8a90c2',
    'kropp-fylld': '#262c5e', 'pa-kropp-fylld': '#f4f5fb', 'pa-kropp-fylld-svag': '#c5cbee', 'kropp-fylld-punkt': '#8f99d6', 'kropp-fylld-linje': '#3b4278',
    plan: '#1d6656', 'plan-yta': '#cfe6dd', 'pa-plan-yta': '#0b3a30',
  },
  morkt: {
    ...GRUND.morkt,
    mat: '#f0a68a', 'mat-yta': '#3a251c', 'pa-mat-yta': '#fcdccf', 'mat-svag': '#a5705c',
    akt: '#8fc8ea', 'akt-yta': '#12303f', 'pa-akt-yta': '#d2ebf8', 'akt-svag': '#5f8aa3',
    kropp: '#b5bbf2', 'kropp-yta': '#242853', 'pa-kropp-yta': '#e2e4fc', 'kropp-svag': '#7f85b8',
    'kropp-fylld': '#232850', 'pa-kropp-fylld': '#eceefc', 'pa-kropp-fylld-svag': '#b9bfe8', 'kropp-fylld-punkt': '#8088c4', 'kropp-fylld-linje': '#383e70',
    plan: '#8dcdb8', 'plan-yta': '#1f3b34', 'pa-plan-yta': '#cdebe0',
  },
}

/** B – Bento och karaktär. Samma färger som i dag; ljusare bakgrund och vita rutor med mjuk skugga. */
export const B = {
  ljust: {
    ...GRUND.ljust,
    bakgrund: '#efeee9', yta: '#ffffff', 'yta-hog': '#f3f2ee', text: '#161815',
    'ruta-fylld': '#1f2a24', 'pa-ruta-fylld': '#f3f5f1', 'pa-ruta-fylld-svag': '#b9c4bd',
    skugga: '0 1px 2px rgb(40 38 30 / 0.06), 0 6px 16px rgb(40 38 30 / 0.07)',
  },
  morkt: {
    ...GRUND.morkt,
    bakgrund: '#0c0e0c', yta: '#1c1f1c', 'yta-hog': '#272a27', text: '#ecece7',
    'ruta-fylld': '#203a32', 'pa-ruta-fylld': '#e9f3ee', 'pa-ruta-fylld-svag': '#a9c4b9',
    skugga: 'none',
  },
}

/** C – Matglädje. Varmare neutrala toner (gräddvitt och brunsvart), samma gran för handlingar och samma blågrå data. */
export const C = {
  ljust: {
    ...GRUND.ljust,
    bakgrund: '#f2ece2', yta: '#fffcf7', 'yta-hog': '#f5eee4', 'yta-hogst': '#e8ded0', linje: '#e3d9ca', avdelare: '#f0e8dc', spar: '#ede5d8',
    kontur: '#857868', text: '#251f19', 'text-svag': '#5a4f44',
    'ill-1': '#e7a07c', 'ill-2': '#f6e4d0', 'ill-3': '#9cc27a', 'bild-filter': 'none',
  },
  morkt: {
    ...GRUND.morkt,
    bakgrund: '#12100d', yta: '#211c17', 'yta-hog': '#2d2720', 'yta-hogst': '#373028', linje: '#373028', avdelare: '#2d2720', spar: '#2d2720',
    kontur: '#91877a', text: '#efe8dd', 'text-svag': '#c0b5a7',
    'ill-1': '#b8694a', 'ill-2': '#3a2e24', 'ill-3': '#5f8a45', 'bild-filter': 'brightness(0.88) saturate(0.92)',
  },
}

export const PALETTER = { a: A, b: B, c: C }

/** Gör om en palett till CSS-variabler. Läget väljs av colorScheme i Playwright. */
export function paletteCss(p) {
  const rad = (o) => Object.entries(o).map(([k, v]) => `--${k}:${v}`).join(';')
  return `:root{${rad(p.ljust)}}@media (prefers-color-scheme: dark){:root{${rad(p.morkt)}}}`
}

/**
 * Par som ska klara kontrastkraven i avsnitt 8: text 4,5:1, grafik och kontroller 3:1.
 * [förgrund, bakgrund, krav, vad det används till]
 */
export const KONTROLLER = {
  a: [
    ['mat', 'yta', 4.5, 'Mat: ikon, linje och text på kort'],
    ['mat', 'bakgrund', 4.5, 'Mat: text på sidan'],
    ['pa-mat-yta', 'mat-yta', 4.5, 'Mat: text på tonad yta'],
    ['text', 'mat-yta', 4.5, 'Brödtext på tonad matyta'],
    ['text-svag', 'mat-yta', 4.5, 'Dämpad text på tonad matyta'],
    ['mat', 'mat-yta', 3, 'Mat: mätare och ikon på tonad yta'],
    ['mat-svag', 'yta', 3, 'Mat: planerat (rand) och punkter'],
    ['akt', 'yta', 4.5, 'Aktivitet: ikon, linje och text på kort'],
    ['pa-akt-yta', 'akt-yta', 4.5, 'Aktivitet: text på tonad yta'],
    ['text-svag', 'akt-yta', 4.5, 'Dämpad text på tonad aktivitetsyta'],
    ['akt', 'akt-yta', 3, 'Aktivitet: mätare på tonad yta'],
    ['kropp', 'yta', 4.5, 'Kropp: ikon, linje och text på kort'],
    ['pa-kropp-yta', 'kropp-yta', 4.5, 'Kropp: text på tonad yta'],
    ['text-svag', 'kropp-yta', 4.5, 'Dämpad text på tonad kroppsyta'],
    ['pa-kropp-fylld', 'kropp-fylld', 4.5, 'Huvudkortet: stort tal och text'],
    ['pa-kropp-fylld-svag', 'kropp-fylld', 4.5, 'Huvudkortet: dämpad text'],
    ['kropp-fylld-punkt', 'kropp-fylld', 3, 'Huvudkortet: vägningar i grafen'],
    ['plan', 'yta', 4.5, 'Plan och handlingar (gran) på kort'],
    ['plan', 'bakgrund', 4.5, 'Plan och handlingar (gran) på sidan'],
    ['pa-plan-yta', 'plan-yta', 4.5, 'Text på tonad knapp'],
    ['accent-text', 'accent', 4.5, 'Text på huvudknapp'],
  ],
  b: [
    ['text', 'bakgrund', 4.5, 'Text på sidan'],
    ['text-svag', 'bakgrund', 4.5, 'Dämpad text på sidan'],
    ['text-svag', 'yta', 4.5, 'Dämpad text i rutor'],
    ['accent', 'yta', 4.5, 'Gran på rutor'],
    ['accent', 'bakgrund', 4.5, 'Gran på sidan'],
    ['pa-accent-yta', 'accent-yta', 4.5, 'Text i tonad ruta (nästa måltid)'],
    ['data', 'yta', 4.5, 'Data: tal och trendlinje'],
    ['data-svag', 'yta', 3, 'Data: vägningar och planerat'],
    ['pa-ruta-fylld', 'ruta-fylld', 4.5, 'Mörk ruta: tal och text'],
    ['pa-ruta-fylld-svag', 'ruta-fylld', 4.5, 'Mörk ruta: dämpad text'],
    ['kontur', 'yta', 3, 'Kontur (kryssrutor, inaktiva ikoner)'],
    ['accent-text', 'accent', 4.5, 'Text på huvudknapp'],
  ],
  c: [
    ['text', 'bakgrund', 4.5, 'Text på sidan'],
    ['text-svag', 'bakgrund', 4.5, 'Dämpad text på sidan'],
    ['text-svag', 'yta', 4.5, 'Dämpad text på kort'],
    ['text-svag', 'yta-hog', 4.5, 'Dämpad text i tonad ruta'],
    ['accent', 'yta', 4.5, 'Gran på kort'],
    ['accent', 'bakgrund', 4.5, 'Gran på sidan'],
    ['pa-accent-yta', 'accent-yta', 4.5, 'Text på tonad knapp'],
    ['data', 'yta', 4.5, 'Data: tal och trendlinje'],
    ['data-svag', 'yta', 3, 'Data: vägningar och planerat'],
    ['kontur', 'yta', 3, 'Kontur (kryssrutor, inaktiva ikoner)'],
    ['kontur', 'bakgrund', 3, 'Kontur på sidan'],
    ['accent-text', 'accent', 4.5, 'Text på huvudknapp'],
  ],
}
