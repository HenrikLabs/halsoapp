// Påhittade recept för skärmdumparna av designrunda 4 del 2. Inget här är verklig data.
// ”Foton” är ritade platshållare som skapas i webbläsaren (canvas): en tallrik ovanifrån på en bordsyta.
// Inga bilder hämtas från nätet eller från receptsidor.

/**
 * Körs i webbläsaren efter fyll() i fixtur.mjs. Exempelrecepten blir vanliga recept (de används av planen
 * i Vecka), och fler påhittade recept läggs till så att det blir `antal` aktiva recept.
 * Med antal 0 tas alla recept bort. Med foton får ungefär två av tre recept en ritad bild.
 */
export async function fyllRecept({ antal, foton }) {
  const s = (p) => import(/* @vite-ignore */ `/halsoapp/src/${p}`)
  const { hamtaDatabas } = await s('db/databas.ts')
  const { sparaReceptbild } = await s('db/recept.ts')
  const { valideraRecept } = await s('recept/import.ts')
  const db = await hamtaDatabas()
  const NU = '2026-12-09T08:12:00+01:00'

  if (antal === 0) {
    await db.recept.clear()
    await db.receptbild.clear()
    await db.receptminiatyr.clear()
    return null
  }

  // Namn, kategori, kcal, protein, total tid (min), betyg, taggar. null = okänt.
  const BAS = [
    ['Krämig testgryta med ris', 'gryta', 590, 42, 35, 4, ['Vardag', 'Meal prep']],
    ['Fläskfilé med rotfrukter', null, 510, 38, 45, null, ['Helg']],
    ['Halloumisallad med bulgur', 'sallad', 540, 24, 25, null, ['Vardag']],
    ['Kebabgratäng', 'gratang', 650, 36, 45, 3, ['Helg', 'Frysvänligt']],
    ['Fisktacos med kål', 'tacos', 560, 34, 25, 4, ['Vardag']],
    ['Köttfärslasagne', 'pasta', 640, 40, 90, 5, ['Helg', 'Meal prep', 'Frysvänligt']],
    ['Linssoppa med tomat', 'soppa', 420, 22, 30, 4, ['Vardag', 'Meal prep', 'Frysvänligt']],
    ['Overnight oats med kvarg', 'frukost', 390, 28, 5, null, ['Vardag']],
    ['Pasta med kalkonfärssås', 'pasta', 560, 46, 30, null, ['Vardag', 'Meal prep']],
    ['Pizza med skinka och svamp', 'pizza', 680, 34, 40, null, ['Helg']],
    ['Ugnsomelett med spenat', 'ugnsratt', 360, 30, 30, null, ['Vardag', 'kyckling']],
    ['Testgryta utan näring', 'gryta', null, null, null, null, []],
  ]
  const FOTOFARG = [
    ['#8a3b2a', '#c96a3c', '#e9c46a'],
    ['#c7a26a', '#7a9c4b', '#e8dcc0'],
    ['#d9a441', '#6b8f3c', '#f0e2c0'],
    ['#a8452f', '#e0b050', '#5f7f3a'],
    ['#e3c58a', '#b5562f', '#7c9a4a'],
  ]

  // Exempelrecepten blir vanliga recept; gratängen och chilin blir favoriter.
  const befintliga = await db.recept.toArray()
  for (const r of befintliga) {
    const favorit = /gratäng|chili/i.test(r.namn)
    await db.recept.update(r.id, { arExempel: false, kalla: 'Påhittade köket', favorit, betyg: favorit ? 5 : r.betyg })
  }
  const nya = []
  let nr = 0
  while (befintliga.length + nya.length < antal) {
    const [namn, kategori, kcal, protein, tid, betyg, taggar] = BAS[nr % BAS.length]
    const varv = Math.floor(nr / BAS.length)
    nr++
    const radata = {
      namn: varv === 0 ? namn : `${namn} ${varv + 1}`,
      kategori,
      portioner: 4,
      totalTidMin: tid,
      aktivTidMin: tid === null ? null : Math.min(tid, 25),
      ingredienser: [{ namn: 'testingrediens', mangd: 400, enhet: 'g', kategori: 'Övrigt' }],
      instruktioner: ['Gör det första steget.', 'Gör det andra steget.', 'Servera.'],
      naringPerPortion: kcal === null ? null : { kcal, protein, kolhydrater: Math.round(kcal / 10), fett: Math.round(kcal / 40), fiber: 5 },
      taggar,
      kalla: 'Påhittade köket',
      betyg,
      favorit: nr === 6,
    }
    const v = valideraRecept(radata, nr, NU, () => `fiktivt-${nr}`)
    if (!v.recept) throw new Error(`Receptet ${radata.namn} gick inte att läsa: ${v.fel.join(' ')}`)
    nya.push(v.recept)
  }
  await db.recept.bulkPut(nya)

  if (foton) {
    const alla = await db.recept.toArray()
    alla.sort((a, b) => a.namn.localeCompare(b.namn, 'sv'))
    let i = 0
    for (const r of alla) {
      i++
      if (i % 3 === 0 && !/gratäng/i.test(r.namn)) continue
      const farg = FOTOFARG[i % FOTOFARG.length]
      const stor = ritaTallrik(720, 540, farg, i)
      const liten = ritaTallrik(176, 132, farg, i)
      await sparaReceptbild(db, r.id, { bild: stor, miniatyr: liten, bredd: 720, hojd: 540, bytes: stor.length, miniatyrBytes: liten.length, kallfil: null }, NU)
    }
  }
  // Funktionen ligger här inne, eftersom Playwright bara skickar själva fyllRecept till webbläsaren.
  /** En ritad ”bild” av en tallrik ovanifrån: bordsyta, tallrik, mat i klickar och en gaffel. */
  function ritaTallrik(b, h, [mat, sas, gront], fro) {
    const c = document.createElement('canvas')
    c.width = b
    c.height = h
    const g = c.getContext('2d')
    const slump = (() => {
      let x = fro * 9301 + 49297
      return () => ((x = (x * 9301 + 49297) % 233280) / 233280)
    })()
    g.fillStyle = ['#d9c7a8', '#c9b48f', '#b7c2c9', '#cdb79c'][fro % 4]
    g.fillRect(0, 0, b, h)
    for (let y = 0; y < h; y += h / 9) {
      g.fillStyle = 'rgb(0 0 0 / 0.04)'
      g.fillRect(0, y, b, 2)
    }
    const cx = b * 0.55
    const cy = h * 0.52
    const r = h * 0.4
    g.fillStyle = 'rgb(0 0 0 / 0.12)'
    g.beginPath()
    g.arc(cx + r * 0.05, cy + r * 0.07, r, 0, Math.PI * 2)
    g.fill()
    g.fillStyle = '#f6f3ee'
    g.beginPath()
    g.arc(cx, cy, r, 0, Math.PI * 2)
    g.fill()
    g.fillStyle = '#ece6dc'
    g.beginPath()
    g.arc(cx, cy, r * 0.78, 0, Math.PI * 2)
    g.fill()
    for (const [farg, antal, storlek] of [[sas, 1, 0.55], [mat, 9, 0.16], [gront, 7, 0.08]]) {
      g.fillStyle = farg
      for (let k = 0; k < antal; k++) {
        const vinkel = slump() * Math.PI * 2
        const avst = antal === 1 ? 0 : slump() * r * 0.45
        g.beginPath()
        g.ellipse(cx + Math.cos(vinkel) * avst, cy + Math.sin(vinkel) * avst, r * storlek * (0.7 + slump() * 0.5), r * storlek * (0.6 + slump() * 0.4), slump() * 3, 0, Math.PI * 2)
        g.fill()
      }
    }
    g.fillStyle = '#9a9a96'
    g.fillRect(b * 0.12, h * 0.15, b * 0.018, h * 0.7)
    return c.toDataURL('image/jpeg', 0.82)
  }

  const gratang = (await db.recept.toArray()).find((r) => r.namn.startsWith('Kycklinggratäng'))
  return gratang?.id ?? null
}
