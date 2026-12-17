# CLAUDE.md

Personlig PWA för kost, matlagning, träning och hälsa. Appen heter **Stadig** (tekniskt namn i kod och filer: `halsoapp`).

- Vision och krav: `PRODUKTBRIEF.md`
- Byggordning: `FASER.md`
- Beslutslogg: `docs/BESLUT.md`
- Analys och avgränsning: `docs/ANALYS.md`, `docs/AVGRANSNING.md`
- Koncept (navigation, design, flöden): `docs/KONCEPT.md`
- Datamodell: `docs/DATAMODELL.md`
- Importformat och AI-instruktion: `docs/IMPORTFORMAT.md`, `docs/import-schema.json`, `docs/AI-INSTRUKTION.md`
- Receptbilder (filnamn, matchning, komprimering): `docs/BILDER.md`
- Utvecklingsuppdrag (krav E1–E11 med krav-ID): `docs/UTVECKLINGSUPPDRAG.md`

## Om användaren

- Är inte utvecklare. Skriv sammanfattningar och instruktioner på enkel svenska.
- Startar sessioner från Claude-appen på Android eller från claude.ai/code. Håll svaren lätta att läsa på en mobilskärm.
- Det som kräver användarens hand (inställningar på GitHub, installation på telefonen) beskrivs klick för klick.

## Teknik

Utgångsläge. Avvik bara med motivering i fas 1, och logga beslutet.

- Vite + React + TypeScript (strict)
- IndexedDB via Dexie, med versionerat schema och migreringar
- vite-plugin-pwa för manifest och service worker – helt offline efter första laddningen
- Vitest för tester
- Egna SVG-diagram hellre än tunga diagrambibliotek
- Publiceras på GitHub Pages via GitHub Actions vid push till `main`. Appen ligger under en undersökväg (`/<repo-namn>/`), så `base`, manifestets `scope` och `start_url` måste stämma.

## Kommandon

Kräver Node 22.

- `npm ci` – installera beroenden (exakt enligt `package-lock.json`)
- `npm run dev` – utvecklingsserver på http://localhost:5173/halsoapp/
- `npm test` – alla tester (Vitest, IndexedDB via fake-indexeddb)
- `npm run lint` – ESLint (förbjuder bland annat `toISOString()`)
- `npm run build` – typkontroll och bygge till `dist/`
- `npm run preview` – kör det byggda resultatet (med service worker) på http://localhost:4173/halsoapp/
- `npm run ikoner` – skapar om appikonerna från `public/ikon.svg`

## Kodstruktur

- `src/lib` – rena hjälpfunktioner: datum (lokal tid, ISO-veckor), tal (decimalkomma), text
- `src/db` – Dexie-databas, schema, migreringar, ögonblicksbilder, typer. `intag.ts` har inställningar och databasdelen för fas 7b (portionsminne, extravärden, markerade dagar, betyg, midja)
- `src/sakerhetskopia` – export, kontroll och återställning
- `src/app` – skal, navigering (`#/idag`), uppdatering av appen (`uppdatering.ts`, `uppdateringslogik.ts`), Vad är nytt (`nyheter.ts`)
- `src/plan` – rena funktioner för veckoplanen: ångra (`andringar.ts`), tillagningar, portioner, måltider, näring, påminnelser, inköpslista, veckomeny, extra och alkohol (`extra.ts`), markerade dagar (`taggar.ts`), datakvalitet per dag (`datakvalitet.ts`)
- `src/recept` – rena funktioner för recept: import och Ersätt (`import.ts`), källa och näringskälla (`kalla.ts`), kategori (`kategori.ts`), bildfil (`bildfil.ts`), bildmatchning, näringsstatus och provlagat (`status.ts`), lista och filter. Databasdelen ligger i `src/db/recept.ts`
- `src/rapport` – rena funktioner för veckorapporten (`veckodata.ts`, `markdown.ts`) och CSV-exporten (`csv.ts`)
- `src/sondag` – söndagsgenomgångens läge och regler (`flode.ts`), påminnelse om säkerhetskopia
- `src/traning` – rena funktioner för träning och vanor: pass och simdistans (`pass.ts`), stegförslag (`stegmal.ts`), progression, ordningen för förslagen i Aktivitet (`forslag.ts`), statistik per vecka, vanor, import av träningsprogram. Databasdelen ligger i `src/db/traning.ts`
- `src/insikter` – rena funktioner för insikterna (fas 7c): takt, förbränning, band, platå, prognos, observationer, stabilisering, milstolpar, insamling, förslag. Formler i `docs/INSIKTER-ALGORITMER.md`. Databasdelen för förslag ligger i `src/db/forslag.ts`
- `src/vyer` – en fil per vy; `src/vyer/vecka`, `src/vyer/recept`, `src/vyer/rapport`, `src/vyer/sondag`, `src/vyer/traning` och `src/vyer/insikter` har egna mappar, `src/vyer/installningar` undersidorna Mål, Mat och Inköp
- `src/komponenter` – återanvändbara komponenter
- `src/test` – uppenbart påhittad testdata

