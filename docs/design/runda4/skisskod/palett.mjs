// Färgerna i designrunda 4: en gemensam neutral grund för hela appen, och några varmare ytor för matläget.
// Grunden är B från runda 3 (som i sin tur bygger på appens tokens.css). Bara det som står här är nytt eller ändrat.
// Kontrasten räknas av kontrast.mjs, med samma formel som src/lib/kontrast.ts (WCAG 2.x).

/** Gemensam grund. Neutral gråskala, gran bara för handlingar, data i blågrått. */
const GRUND = {
  ljust: {
    bakgrund: '#efeee9', yta: '#ffffff', 'yta-hog': '#f3f2ee', 'yta-hogst': '#dcd9d1', linje: '#dcd9d1', avdelare: '#efede8', spar: '#eae8e2',
    kontur: '#7c7f77', text: '#161815', 'text-svag': '#4d5049',
    accent: '#1d6656', 'accent-text': '#ffffff', 'accent-yta': '#cfe6dd', 'pa-accent-yta': '#0b3a30',
    data: '#3d5671', 'data-svag': '#738496', 'data-band': 'rgb(61 86 113 / 0.1)',
    'invers-yta': '#2a2d29', 'invers-text': '#fbfaf7', 'invers-accent': '#a9d2c3', tryck: 'rgb(27 29 26 / 0.08)', sloja: 'rgb(20 22 20 / 0.4)',
    skugga: '0 1px 2px rgb(40 38 30 / 0.06), 0 6px 16px rgb(40 38 30 / 0.07)',
    // Knappar som ligger på en bild (tillbaka, favorit, meny): nästan vit platta, mörk ikon.
    'pa-bild-yta': '#ffffff', 'pa-bild-text': '#161815',
  },
  morkt: {
    bakgrund: '#0c0e0c', yta: '#1c1f1c', 'yta-hog': '#272a27', 'yta-hogst': '#323631', linje: '#323631', avdelare: '#2b2f2b', spar: '#2b2f2b',
    kontur: '#8b8f88', text: '#ecece7', 'text-svag': '#b4b7b0',
    accent: '#8dcdb8', 'accent-text': '#08302a', 'accent-yta': '#1f3b34', 'pa-accent-yta': '#cdebe0',
    data: '#a9bed6', 'data-svag': '#6f7d8c', 'data-band': 'rgb(169 190 214 / 0.12)',
    'invers-yta': '#e5e5e0', 'invers-text': '#1b1d1a', 'invers-accent': '#1d6656', tryck: 'rgb(229 229 224 / 0.1)', sloja: 'rgb(0 0 0 / 0.55)',
    skugga: 'none',
    'pa-bild-yta': '#1c1f1c', 'pa-bild-text': '#ecece7',
  },
}

/**
 * Matläget: samma bakgrund, text, accent och data. Bara korten är något varmare (”varm-yta”),
 * och illustrationerna har två varma toner och tre dämpade bakgrunder (som bordsytor på ett foto).
 * Bilder och illustrationer dämpas något i mörkt läge (bild-filter).
 */
const MAT = {
  ljust: {
    'varm-yta': '#fffaf3', 'varm-yta-hog': '#f6eee3', 'varm-avdelare': '#f1e8dc',
    'ill-linje': '#2b241d', 'ill-1': '#e39a73', 'ill-2': '#f7e6d2', 'ill-3': '#9cc27a',
    'ill-bg-sand': '#efe3cf', 'ill-bg-salvia': '#dfe6d3', 'ill-bg-aprikos': '#f6ddcc',
    'bild-filter': 'none',
  },
  morkt: {
    'varm-yta': '#211d18', 'varm-yta-hog': '#2d2721', 'varm-avdelare': '#332c25',
    'ill-linje': '#efe6da', 'ill-1': '#b8694a', 'ill-2': '#3e3227', 'ill-3': '#6b9150',
    'ill-bg-sand': '#2f2820', 'ill-bg-salvia': '#252c22', 'ill-bg-aprikos': '#35261f',
    'bild-filter': 'brightness(0.86) saturate(0.9)',
  },
}

export const PALETT = { ljust: { ...GRUND.ljust, ...MAT.ljust }, morkt: { ...GRUND.morkt, ...MAT.morkt } }

/** Gör om paletten till CSS-variabler. Läget väljs av colorScheme i Playwright. */
export function palettCss(p = PALETT) {
  const rad = (o) => Object.entries(o).map(([k, v]) => `--${k}:${v}`).join(';')
  return `:root{${rad(p.ljust)}}@media (prefers-color-scheme: dark){:root{${rad(p.morkt)}}}`
}

/**
 * Par som ska klara kontrastkraven i avsnitt 8: text 4,5:1, grafik och kontroller 3:1.
 * [förgrund, bakgrund, krav, vad det används till]
 */
export const KONTROLLER = [
  // Gemensamt
  ['text', 'bakgrund', 4.5, 'Text på sidan'],
  ['text-svag', 'bakgrund', 4.5, 'Dämpad text på sidan'],
  ['text-svag', 'yta', 4.5, 'Dämpad text i rutor och listor'],
  ['text-svag', 'yta-hog', 4.5, 'Dämpad text på högre yta (fält, segment)'],
  ['accent', 'yta', 4.5, 'Gran (textknapp, vald) i rutor'],
  ['accent', 'bakgrund', 4.5, 'Gran på sidan'],
  ['pa-accent-yta', 'accent-yta', 4.5, 'Text på sekundär knapp och valt filter'],
  ['accent-text', 'accent', 4.5, 'Text på huvudknapp'],
  ['data', 'yta', 4.5, 'Data: tal, trendlinje, fylld båge'],
  ['data-svag', 'yta', 3, 'Data: vägningar och planerat (rand)'],
  ['kontur', 'yta', 3, 'Kontur (kryssrutor, inaktiva ikoner, ring)'],
  ['kontur', 'bakgrund', 3, 'Kontur på sidan (chips, sökfält)'],
  ['text', 'yta', 4.5, 'Text i rutor'],
  // Matläget
  ['text', 'varm-yta', 4.5, 'Text på varmt kort'],
  ['text-svag', 'varm-yta', 4.5, 'Dämpad text på varmt kort'],
  ['text-svag', 'varm-yta-hog', 4.5, 'Dämpad text på högre varm yta'],
  ['accent', 'varm-yta', 4.5, 'Gran på varmt kort (hjärta, textknapp)'],
  ['kontur', 'varm-yta', 3, 'Kontur på varmt kort'],
  ['data-svag', 'varm-yta', 3, 'Planerat på varmt kort'],
  ['ill-linje', 'ill-bg-sand', 3, 'Illustration: linje på sandbakgrund'],
  ['ill-linje', 'ill-bg-salvia', 3, 'Illustration: linje på salviabakgrund'],
  ['ill-linje', 'ill-bg-aprikos', 3, 'Illustration: linje på aprikosbakgrund'],
  ['pa-bild-text', 'pa-bild-yta', 4.5, 'Ikon på knapp över bild'],
]
