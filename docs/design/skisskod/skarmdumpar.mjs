// Skärmdumpar av den riktiga appen med uppenbart påhittad data.
// Starta först utvecklingsservern (npm run dev), kör sedan: node docs/design/skisskod/skarmdumpar.mjs <utmapp> [skala]
// Datumet låses till onsdag 9 december 2026 kl. 08.12 så att bilderna blir likadana varje gång.
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const { chromium } = require('playwright')
const BAS = process.env.STADIG_ADRESS ?? 'http://localhost:5173/halsoapp/'
const UT = process.argv[2] ?? 'skarmdumpar'
const SKALA = Number(process.argv[3] ?? 2)
const BARA = process.argv[4] ? process.argv[4].split(',') : null
/** Textstorlek, t.ex. STADIG_TEXT=1.3 för förstorad text. */
const TEXT = Number(process.env.STADIG_TEXT ?? 1)
mkdirSync(UT, { recursive: true })

/** Körs i webbläsaren: fyller databasen med påhittad data via appens egna funktioner. */
async function fyll() {
  const s = (p) => import(/* @vite-ignore */ `/halsoapp/src/${p}`)
  const { hamtaDatabas, sattMeta } = await s('db/databas.ts')
  const { META_ONBOARDING_KLAR } = await s('db/standard.ts')
  const { laggTillExempelreceptOmTomt } = await s('db/recept.ts')
  const { korPlanandring } = await s('plan/andringar.ts')
  const { planeraTillagning, markeraLagad } = await s('plan/tillagning.ts')
  const { sattInnehall, matsalsinnehall, bekraftaDag } = await s('plan/maltider.ts')
  const { laggTillDagar } = await s('lib/datum.ts')
  const db = await hamtaDatabas()
  const NU = '2026-12-09T08:12:00+01:00'
  const spara = { skapad: NU, andrad: NU }
  const IDAG = '2026-12-09'

  const profil = {
    ...spara, id: 'profil', langdCm: null, fodelsear: null, sondagsdag: 7, kylHallbarhetDagar: 3,
    matsal: { latt: { kcal: 500, protein: 30 }, normal: { kcal: 700, protein: 40 }, stor: { kcal: 900, protein: 50 } },
  }
  await db.profil.put(profil)
  await db.program.put({
    ...spara, id: 'exempelprogram', sort: 'huvud', namn: 'Exempelprogram', beskrivning: null, startdatum: '2026-11-02', slutdatum: null,
    mal: [{ id: 'mal-steg', typ: 'steg', varde: 8000, min: null, max: null, fran: null, enhet: 'steg per dag', text: null }], vanaId: null, arkiverad: false,
  })
  // Påhittade vikter: en lugn nedåtgående trend med brus och några luckor.
  const loggar = []
  for (let i = 70; i >= 0; i--) {
    const datum = laggTillDagar(IDAG, -i)
    const lucka = [3, 9, 16, 17, 30, 44, 51].includes(i)
    const brus = Math.sin(i * 1.7) * 0.35 + Math.cos(i * 0.6) * 0.2
    const vikt = lucka ? null : Math.round((84.4 + i * 0.03 + brus) * 10) / 10
    const steg = i === 0 ? null : Math.round(6200 + Math.sin(i * 2.3) * 1800 + (i % 7 === 6 ? 2500 : 0))
    loggar.push({
      ...spara, datum, vikt: i === 0 ? 84.6 : vikt, steg: i === 1 ? 7420 : steg, stegStatus: 'uppmatt',
      sovnTimmar: null, sovnKvalitet: null, energi: i < 20 ? 3 + (i % 2) : null, hunger: null, mattnad: null, foljsamhet: null, kommentar: null,
    })
  }
  await db.dagslogg.bulkPut(loggar)
  await db.kroppsmatt.bulkPut([
    { ...spara, id: 'matt-1', datum: '2026-11-02', typ: 'midja', namn: null, cm: 98 },
    { ...spara, id: 'matt-2', datum: '2026-11-16', typ: 'midja', namn: null, cm: 97 },
    { ...spara, id: 'matt-3', datum: '2026-12-07', typ: 'midja', namn: null, cm: 95.5 },
  ])
  await db.standardmaltid.put({
    ...spara, id: 'std-frukost', namn: 'Standardfrukost', typ: 'frukost', beskrivning: 'Havregrynsgröt med bär',
    naring: { kcal: 410, protein: 24, kolhydrater: 55, fett: 10, fiber: 8 }, arkiverad: false,
  })
  await laggTillExempelreceptOmTomt(db, NU)
  const recept = await db.recept.toArray()
  const gratang = recept.find((r) => r.namn.startsWith('Kycklinggratäng'))
  const chili = recept.find((r) => r.namn.startsWith('Chili'))
  let n = 0
  const id = () => `exempel-${++n}`
  await korPlanandring(db, NU, (k) => {
    const frukost = { sort: 'standard', standardmaltidId: 'std-frukost' }
    // Chili lagad söndag: söndag och måndag, två i frysen, en av dem till torsdag lunch
    const c = planeraTillagning(k, chili, '2026-12-06', 4, { maltider: [{ datum: '2026-12-06', typ: 'middag' }, { datum: '2026-12-07', typ: 'middag' }], frys: 2 }, id)
    markeraLagad(k, c.id, '2026-12-06', chili)
    for (const d of ['2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11']) {
      sattInnehall(k, { datum: d, typ: 'frukost' }, frukost, id)
      sattInnehall(k, { datum: d, typ: 'lunch' }, matsalsinnehall(profil, d === '2026-12-08' ? 'latt' : 'normal', d === '2026-12-08' ? 'kycklinggryta' : null), id)
    }
    sattInnehall(k, { datum: '2026-12-08', typ: 'middag' }, { sort: 'okant' }, id)
    const frys = k.lage().portioner.find((p) => p.tillagningId === c.id && p.plats === 'frys')
    sattInnehall(k, { datum: '2026-12-10', typ: 'lunch' }, { sort: 'portion', portionId: frys.id }, id)
    planeraTillagning(k, gratang, IDAG, 4, { maltider: [{ datum: IDAG, typ: 'middag' }, { datum: '2026-12-10', typ: 'middag' }, { datum: '2026-12-12', typ: 'middag' }], frys: 1 }, id)
    bekraftaDag(k, '2026-12-06')
    bekraftaDag(k, '2026-12-07')
    bekraftaDag(k, '2026-12-08')
  })
  const frukostIdag = (await db.maltid.toArray()).find((m) => m.datum === IDAG && m.typ === 'frukost')
  await korPlanandring(db, NU, (k) => k.andra('maltid', frukostIdag.id, { status: 'genomford' }))
  await sattMeta(db, 'senasteSakerhetskopia', '2026-11-30T20:00:00+01:00')
  await sattMeta(db, META_ONBOARDING_KLAR, true)
  return gratang.id
}

