# Byggplan i faser

Appen byggs en fas i taget. Varje fas ger något som går att testa på telefonen innan nästa påbörjas.

## Så startar du en fas

1. Öppna Code i Claude-appen (eller claude.ai/code) och välj det här repot.
2. Välj läget **Plan** om det finns, så att Claude visar en plan innan något ändras.
3. Skriv:

   > Läs CLAUDE.md, PRODUKTBRIEF.md och FASER.md. Vi gör fas 1. Börja med en plan och vänta på mitt godkännande.

   Byt siffran för varje ny fas.
4. Läs planen, ställ frågor eller säg ”kör”.
5. När Claude är klar: tryck **Create PR** och sedan **Merge** på GitHub. Från och med fas 2 uppdateras appen på telefonen automatiskt efter någon minut.

**Ändringar och buggar:** starta en ny session och beskriv vad som är fel eller ska ändras, till exempel: ”Läs CLAUDE.md. Justering: viktgrafen visar fel vecka när …”.

**En ny session per fas.** Då börjar Claude utan gammalt bagage. Allt Claude behöver veta finns i filerna.

---

## Fas 1 – Analys och koncept (ingen appkod)

Resonemangsnivå: hög.

**Leverans:**

- `docs/ANALYS.md` – kritisk produktanalys: viktigaste behov, vad som skapar mest värde, motstridiga krav, saknad funktionalitet, tekniska och praktiska risker. Kortfattat.
- `docs/KONCEPT.md` – navigationsstruktur, designriktning, namnförslag och de fyra huvudflödena (morgon, söndag, butik, kök) beskrivna steg för steg med antal tryck.
- `docs/DATAMODELL.md` – entiteter, fält, relationer, värdestatus, hantering av saknade data och historik, versionsstrategi.
- `docs/IMPORTFORMAT.md` – version 1 av importformatet, med exempel.
- `docs/AI-INSTRUKTION.md` – första utkast till texten som användaren klistrar in hos sin AI-coach.
- `docs/BESLUT.md` – påbörjad beslutslogg.
- Avgränsning: vad som ingår i version 1 och vad som väntar.

**Klart när:** användaren har fått en sammanfattning på svenska med högst fem frågor eller beslut att ta, och har godkänt konceptet.

---

## Fas 2 – Grund, lagring och publicering

Resonemangsnivå: hög.

**Leverans:**

- Projektuppsättning enligt `CLAUDE.md`, mappstruktur, tester och lint. Fyll i sektionen Kommandon i `CLAUDE.md`.
- Databas med schemaversion, migreringsstöd och begäran om beständig lagring.
- Fullständig säkerhetskopia: export (delningsmeny och nedladdning) och återställning med förhandsgranskning. Test: export → tom databas → återställning ger identisk data.
- PWA: manifest, ikoner, offlinestöd och banner för ny version.
- GitHub Actions-workflow som publicerar till GitHub Pages.
- Appskal: navigation, tomma vyer, onboarding (profil och första program), inställningar (säkerhetskopia, lagringsstatus, version).
- `README.md` på enkel svenska: installera på telefonen, uppdatera, säkerhetskopiera.

**Manuella steg för användaren** (beskriv dem klick för klick):

- Repot på GitHub: Settings → Pages → Source: **GitHub Actions**.
- Öppna appens adress i Chrome på telefonen → meny → **Installera app** / **Lägg till på startskärmen**.

**Klart när:** appen är installerad på telefonen, startar i flygplansläge och en säkerhetskopia kan exporteras och återställas.

---

## Fas 3 – Idag och daglig registrering

Resonemangsnivå: medium.

**Leverans:**

- Idag-vyn enligt konceptet.
- Morgonregistrering: vikt och gårdagens steg. Frivilliga fält ett tryck bort.
- Trendvikt, 7-dagarsmedel, veckomedel och viktgraf som hanterar luckor korrekt.
- Kroppsmått (frivilligt).
- Import av dagslogg i radformat (`2026-01-05;82,4;6500`) så att det användaren har loggat innan appen fanns kommer in.

