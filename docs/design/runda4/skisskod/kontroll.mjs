// Kontroller av designrunda 4 del 1 i den riktiga appen, med uppenbart påhittad data.
// Starta först utvecklingsservern (npm run dev), kör sedan:
//   node docs/design/runda4/skisskod/kontroll.mjs [utmapp]
// Tangentbordet efterliknas genom att fönstret görs lägre medan ett fält har fokus, som när Chrome på Android
// krymper sidan med interactive-widget=resizes-content. Skriver ut OK eller FEL per kontroll och sparar bilder.
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { createRequire } from 'node:module'
import { fyll } from './fixtur.mjs'

const require = createRequire(import.meta.url)
const { chromium } = require('playwright')
const BAS = process.env.STADIG_ADRESS ?? 'http://localhost:5173/halsoapp/'
const UT = process.argv[2] ?? 'docs/design/runda4/byggt'
mkdirSync(UT, { recursive: true })

const BREDD = 412
const HOJD = 915
const MED_TANGENTBORD = 560 // ungefär så mycket som syns när tangentbordet är uppe

let fel = 0
function kontroll(namn, ok, detalj = '') {
  if (!ok) fel++
  console.log(`${ok ? 'OK ' : 'FEL'} ${namn}${detalj ? ` (${detalj})` : ''}`)
}

async function sida(browser, { scenario = 'vanlig', reducedMotion = 'no-preference' } = {}) {
  const ctx = await browser.newContext({
    viewport: { width: BREDD, height: HOJD }, colorScheme: 'light', timezoneId: 'Europe/Stockholm', locale: 'sv-SE', reducedMotion,
  })
  // Räkna vibrationerna i stället för att vibrera.
  await ctx.addInitScript(() => {
    window.__vibrationer = 0
    Object.defineProperty(navigator, 'vibrate', { configurable: true, value: () => { window.__vibrationer++; return true } })
  })
  const p = await ctx.newPage()
  await p.clock.setFixedTime(new Date('2026-12-09T08:12:00+01:00'))
  await p.goto(BAS)
  await p.waitForLoadState('networkidle')
  await p.evaluate(fyll, scenario)
  return { ctx, p }
}

async function ga(p, hash) {
  await p.goto(BAS + hash)
  await p.reload()
  await p.waitForLoadState('networkidle')
  await p.waitForTimeout(400)
}

const synlig = (p, sel) => p.evaluate((s) => {
  const e = document.querySelector(s)
  return !!e && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().height > 0
}, sel)

const browser = await chromium.launch()

// 1. Morgonregistreringen med tangentbordet uppe: Spara syns utan att rulla, menyn är dold.
{
  const { ctx, p } = await sida(browser, { scenario: 'fore' })
  await ga(p, '#/idag')
  await p.getByRole('button', { name: 'Registrera morgonen' }).first().click()
  await p.waitForTimeout(500)
  await p.locator('.blad input').first().focus()
  await p.setViewportSize({ width: BREDD, height: MED_TANGENTBORD })
  await p.waitForTimeout(500)
  const spara = await p.locator('.blad').getByRole('button', { name: /^Spara/ }).first().boundingBox()
  kontroll('Registreringen: Spara syns med tangentbordet uppe', !!spara && spara.y >= 0 && spara.y + spara.height <= MED_TANGENTBORD,
    spara ? `knappen ${Math.round(spara.y)}–${Math.round(spara.y + spara.height)} px, synligt 0–${MED_TANGENTBORD}` : 'hittade inte Spara')
  kontroll('Registreringen: menyn är dold med tangentbordet uppe', !(await synlig(p, '.bottenmeny')))
  await p.screenshot({ path: join(UT, 'kontroll-registrering-tangentbord.png') })
  await ctx.close()
}

// 2. Sökfältet i Recept: menyn göms bara medan tangentbordet är uppe.
{
  const { ctx, p } = await sida(browser)
  await ga(p, '#/recept')
  kontroll('Recept: menyn syns utan fokus', await synlig(p, '.bottenmeny'))
  await p.locator('input[type="search"]').first().focus()
  await p.waitForTimeout(400)
  kontroll('Recept: menyn syns med fokus men utan tangentbord', await synlig(p, '.bottenmeny'))
  await p.setViewportSize({ width: BREDD, height: MED_TANGENTBORD })
  await p.waitForTimeout(500)
  kontroll('Recept: menyn är dold med tangentbordet uppe', !(await synlig(p, '.bottenmeny')))
  await p.screenshot({ path: join(UT, 'kontroll-recept-tangentbord.png') })
  await p.evaluate(() => document.activeElement?.blur())
  await p.setViewportSize({ width: BREDD, height: HOJD })
  await p.waitForTimeout(500)
  kontroll('Recept: menyn kommer tillbaka när tangentbordet stängs', await synlig(p, '.bottenmeny'))
  await ctx.close()
}

