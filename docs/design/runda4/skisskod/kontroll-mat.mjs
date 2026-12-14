// Kontroller av designrunda 4 del 2 (matvyerna) i den riktiga appen, med uppenbart påhittad data.
// Starta först utvecklingsservern (npm run dev), kör sedan:
//   node docs/design/runda4/skisskod/kontroll-mat.mjs
// Skriver ut OK eller FEL per kontroll.
import { createRequire } from 'node:module'
import { fyll } from './fixtur.mjs'
import { fyllRecept } from './fixtur-mat.mjs'

const require = createRequire(import.meta.url)
const { chromium } = require('playwright')
const BAS = process.env.STADIG_ADRESS ?? 'http://localhost:5173/halsoapp/'
const BREDD = 412
const HOJD = 915

let fel = 0
function kontroll(namn, ok, detalj = '') {
  if (!ok) fel++
  console.log(`${ok ? 'OK ' : 'FEL'} ${namn}${detalj ? ` (${detalj})` : ''}`)
}

async function sida(browser, { antal = 60, foton = false, stor = false, schema = 'light', reducedMotion = 'no-preference' } = {}) {
  const ctx = await browser.newContext({
    viewport: { width: BREDD, height: HOJD }, colorScheme: schema, timezoneId: 'Europe/Stockholm', locale: 'sv-SE', reducedMotion,
  })
  const p = await ctx.newPage()
  await p.clock.setFixedTime(new Date('2026-12-09T08:12:00+01:00'))
  await p.goto(BAS)
  await p.waitForLoadState('networkidle')
  await p.evaluate(fyll, 'vanlig')
  const receptId = await p.evaluate(fyllRecept, { antal, foton })
  const ga = async (hash) => {
    await p.goto(BAS + hash)
    await p.reload()
    await p.waitForLoadState('networkidle')
    if (stor) await p.addStyleTag({ content: 'html { font-size: 130% }' })
    await p.waitForTimeout(400)
  }
  return { ctx, p, receptId, ga }
}

const klicka = (p, namn) => p.getByRole('button', { name: namn }).first().click()

/** Sidan och arket går inte att svepa i sidled. */
const inget_svep = (p) => p.evaluate(() => {
  const delar = [document.documentElement, ...document.querySelectorAll('.blad, .blad-innehall')]
  const breda = delar.filter((e) => e.scrollWidth > e.clientWidth + 1)
  return { ok: breda.length === 0, text: breda.map((e) => `${e.className || e.tagName}: ${e.scrollWidth} > ${e.clientWidth}`).join(', ') }
})

/** Synliga knappar och länkar har minst 48 × 48 px träffyta (en osynlig ::after räknas). Länkar mitt i en text undantas. */
const traffytor = (p, omrade) => p.evaluate((omrade) => {
  const rot = document.querySelector(omrade) ?? document.body
  const sma = []
  for (const e of rot.querySelectorAll('button, a[href], summary, input:not([type="hidden"]), select')) {
    const r = e.getBoundingClientRect()
    // Visuellt dolda fält (1 × 1 px, till exempel filväljaren) räknas inte.
    if (r.width <= 2 || r.height <= 2 || getComputedStyle(e).visibility === 'hidden') continue
    if (e.matches('p a, .receptkalla a, .hjalptext a')) continue
    const efter = getComputedStyle(e, '::after')
    const hojd = Math.max(r.height, efter.position === 'absolute' ? parseFloat(efter.height) || 0 : 0)
    if (r.width < 47.5 || hojd < 47.5) sma.push(`${(e.getAttribute('aria-label') ?? e.textContent ?? '').trim().slice(0, 24) || e.className} ${Math.round(r.width)}×${Math.round(hojd)}`)
  }
  return { ok: sma.length === 0, text: sma.slice(0, 6).join('; ') }
}, omrade)

/** Högst en fylld knapp syns i vyn (eller i det öppna arket). */
const fyllda = (p, omrade) => p.evaluate((omrade) => {
  const rot = document.querySelector(omrade) ?? document.body
  const knappar = [...rot.querySelectorAll('.knapp-primar')].filter((e) => e.getBoundingClientRect().height > 0)
  return { ok: knappar.length <= 1, text: `${knappar.length}: ${knappar.map((k) => k.textContent.trim()).join(', ')}` }
}, omrade)

const browser = await chromium.launch()