**Klart när:** en vanlig morgonregistrering tar under 20 sekunder och trendberäkningen är testad med luckor i datan.

---

## Fas 4 – Receptbibliotek och import

Resonemangsnivå: hög för importen, annars medium.

**Leverans:**

- Receptbibliotek: lista, sök, taggar och filter, favoriter, betyg, detaljvy med portionsskalning, kokläge med tänd skärm.
- Skapa, redigera och duplicera recept.
- Import genom att klistra in text eller välja fil: tolerant tolkning, validering, rimlighetskontroll av näring, dubbletthantering, förhandsgranskning.
- Färdiga `docs/IMPORTFORMAT.md` och `docs/AI-INSTRUKTION.md`. Knapp i appen: ”Kopiera instruktion till AI-coach”.
- Två–tre exempelrecept, tydligt märkta och möjliga att ta bort.

**Klart när:** fem recept från en AI-coach kan klistras in och importeras på under en minut.

---

## Fas 5 – Veckoplan och inköpslista

Resonemangsnivå: hög.

**Leverans:**

- Tillagningar och portioner (kyl/frys). Måltider som förbrukar portioner. Standardmåltider, matsalslunch (lätt / normal / stor + kort beskrivning), äts ute och okänt.
- Flytta och byta måltider, återanvända en tidigare vecka, importera veckomeny.
- Näring per dag och vecka uppdelad i känt / uppskattat / saknas.
- Påminnelser i Idag-vyn som följer av planen (tina, laga).
- Inköpslista från tillagningar: enhetsregler, basvaror, kategorier som kan sorteras om, egna varor, avbockning offline.

**Klart när:** scenariot ”gratäng på söndag, fyra portioner, tre äts under veckan och en fryses” ger rätt inköpslista (ingredienserna räknas en gång) och rätt näring per dag – verifierat med test.

---

## Fas 6 – Veckorapport och söndagsflödet

Resonemangsnivå: medium.

**Leverans:**

- Veckorapport i Markdown enligt briefen, kopiera eller dela med ett tryck.
- Söndagsflödet: veckan som gått → rapport till coachen → planera nästa vecka (kopiera, importera coachens svar eller planera själv) → inköpslista → säkerhetskopia. Flödet kan pausas och återupptas. Se `docs/BESLUT.md`.
- Indikator för senaste säkerhetskopia.
- Export av historik som CSV.

**Klart när:** rapporten för en vecka med luckor blir korrekt och tydlig med vad som saknas.

---

## Fas 7 – Träning, aktivitet och vanor

Resonemangsnivå: medium.

**Leverans:**

- Stegmål, promenader, kroppsviktsövningar, enkla pass, registrering, progression (förslag som användaren godkänner), enkla fysiska tester.
- Vanor (3–5 aktiva) integrerade i den dagliga registreringen, visade som ”X av 7 dagar”.
- Import av träningsprogram.

**Klart när:** ett pass kan registreras på under 30 sekunder.

---

## Fas 7b – Bättre intagsdata

Resonemangsnivå: hög.

Läs `docs/INSIKTER.md` (hela, särskilt avsnitt 2) och `docs/DESIGNPRINCIPER.md` innan du planerar.

**Leverans:**

- Portionsstorlek (¾, 1, 1¼, 1½) när en måltid bekräftas eller registreras. Appen minns valet per recept.
- ”Åts inte” med ett tryck. En överhoppad måltid räknas som känd: 0 kcal.
- Mina måltider: visas först och kan sparas från en registrerad måltid eller ett recept. Kcal och protein går snabbt att ändra (”Väg en gång, aldrig mer”).
- ”+ Extra” (snacks och godis, efterrätt, dryck, annat i tre storlekar) och ”+ Alkohol” med snabbval. Båda redovisas separat.
- Rester som lunch på dagar utan matsal enligt veckomallen.
- Taggar på dagar och perioder (sjuk, resa, fest …), med en inställning för om dagen räknas bort från analysen.
- Betyg efter matlagning, och en lugn påminnelse dagen efter.
- ”Dela lista” i Handla.
- Bättre receptvärden från AI-coachen (näring per ingrediens från en riktig näringsdatabas).
- Datakvalitet per dag: komplett, delvis eller bortraknad.
- Midjemått varannan vecka i söndagsgenomgången.

