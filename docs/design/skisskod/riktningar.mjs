// Tokens för de tre riktningarna. Samma värden används i skisserna och i kontrastkontrollen.
export const RIKTNINGAR = {
  a: {
    namn: 'A – Nordiskt lugn',
    kort: 'nordiskt-lugn',
    typsnitt: 'Roboto',
    ikoner: 'material-rounded',
    radie: { liten: 8, falt: 12, grupp: 20, inre: 6, ark: 28, knapp: 999 },
    tathet: { rad: 56, sektion: 24, marginal: 16 },
    ljust: {
      bg: '#F4F3EF', yta: '#FBFAF7', ytaHog: '#EAE8E2', linje: '#DCD9D1',
      text: '#1B1D1A', textSvag: '#5C5F58',
      accent: '#1D6656', paAccent: '#FFFFFF', accentYta: '#CFE6DD', paAccentYta: '#0B3A30',
      data: '#3D5671', dataSvag: '#738496', varning: '#8A5A0F', fel: '#B3261E', nav: '#EAE8E2',
    },
    morkt: {
      bg: '#131513', yta: '#1B1E1B', ytaHog: '#232723', linje: '#323631',
      text: '#E5E5E0', textSvag: '#A6A9A2',
      accent: '#8DCDB8', paAccent: '#08302A', accentYta: '#1F3B34', paAccentYta: '#CDEBE0',
      data: '#A9BED6', dataSvag: '#6F7D8C', varning: '#E3AE5B', fel: '#F2B8B5', nav: '#1B1E1B',
    },
  },
  b: {
    namn: 'B – Klar precision',
    kort: 'klar-precision',
    typsnitt: 'Inter',
    ikoner: 'material-outlined',
    radie: { liten: 4, falt: 8, grupp: 10, inre: 4, ark: 16, knapp: 10 },
    tathet: { rad: 50, sektion: 20, marginal: 20 },
    ljust: {
      bg: '#FFFFFF', yta: '#FFFFFF', ytaHog: '#F1F3F6', linje: '#E3E6EB',
      text: '#121620', textSvag: '#596070',
      accent: '#3F44B5', paAccent: '#FFFFFF', accentYta: '#E6E7FA', paAccentYta: '#22266E',
      data: '#2D6A92', dataSvag: '#708BA1', varning: '#8A5A0F', fel: '#B3261E', nav: '#FFFFFF',
    },
    morkt: {
      bg: '#111318', yta: '#161920', ytaHog: '#1E222A', linje: '#2A2F38',
      text: '#E3E6EB', textSvag: '#9BA2AF',
      accent: '#AEB2F6', paAccent: '#1B1E57', accentYta: '#272B55', paAccentYta: '#DDDFFC',
      data: '#8CC3E6', dataSvag: '#5F7688', varning: '#E3AE5B', fel: '#F2B8B5', nav: '#111318',
    },
  },
  c: {
    namn: 'C – Varm och köksnära',
    kort: 'varm-och-koksnara',
    typsnitt: 'Figtree',
    ikoner: 'phosphor',
    radie: { liten: 12, falt: 16, grupp: 24, inre: 12, ark: 28, knapp: 999 },
    tathet: { rad: 60, sektion: 32, marginal: 20 },
    ljust: {
      bg: '#F9F5EF', yta: '#FFFDF9', ytaHog: '#F0E9DF', linje: '#E4DBCE',
      text: '#231E19', textSvag: '#675D53',
      accent: '#9E4B2C', paAccent: '#FFFFFF', accentYta: '#F5DDD1', paAccentYta: '#4A1E0E',
      data: '#3F4D66', dataSvag: '#7C8597', varning: '#80560E', fel: '#B3261E', nav: '#F0E9DF',
    },
    morkt: {
      bg: '#171411', yta: '#1F1B17', ytaHog: '#29241F', linje: '#3A332C',
      text: '#ECE5DC', textSvag: '#B1A699',
      accent: '#EBA889', paAccent: '#3E1607', accentYta: '#472A1E', paAccentYta: '#F8DCCD',
      data: '#B2C1DA', dataSvag: '#717A8A', varning: '#E3AE5B', fel: '#F2B8B5', nav: '#1F1B17',
    },
  },
}

// Kontrast enligt WCAG 2.x
function lum(hex) {
  const v = hex.replace('#', '').match(/../g).map((h) => parseInt(h, 16) / 255)
  const l = v.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2]
}
export function kontrast(a, b) {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p)
  return (x + 0.05) / (y + 0.05)
}

export const PAR = [
  ['Brödtext på bakgrund', 'text', 'bg', 4.5],
  ['Brödtext på upphöjd yta', 'text', 'ytaHog', 4.5],
  ['Dämpad text på bakgrund', 'textSvag', 'bg', 4.5],
  ['Dämpad text på upphöjd yta', 'textSvag', 'ytaHog', 4.5],
  ['Text på huvudknapp', 'paAccent', 'accent', 4.5],
  ['Accent som text/ikon på bakgrund', 'accent', 'bg', 4.5],
  ['Text på accentyta (vald flik, idag)', 'paAccentYta', 'accentYta', 4.5],
  ['Trendlinje på bakgrund', 'data', 'bg', 3],
  ['Trendlinje på upphöjd yta', 'data', 'ytaHog', 3],
  ['Mätpunkter på bakgrund', 'dataSvag', 'bg', 3],
  ['Mätpunkter på upphöjd yta', 'dataSvag', 'ytaHog', 3],
  ['Varningstext på bakgrund', 'varning', 'bg', 4.5],
  ['Feltext på bakgrund', 'fel', 'bg', 4.5],
]