for (const stor of [false, true]) {
  const text = stor ? ' (130 % text)' : ''

  // 1. Receptlistan med 60 recept
  {
    const { ctx, p, ga } = await sida(browser, { antal: 60, stor })
    await ga('#/recept')
    let r = await inget_svep(p)
    kontroll(`Receptlistan: inget svep i sidled${text}`, r.ok, r.text)
    r = await traffytor(p, 'main')
    kontroll(`Receptlistan: träffytor minst 48 px${text}`, r.ok, r.text)
    r = await fyllda(p, 'main')
    kontroll(`Receptlistan: högst en fylld knapp${text}`, r.ok, r.text)
    const kategorier = await p.locator('.kategorirutnat > li').count()
    const kolumner = await p.evaluate(() => getComputedStyle(document.querySelector('.kategorirutnat')).gridTemplateColumns.split(' ').length)
    kontroll(`Receptlistan: kategorierna i fyra kolumner${text}`, kolumner === 4, `${kategorier} kategorier, ${kolumner} kolumner`)

    // Filterarket, även med Mer utfällt
    await klicka(p, /^Filter/)
    await p.waitForTimeout(500)
    await p.locator('.filtermer summary').click()
    await p.waitForTimeout(300)
    r = await inget_svep(p)
    kontroll(`Filterarket: inget svep i sidled${text}`, r.ok, r.text)
    r = await traffytor(p, '.blad')
    kontroll(`Filterarket: träffytor minst 48 px${text}`, r.ok, r.text)
    r = await fyllda(p, '.blad')
    kontroll(`Filterarket: högst en fylld knapp${text}`, r.ok, r.text)
    await ctx.close()
  }

  // 2. Receptet: knappraden täcker aldrig sista innehållet
  for (const foton of [true, false]) {
    const { ctx, p, receptId, ga } = await sida(browser, { antal: 14, foton, stor })
    await ga(`#/recept/${receptId}`)
    let r = await inget_svep(p)
    kontroll(`Receptet ${foton ? 'med' : 'utan'} foto: inget svep i sidled${text}`, r.ok, r.text)
    r = await traffytor(p, 'main')
    kontroll(`Receptet ${foton ? 'med' : 'utan'} foto: träffytor minst 48 px${text}`, r.ok, r.text)
    r = await fyllda(p, 'main')
    kontroll(`Receptet ${foton ? 'med' : 'utan'} foto: högst en fylld knapp${text}`, r.ok, r.text)
    await p.locator('.bra-att-veta summary').click()
    await p.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
    await p.waitForTimeout(400)
    r = await p.evaluate(() => {
      const innehall = [...document.querySelectorAll('.receptinnehall > *')].filter((e) => e.getBoundingClientRect().height > 0)
      const sista = innehall.at(-1)?.getBoundingClientRect()
      const knappar = document.querySelector('.receptknappar')?.getBoundingClientRect()
      if (!sista || !knappar) return { ok: false, text: 'hittade inte innehållet eller knappraden' }
      return { ok: sista.bottom <= knappar.top + 0.5, text: `innehållet slutar ${Math.round(sista.bottom)} px, knappraden börjar ${Math.round(knappar.top)} px` }
    })
    kontroll(`Receptet ${foton ? 'med' : 'utan'} foto: knappraden täcker inte sista raden${text}`, r.ok, r.text)
    await ctx.close()
  }

  // 3. Kokläget
  {
    const { ctx, p, receptId, ga } = await sida(browser, { antal: 14, foton: true, stor })
    await ga(`#/recept/${receptId}/laga/4`)
    await klicka(p, 'Börja')
    await p.waitForTimeout(400)
    let r = await inget_svep(p)
    kontroll(`Kokläget: inget svep i sidled${text}`, r.ok, r.text)
    r = await traffytor(p, '.koklage')
    kontroll(`Kokläget: träffytor minst 48 px${text}`, r.ok, r.text)
    r = await fyllda(p, '.koklage')
    kontroll(`Kokläget: högst en fylld knapp${text}`, r.ok, r.text)
    await ctx.close()
  }
}

// 4. Saknade värden visas som –, aldrig 0
{
  const { ctx, p, ga } = await sida(browser, { antal: 60 })
  await ga('#/recept')
  const rad = await p.locator('.receptrad', { hasText: 'Testgryta utan näring' }).first().textContent()
  kontroll('Listan: saknad näring och tid visas som –', /– kcal/.test(rad) && /– protein/.test(rad) && /– tid/.test(rad) && !/\b0 kcal/.test(rad), rad.replace(/\s+/g, ' ').trim())
  await p.locator('.receptrad', { hasText: 'Testgryta utan näring' }).first().click()
  await p.waitForTimeout(500)
  const tal = await p.locator('.nyckeltal').first().textContent()
  kontroll('Receptet: saknade nyckeltal visas som –', tal.includes('–') && !/(^|\D)0\s*(kcal|g)/.test(tal), tal.replace(/\s+/g, ' ').trim())
  await ctx.close()
}

// 5. Ta bort animationer
{
  const { ctx, p, ga } = await sida(browser, { antal: 14, reducedMotion: 'reduce' })
  await ga('#/recept')
  const r = await p.evaluate(() => {
    const tid = getComputedStyle(document.documentElement).getPropertyValue('--rorelse-kort').trim()
    const chip = document.querySelector('.genvag')
    return { tid, overgang: chip ? getComputedStyle(chip).transitionDuration : 'saknas' }
  })
  kontroll('Ta bort animationer: rörelsetiden är 0', /^0(ms|s)?$/.test(r.tid), `--rorelse-kort: ${r.tid}`)
  kontroll('Ta bort animationer: genvägarna har ingen övergång', r.overgang.split(',').every((t) => parseFloat(t) === 0), r.overgang)
  await ctx.close()
}

await browser.close()
console.log(fel === 0 ? 'Alla kontroller gick igenom.' : `${fel} kontroller gick inte igenom.`)
process.exit(fel === 0 ? 0 : 1)