**Klart när:** en extra registreras med högst tre tryck, och varje dag har en datakvalitet som algoritmerna i fas 7c kan använda – verifierat med test.

---

## Fas 7c – Insikter

Resonemangsnivå: hög.

Läs `docs/INSIKTER.md` (hela, särskilt avsnitt 3–7) och `docs/DESIGNPRINCIPER.md` innan du planerar.

**Leverans:**

- Algoritmer som rena funktioner med tester: takt, adaptiv förbränning, förväntat band, platå, prognos till nästa delmål, observationer, stabilisering och milstolpar. Formler och konstanter dokumenteras i `docs/INSIKTER-ALGORITMER.md`.
- Förslag för att komma tillbaka på spåret, i fast ordning och med gränserna i avsnitt 5 (golv, maxtakt, proteinet sänks aldrig). Godkänn, Avböj eller Påminn nästa vecka. Godkända ändringar utvärderas efter 21 dagar.
- Ny vy *Utveckling → Insikter*.
- Insikterna i söndagsgenomgången och överst i veckorapporten.
- Fullt stöd för programtypen stabilisering.

**Klart när:** testscenarierna i `docs/INSIKTER.md`, avsnitt 7, är gröna, och inget förslag kan gå under golvet, öka takten över maxtakten eller sänka proteinet.

---

## Fas 7d – Receptdata

Resonemangsnivå: hög.

**Leverans:**

- Nya receptfält: källa, upphovsperson, länk till originalet, näringskälla, anpassning, kategori, bildfil, bildkälla och näringsstatus (schemaversion 8). Gamla källtexter delas i källa och näringskälla.
- Filnamnsstandard för bilder, varningar vid import och matchning mot `bildfil` i Lägg till bilder (`docs/BILDER.md`).
- Provlagat och näringsstatus syns i receptet och går att filtrera på.
- Ersätt vid import ändrar aldrig historiken; planerade tillagningar får nya värden och det syns i förhandsgranskningen.
- Fullständig importspecifikation i `docs/IMPORTFORMAT.md` och maskinläsbart schema i `docs/import-schema.json`. AI-instruktionen beskriver alla fält och ingrediensnamn.

**Klart när:** äldre säkerhetskopior återställs, exemplen i dokumentationen följer schemat och importeras utan varningar, och ett ersatt recept lämnar lagade och ätna måltider orörda – verifierat med test.

---

## Fas 8 – Kvalitetssäkring och finputs

Resonemangsnivå: hög.

**Leverans:**

- Gå igenom testscenarierna i `PRODUKTBRIEF.md`, avsnitt 11.
- Kritisk UX-genomgång: räkna tryck i huvudflödena och ta bort friktion.
- Tillgänglighet: kontrast, textstorlek, träffytor.
- Uppdatera `README.md` och `docs/BESLUT.md`.

---

## Senare (inte i version 1)

- Android-inpackning (t.ex. Capacitor) för automatisk stegsynk via Health Connect.
- Förpackningsstorlekar och matsvinn i inköpslistan.
- Egen livsmedelstabell för att räkna näring från ingredienser.
- Genvägar på hemskärmen (manifest shortcuts).
- Timer i kokläget.
- Streckkodsläsning för förpackade livsmedel (kräver nätverk).
- Påminnelser som notiser (kräver en riktig Android-app).
- Framstegsbilder.
- Fördela samma sats (krav P2 i `docs/UTVECKLINGSUPPDRAG.md`): laga receptet som det är men dela det i fler lådor än receptet anger (meal prep), så att näringen per låda blir mindre. Kräver ett nytt fält på tillagningen, eftersom satsens storlek och antalet lådor då skiljer sig. Skjuts upp efter beslut 2026-12-17; tills vidare går det att använda portionsstorleken ¾ eller en kopia av receptet.