**Ny schemaversion:** lägg till en post i `src/db/schema.ts`, en migrering i `src/db/migreringar.ts` och ett test som migrerar data från föregående version (se `src/db/databas.test.ts`). En ny tabell får påhittade poster i `src/test/fiktivaTabeller.ts`; då testar `src/db/uppgradering.test.ts` automatiskt att varje äldre version öppnas direkt med det nya schemat. En migrering läser och skriver bara tabellerna i sin egen versions schema.

## Regler som inte får brytas

- **Ingen persondata i repot – repot är publikt.** Aldrig verkliga vikter, mått, loggar, mål eller säkerhetskopior i kod, tester, exempeldata eller dokumentation. Testdata ska vara uppenbart fiktiv. Lägg exportfiler (t.ex. `*.backup.json`) i `.gitignore`.
- **Saknat värde är okänt** (`null`), aldrig `0` och aldrig ”inte genomfört”.
- **Datum** sparas som `YYYY-MM-DD` i enhetens lokala tid. Använd aldrig `toISOString()` för att få fram en kalenderdag – det ger UTC-datum. Veckor enligt ISO 8601, måndag först.
- **Värdestatus** (uppmätt / uppskattat / planerat / prognos) ska följa med datan och synas i gränssnittet.
- **Schemaändringar** kräver ny databasversion, migrering och ett test som migrerar data från föregående version. Ta en lokal ögonblicksbild före migrering.
- **Inget skrivs över** vid import eller återställning utan förhandsgranskning och bekräftelse.
- **Inkompatibla enheter** slås aldrig ihop tyst.
- **Ingredienser** räknas per tillagning, **näring** per uppäten portion (se kärnkoncepten i briefen).
- Appen ger inga medicinska råd och ändrar aldrig kalorimål eller träningsbelastning automatiskt.
- Inga externa nätverksanrop under körning: inga CDN:er, inga externa typsnitt, ingen spårning.

## Språk och format i gränssnittet

- Svenska. Decimalkomma vid visning. Inmatning accepterar både komma och punkt (`inputmode="decimal"`).
- Vikt med en decimal, kcal avrundat till tiotal, protein i hela gram.
- Enheter: g, kg, ml, dl, l, msk, tsk, krm, st.

## Arbetssätt

- En fas per session enligt `FASER.md`. Börja med en plan och ändra inga filer förrän användaren har godkänt den.
- All beräkningslogik (portioner, inköpslista, enheter, trend, veckor, näringssummor, importvalidering) skrivs som rena funktioner med tester.
- Kör tester och bygg innan du säger att något är klart.
- Små, sammanhållna commits med beskrivande meddelanden på svenska.
- Logga viktiga beslut i `docs/BESLUT.md`: datum, beslut, varför.
- Vid varje fas eller justering: höj versionen i `package.json` och skriv en post överst i `src/app/nyheter.ts` (visas under *Vad är nytt*).
- Avsluta varje session med en kort sammanfattning på svenska:
  1. vad som är gjort
  2. vad användaren ska testa på telefonen (punktlista)
  3. eventuella manuella steg
  4. öppna frågor