// 3. Handla: Lägg till vara täcker aldrig sista raden, inte heller när Ångra-raden syns. Vibration vid avbockning.
async function sistaRadenFri(p) {
  await p.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
  await p.waitForTimeout(400)
  return p.evaluate(() => {
    const rader = [...document.querySelectorAll('.varurad, .handla-hopfalld')]
    const sista = rader.at(-1)?.getBoundingClientRect()
    const knapp = document.querySelector('.flytknapp')?.getBoundingClientRect()
    if (!sista || !knapp) return { ok: false, text: 'hittade inte raden eller knappen' }
    return { ok: sista.bottom <= knapp.top, text: `sista raden slutar ${Math.round(sista.bottom)} px, knappen börjar ${Math.round(knapp.top)} px` }
  })
}
{
  const { ctx, p } = await sida(browser)
  await ga(p, '#/handla')
  let r = await sistaRadenFri(p)
  kontroll('Handla: sista raden är fri från Lägg till vara', r.ok, r.text)
  await p.locator('.varurad:not(.avbockad)').first().click()
  await p.waitForTimeout(600)
  kontroll('Handla: avbockning vibrerar en gång', (await p.evaluate(() => window.__vibrationer)) === 1)
  r = await sistaRadenFri(p)
  kontroll('Handla: sista raden är fri även med Ångra-raden', r.ok, r.text)
  await p.screenshot({ path: join(UT, 'kontroll-handla-botten.png') })
  await ctx.close()
}

// 4. Ta bort animationer (prefers-reduced-motion): ingen vibration, inga glidande tal, inga övergångar.
{
  const { ctx, p } = await sida(browser, { reducedMotion: 'reduce' })
  await ga(p, '#/handla')
  await p.locator('.varurad:not(.avbockad)').first().click()
  await p.waitForTimeout(300)
  kontroll('Ta bort animationer: ingen vibration', (await p.evaluate(() => window.__vibrationer)) === 0)
  const rorelse = await p.evaluate(() => {
    const siffror = [...document.querySelectorAll('.glidtal-siffra')].map((e) => getComputedStyle(e).animationName)
    const tid = getComputedStyle(document.documentElement).getPropertyValue('--rorelse-tal').trim()
    return { siffror, tid }
  })
  kontroll('Ta bort animationer: talen glider inte', rorelse.siffror.every((n) => n === 'none'), `${rorelse.siffror.length} glidande siffror`)
  kontroll('Ta bort animationer: rörelsetiden är 0', /^0(ms|s)?$/.test(rorelse.tid), `--rorelse-tal: ${rorelse.tid}`)
  await ctx.close()
}

// 5. Målvikt-rutan i Vikt öppnar arket för program och målvikt, med och utan målvikt. Bakåt leder till Vikt.
for (const scenario of ['vanlig', 'tom']) {
  const { ctx, p } = await sida(browser, { scenario })
  await ga(p, '#/utveckling/vikt')
  const ruta = p.locator('section.dataruta', { has: p.locator('a.ruta-hel-lank') }).last()
  await ruta.evaluate((e) => e.scrollIntoView({ block: 'center' }))
  await p.waitForTimeout(300)
  const text = (await ruta.innerText()).replace(/\s+/g, ' ')
  const box = await ruta.boundingBox()
  // Mitt i rutan, inte på etiketten: hela rutan ska gå att trycka på.
  await p.mouse.click(box.x + box.width / 2, box.y + box.height * 0.7)
  await p.waitForTimeout(600)
  const hash = await p.evaluate(() => location.hash)
  const ark = await p.getByRole('dialog', { name: 'Program och målvikt' }).isVisible().catch(() => false)
  kontroll(`Vikt (${scenario}): Målvikt-rutan öppnar arket`, hash === '#/installningar/mal/malvikt' && ark, `rutan: ”${text}”, adress ${hash}`)
  if (scenario === 'tom') await p.screenshot({ path: join(UT, 'kontroll-malvikt-ark.png') })
  await p.getByRole('button', { name: 'Stäng' }).first().click()
  await p.waitForTimeout(500)
  kontroll(`Vikt (${scenario}): adressen blir Mål när arket stängs`, (await p.evaluate(() => location.hash)) === '#/installningar/mal')
  await p.goBack()
  await p.waitForTimeout(500)
  kontroll(`Vikt (${scenario}): bakåt leder till Vikt`, (await p.evaluate(() => location.hash)) === '#/utveckling/vikt')
  await ctx.close()
}

await browser.close()
console.log(fel === 0 ? 'Alla kontroller gick igenom.' : `${fel} kontroller gick inte igenom.`)
process.exit(fel === 0 ? 0 : 1)
