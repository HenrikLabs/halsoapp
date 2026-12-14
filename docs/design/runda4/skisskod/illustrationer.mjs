// Kategoriillustrationer i C:s stil (runda 3): en linje i samma tjocklek överallt och två varma toner.
// En per receptsymbol som appen redan härleder (src/recept/kategori.ts): tacos, pizza, pasta, soppa, sallad,
// gryta, ugn, frukost och övrigt. Färgerna kommer från CSS-variablerna i palett.mjs, så att de följer ljust och mörkt läge.
// Platshållarna för foton (rätter ovanifrån) återanvänds från runda 3. Inga bilder hämtas från nätet.
import { bild as fotoRunda3 } from '../../runda3/skisskod/illustrationer.mjs'

const L = 'stroke="var(--ill-linje)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"'
const KAT = {
  tacos: `<path d="M8 40a24 20 0 0 1 48 0z" fill="var(--ill-2)" ${L}/><path d="M14 38c3-5 7-1 10-5s7 2 10-3 7 3 10 1 6 3 8 3" fill="none" ${L}/><circle cx="22" cy="31" r="2.6" fill="var(--ill-3)" ${L}/><circle cx="38" cy="29" r="2.6" fill="var(--ill-1)" ${L}/><path d="M6 44h52" ${L}/>`,
  pizza: `<circle cx="32" cy="33" r="22" fill="var(--ill-2)" ${L}/><circle cx="32" cy="33" r="16" fill="var(--ill-1)" ${L}/><circle cx="26" cy="28" r="3" fill="var(--ill-2)" ${L}/><circle cx="38" cy="31" r="3" fill="var(--ill-2)" ${L}/><circle cx="30" cy="40" r="3" fill="var(--ill-2)" ${L}/><path d="M32 33L48 18" ${L}/>`,
  pasta: `<circle cx="32" cy="36" r="20" fill="var(--ill-2)" ${L}/><path d="M18 34c6-6 10 6 16 0s10 6 12 0M20 42c6-6 10 6 16 0s8 4 10 0" fill="none" ${L}/><path d="M44 10l-8 22" ${L}/>`,
  soppa: `<path d="M8 30h48a24 20 0 0 1-48 0z" fill="var(--ill-1)" ${L}/><path d="M6 30h52" ${L}/><path d="M24 22c0-4 4-4 4-8M34 22c0-4 4-4 4-8" fill="none" ${L}/><path d="M46 30l10-18" ${L}/><ellipse cx="57" cy="10" rx="3" ry="4" fill="var(--ill-2)" ${L} transform="rotate(30 57 10)"/>`,
  sallad: `<path d="M8 32h48a24 20 0 0 1-48 0z" fill="var(--ill-2)" ${L}/><path d="M16 31c0-10 10-12 14-6 2-8 14-8 16 6" fill="var(--ill-3)" ${L}/><circle cx="40" cy="27" r="3" fill="var(--ill-1)" ${L}/>`,
  gryta: `<path d="M10 28h44v10a14 14 0 0 1-14 14H24a14 14 0 0 1-14-14z" fill="var(--ill-1)" ${L}/><path d="M6 28h52" ${L}/><path d="M22 28v-4a10 4 0 0 1 20 0v4" fill="var(--ill-2)" ${L}/><path d="M32 20v-4" ${L}/>`,
  gratang: `<ellipse cx="6.5" cy="34" rx="3.5" ry="5" fill="none" ${L}/><ellipse cx="57.5" cy="34" rx="3.5" ry="5" fill="none" ${L}/><ellipse cx="32" cy="34" rx="23" ry="16" fill="var(--ill-1)" ${L}/><ellipse cx="32" cy="34" rx="17" ry="11" fill="var(--ill-2)" ${L}/><circle cx="25" cy="31" r="2.2" fill="var(--ill-1)" ${L}/><circle cx="35" cy="38" r="2.2" fill="var(--ill-1)" ${L}/><circle cx="40" cy="30" r="2.4" fill="var(--ill-3)" ${L}/><circle cx="27" cy="39" r="2.4" fill="var(--ill-3)" ${L}/>`,
  ugn: `<rect x="10" y="22" width="44" height="22" rx="7" fill="var(--ill-1)" ${L}/><rect x="4" y="27" width="8" height="8" rx="3" fill="none" ${L}/><rect x="52" y="27" width="8" height="8" rx="3" fill="none" ${L}/><path d="M16 29c4-3 8 3 12 0s8 3 12 0 6 2 8 0" fill="none" ${L}/>`,
  frukost: `<path d="M8 30h48a24 22 0 0 1-48 0z" fill="var(--ill-2)" ${L}/><circle cx="24" cy="26" r="4" fill="var(--ill-1)" ${L}/><circle cx="34" cy="24" r="4" fill="var(--ill-1)" ${L}/><circle cx="43" cy="27" r="3.5" fill="var(--ill-3)" ${L}/>`,
  ovrigt: `<circle cx="32" cy="34" r="18" fill="var(--ill-2)" ${L}/><circle cx="32" cy="34" r="11" fill="none" ${L} stroke-dasharray="2 4"/><path d="M8 18v10a4 4 0 0 0 8 0V18M12 18v34M54 18c-5 3-6 9-6 15h6v19" fill="none" ${L}/>`,
}
export const KATEGORIER = ['gryta', 'gratang', 'ugn', 'pasta', 'tacos', 'pizza', 'soppa', 'sallad', 'frukost', 'ovrigt']
/** Samma namn som SYMBOLNAMN i src/recept/kategori.ts. */
export const KATNAMN = { tacos: 'Tacos och wraps', pizza: 'Pizza', pasta: 'Pasta', soppa: 'Soppa', sallad: 'Sallad', gryta: 'Gryta', gratang: 'Gratäng', ugn: 'Ugnsrätt', frukost: 'Frukost', ovrigt: 'Övrigt' }
/** Varje kategori har en av tre dämpade bakgrunder, som en bordsyta. */
export const KATBG = { gryta: 'aprikos', gratang: 'aprikos', ugn: 'sand', pasta: 'salvia', tacos: 'sand', pizza: 'aprikos', soppa: 'salvia', sallad: 'salvia', frukost: 'aprikos', ovrigt: 'sand' }

export const katIll = (kat, storlek = 40) => `<svg class="ill" width="${storlek}" height="${storlek}" viewBox="0 0 64 64" aria-hidden="true">${KAT[kat] ?? KAT.ovrigt}</svg>`

/**
 * Bild för ett recept i 4:3 (samma format överallt). Med foto: fotot (här en ritad platshållare).
 * Utan foto: kategorins illustration mitt på kategorins dämpade bakgrund.
 */
export function receptbild(r, { foto = true, bredd = 400 } = {}) {
  const h = Math.round((bredd * 3) / 4)
  if (foto && r.bild) return fotoRunda3(r.bild, { b: bredd, h, rekvisita: bredd > 300 })
  return `<div class="illbild" style="background:var(--ill-bg-${KATBG[r.kat] ?? 'sand'})">${katIll(r.kat, Math.round(h * 0.56))}</div>`
}
