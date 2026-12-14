// Påhittad data för skärmdumparna och kontrollerna av designrunda 4. Inget här är verklig data.

/** Körs i webbläsaren: fyller databasen med påhittad data via appens egna funktioner. */
export async function fyll(scenario) {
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
  if (scenario === 'tom') {
    // Första dagen: profil, mål och program finns, men inga loggar, ingen plan och inga pass.
    await db.program.put({
      ...spara, id: 'exempelprogram', sort: 'huvud', namn: 'Exempelprogram', beskrivning: null, startdatum: IDAG, slutdatum: null,
      mal: [
        { id: 'mal-steg', typ: 'steg', varde: 8000, min: null, max: null, fran: null, enhet: 'steg per dag', text: null },
        { id: 'mal-kcal', typ: 'kcal', varde: null, min: 1850, max: 2050, fran: null, enhet: 'kcal per dag', text: null },
        { id: 'mal-protein', typ: 'protein', varde: null, min: 140, max: 170, fran: null, enhet: 'g per dag', text: null },
      ], vanaId: null, arkiverad: false,
    })
    await laggTillExempelreceptOmTomt(db, NU)
    await sattMeta(db, META_ONBOARDING_KLAR, true)
    return (await db.recept.toArray())[0].id
  }
  await db.program.put({
    ...spara, id: 'exempelprogram', sort: 'huvud', namn: 'Exempelprogram', beskrivning: null, startdatum: '2026-11-02', slutdatum: null,
    mal: [
      { id: 'mal-vikt', typ: 'vikt', varde: 82, min: null, max: null, fran: null, enhet: 'kg', text: null },
      { id: 'mal-steg', typ: 'steg', varde: 8000, min: null, max: null, fran: null, enhet: 'steg per dag', text: null },
      { id: 'mal-kcal', typ: 'kcal', varde: null, min: 1850, max: 2050, fran: null, enhet: 'kcal per dag', text: null },
      { id: 'mal-protein', typ: 'protein', varde: null, min: 140, max: 170, fran: null, enhet: 'g per dag', text: null },
    ], vanaId: null, arkiverad: false,
  })
  // Påhittade vikter: en lugn nedåtgående trend med brus och några luckor.
  const loggar = []
  for (let i = 70; i >= 0; i--) {
    const datum = laggTillDagar(IDAG, -i)
    const lucka = [3, 9, 16, 17, 30, 44, 51].includes(i)
    const brus = Math.sin(i * 1.7) * 0.35 + Math.cos(i * 0.6) * 0.2
    const vikt = lucka ? null : Math.round((84.4 + i * 0.03 + brus) * 10) / 10
    const steg = i === 0 ? null : Math.round(6200 + Math.sin(i * 2.3) * 1800 + (i % 7 === 6 ? 2500 : 0))
    // fore: ingen vikt i dag och inga steg i går (God morgon). saknas: vikten finns, stegen i går saknas.
    const viktIdag = scenario === 'fore' ? null : 84.6
    const stegIgar = scenario === 'fore' || scenario === 'saknas' ? null : 7420
    loggar.push({
      ...spara, datum, vikt: i === 0 ? viktIdag : vikt, steg: i === 1 ? stegIgar : steg, stegStatus: 'uppmatt',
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
  if (scenario === 'saknas') {
    // En måltid med okänd näring i dag och okänt innehåll i morgon.
    await korPlanandring(db, NU, (k) => {
      sattInnehall(k, { datum: IDAG, typ: 'lunch' }, { sort: 'okant' }, id)
    })
  }
  // Pass: ett planerat i dag, ett genomfört i går och ett som inte blev av.
  const pass = (pid, datum, typ, namn, status, min, extra = {}) => ({
    ...spara, id: pid, datum, typ, namn, status, varaktighetMin: min, distansKm: null, anstrangning: null, ovningar: [], passmallId: null,
    anteckning: null, simning: null, kalla: 'eget', ...extra,
  })
  await db.pass.bulkPut([
    pass('pass-1', IDAG, 'kroppsvikt', 'Kroppsvikt A', 'planerad', 25, { ovningar: [{ namn: 'Knäböj', set: 3, reps: 12, sekunder: null, belastningKg: null }, { namn: 'Planka', set: 3, reps: null, sekunder: 30, belastningKg: null }] }),
    pass('pass-2', '2026-12-08', 'simning', 'Simning', 'genomford', 40, { distansKm: 1.3, simning: { langder: 52, bassangM: 25 }, anstrangning: 3 }),
    pass('pass-3', '2026-12-07', 'promenad', 'Promenad', 'genomford', 35, { distansKm: 3.1 }),
    pass('pass-4', '2026-12-05', 'promenad', 'Promenad', 'ej_genomford', 30),
    pass('pass-5', '2026-12-11', 'kroppsvikt', 'Kroppsvikt B', 'planerad', 25),
  ])
  // En vana med några veckors svar.
  await db.vana.put({ ...spara, id: 'vana-1', namn: 'Alkoholfri dag', fraga: 'Alkoholfri dag?', aktivFran: '2026-11-02', aktivTill: null, ordning: 0, arkiverad: false, koppling: null })
  const svar = []
  for (let i = 1; i <= 27; i++) if (i % 5 !== 0) svar.push({ ...spara, datum: laggTillDagar(IDAG, -i), vanaId: 'vana-1', uppfylld: i % 4 !== 0 })
  await db.vanregistrering.bulkPut(svar)
  await sattMeta(db, 'senasteSakerhetskopia', '2026-11-30T20:00:00+01:00')
  await sattMeta(db, META_ONBOARDING_KLAR, true)
  return gratang.id
}

export const PROGRAM = JSON.stringify({
  format: 'halsoapp', version: 1, typ: 'traningsprogram',
  data: [{ namn: 'Påhittat program', startdatum: '2026-12-14', slutdatum: null, pass: [
    { namn: 'Testpromenad', typ: 'promenad', veckodagar: [1, 3, 5], varaktighetMin: 30 },
    { namn: 'Testsim', typ: 'simning', veckodagar: [6], varaktighetMin: 40 },
    { namn: 'Testcirkel', typ: 'kroppsvikt', veckodagar: [2], varaktighetMin: 20, ovningar: [{ namn: 'Testknäböj', set: 2, reps: 10 }] },
  ] }],
})