const BILDER = [
  ['idag', '#/idag'],
  ['registrering', '#/idag', async (p) => p.getByRole('button', { name: 'Ändra morgonens registrering' }).click()],
  ['vecka', '#/vecka'],
  ['vecka-idag', '#/vecka', async (p) => p.evaluate(() => document.querySelector('.dag-idag')?.scrollIntoView({ block: 'start' }))],
  ['handla', '#/handla'],
  ['recept', (id) => `#/recept/${id}`],
  ['koklage', (id) => `#/recept/${id}/laga/4`],
  ['utveckling', '#/utveckling'],
]

/** Fler vyer för kontroll. Tas bara när de nämns i listan över namn. */
const KLICKA = (namn) => async (p) => p.getByRole('button', { name: namn }).first().click()
const EXTRA = [
  ['receptlista', '#/recept'],
  ['receptredigering', (id) => `#/recept/${id}/redigera`],
  ['receptbilder', '#/recept/bilder'],
  ['kyl', '#/vecka/kyl'],
  ['tillagning', '#/vecka', async (p) => p.locator('.planrad-laga').first().click()],
  ['planera', '#/vecka', KLICKA('Planera')],
  ['maltidsblad', '#/idag', async (p) => p.locator('.planrad').nth(1).click()],
  ['handla-meny', '#/handla', KLICKA('Meny')],
  ['installningar', '#/installningar'],
  ['installningar-mal', '#/installningar/mal'],
  ['installningar-mat', '#/installningar/mat'],
  ['installningar-inkop', '#/installningar/inkop'],
  ['importera', '#/importera'],
  ['importera-granska', '#/importera', async (p) => {
    await p.locator('textarea').fill('2027-01-05;80,4;6500\n2027-01-06;80,2;7100\n2027-01-07;;5400')
    await p.getByRole('button', { name: 'Granska', exact: true }).click()
  }],
  ['planera-laga', '#/vecka', async (p) => {
    await KLICKA('Planera')(p)
    await p.waitForTimeout(400)
    await p.getByRole('button', { name: /Laga ett recept/ }).first().click()
  }],
  ['rapport', '#/rapport/2026-11-30'],
  ['sondag', '#/sondag'],
  ...[2, 3, 4, 5].map((n) => [`sondag-${n}`, '#/sondag', async (p) => {
    for (let i = 1; i < n; i++) {
      await p.getByRole('button', { name: 'Nästa', exact: true }).last().click()
      await p.waitForTimeout(300)
    }
  }]),
  // Tömmer planen och recepten – ta dessa sist.
  ...['handla', 'recept', 'vecka', 'utveckling'].map((vy) => [`tom-${vy}`, `#/${vy}`, async (p) => {
    await p.evaluate(async () => {
      const { hamtaDatabas } = await import(/* @vite-ignore */ '/halsoapp/src/db/databas.ts')
      const db = await hamtaDatabas()
      for (const t of ['maltid', 'portion', 'tillagning', 'recept', 'dagslogg', 'kroppsmatt']) await db.table(t).clear()
    })
    await p.reload()
    await p.waitForLoadState('networkidle')
  }]),
  ['onboarding', '#/idag', async (p) => {
    await p.evaluate(async () => {
      const s = (f) => import(/* @vite-ignore */ `/halsoapp/src/${f}`)
      const { hamtaDatabas, sattMeta } = await s('db/databas.ts')
      const { META_ONBOARDING_KLAR } = await s('db/standard.ts')
      await sattMeta(await hamtaDatabas(), META_ONBOARDING_KLAR, false)
    })
    await p.reload()
    await p.waitForLoadState('networkidle')
  }],
]

const browser = await chromium.launch()
for (const [lage, schema] of [['ljust', 'light'], ['morkt', 'dark']]) {
  const ctx = await browser.newContext({
    viewport: { width: 412, height: 915 }, deviceScaleFactor: SKALA, colorScheme: schema, timezoneId: 'Europe/Stockholm', locale: 'sv-SE',
  })
  const p = await ctx.newPage()
  await p.clock.setFixedTime(new Date('2026-12-09T08:12:00+01:00'))
  await p.goto(BAS)
  await p.waitForLoadState('networkidle')
  const receptId = await p.evaluate(fyll)
  for (const [namn, hash, fore] of [...BILDER, ...EXTRA]) {
    if (BARA ? !BARA.includes(namn) : EXTRA.some(([e]) => e === namn)) continue
    await p.goto(BAS + (typeof hash === 'function' ? hash(receptId) : hash))
    await p.reload()
    await p.waitForLoadState('networkidle')
    await p.waitForTimeout(400)
    if (fore) {
      await fore(p)
      await p.waitForTimeout(500)
    }
    if (TEXT !== 1) await p.addStyleTag({ content: `html { font-size: ${TEXT * 100}% }` })
    await p.evaluate(() => document.fonts.ready)
    await p.screenshot({ path: join(UT, `${namn}-${lage}.png`) })
  }
  await ctx.close()
}
await browser.close()
console.log('klart')
