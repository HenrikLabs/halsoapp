# Beslutslogg

> Viktiga beslut med datum och motivering. Nyast längst ner. Beslut märkta **preliminärt** väntar på användarens svar.

*Status 2026-12-07: alla beslut från fas 1 är godkända.*

### 2026-12-07 – PWA behålls

**Beslut:** Appen byggs som PWA enligt briefen.
**Varför:** En enda enhet (Android + Chrome) som stöder installation, offline, tänd skärm (Wake Lock) och delning av filer (Web Share). Ingen appbutik, uppdateringar via GitHub Pages. Det enda som kräver en riktig Android-app är automatisk stegsynk via Health Connect – det väntar till efter version 1 och kan lösas med Capacitor ovanpå samma kod.

### 2026-12-07 – Teknikvalen i `CLAUDE.md` bekräftas

**Beslut:** Vite, React, TypeScript (strict), Dexie, vite-plugin-pwa, Vitest, egna SVG-diagram.
**Varför:** Beprövat, litet och fungerar helt offline. Inget skäl att avvika.

### 2026-12-07 – Fältnamn utan å, ä och ö

**Beslut:** Alla namn i kod, databas och importformat skrivs i camelCase utan å, ä och ö (`naringPerPortion`). Text som visas är på svenska.
**Varför:** AI-verktyg och tangentbord hanterar å, ä och ö i nycklar olika. ASCII-nycklar ger färre importfel.

### 2026-12-07 – Tekniskt namn `halsoapp`

**Beslut:** Importformat, säkerhetskopior och databas använder namnet `halsoapp`, oberoende av appens visningsnamn.
**Varför:** Visningsnamnet kan ändras utan att gamla filer slutar fungera.

### 2026-12-07 – Navigation med fem flikar

**Beslut:** Idag, Vecka, Handla, Recept, Utveckling. Inställningar via kugghjul. Träning och vanor har ingen egen flik.
**Varför:** Flikarna motsvarar frågorna i briefen och de fyra situationerna. Träning och vanor registreras där de hör hemma i vardagen och följs upp i Utveckling (se `KONCEPT.md`).

### 2026-12-07 – Påminnelser bara i appen

**Beslut:** Påminnelser (tina, laga, ät eller frys) visas i Idag-vyn. Inga push-notiser i version 1.
**Varför:** Push från en PWA kräver en server, vilket bryter mot principen om inga externa tjänster. Morgonrutinen gör att påminnelserna ändå syns i tid.

### 2026-12-07 – Morgonregistrering i två delar

**Beslut:** *I morse* (vikt, sömn) sparas på dagens datum. *I går* (steg, följsamhet, vanor, energi, hunger, mättnad, kommentar) sparas på gårdagens datum.
**Varför:** Steg och vanor är kända först i efterhand. Tydliga datum förhindrar att värden hamnar på fel dag.

### 2026-12-07 – Måltider bekräftas med en fråga

**Beslut:** ”Följde du matplanen i går?” – **Ja** bekräftar alla gårdagens planerade måltider. Obekräftade måltider förblir *planerade*, aldrig ”inte ätna”.
**Varför:** Att bekräfta varje måltid är för tungt. Utan bekräftelse blir näringsdatan missvisande.

### 2026-12-07 – Indelning av näring

**Beslut:** *Känt* = recept eller standardmåltid med näringsvärden. *Uppskattat* = matsal (med värden från inställningarna) eller äts ute med angivna kcal. *Saknas* = okänt innehåll eller näring saknas. Obekräftade måltider visas separat som *planerat*.
**Varför:** All näring är uppskattningar, men det är skillnad på ”vi vet vad du åt” och ”en grov gissning”. Ett ofullständigt intag ska aldrig se komplett ut.

### 2026-12-07 – Portioner som egna poster

**Beslut:** Varje portion från en tillagning är en egen post med plats (kyl/frys) och status.
**Varför:** Gör frysinventering, tinpåminnelser, rester och kassering enkla och tydliga.

### 2026-12-07 – Tillagningen sparar en kopia av receptets näring

**Beslut:** Tillagningen kopierar receptets namn och näring. Kopian låses när tillagningen markeras som lagad.
**Varför:** Historiska veckor ska inte ändras om ett recept redigeras eller arkiveras.

### 2026-12-07 – Återkommande varor

**Beslut:** Frukostvaror och liknande hanteras som *återkommande varor* på inköpslistan, inte som ingredienser i standardmåltider.
**Varför:** Kärnregeln (inköp härleds från tillagningar) behålls, och det blir enklare än att räkna ingredienser per frukost.

### 2026-12-07 – Migreringar som rena funktioner

**Beslut:** Varje migrering är en ren funktion som används både vid databasuppgradering och vid återställning av äldre säkerhetskopior. Ögonblicksbild sparas i en separat databas före migrering.
**Varför:** Samma kod testas en gång och fungerar på båda ställena. En separat databas överlever en misslyckad uppgradering.

### 2026-12-07 – Trendvikt

**Beslut:** Tidsviktat exponentiellt medelvärde med faktor 0,9 per dag.
**Varför:** Utjämnar dagsvariationer, tål luckor utan att hitta på värden och reagerar på en vecka eller två.

### 2026-12-07 – Söndagsflödets ordning

**Beslut:** Veckan som gått → rapport till coachen → planera nästa vecka → inköpslista → säkerhetskopia. `FASER.md` (fas 6) är uppdaterad. Godkänt av användaren.
**Varför:** Coachens svar på rapporten (nya recept, veckomeny) kan då importeras och planeras samma kväll.

### 2026-12-07 – Matsalslunch med egna ungefärliga värden

**Beslut:** Matsalslunch har startvärden som alltid är märkta *uppskattat* och kan ändras i inställningarna:

| Storlek | kcal | Protein |
|---|---|---|
| Lätt | 500 | 30 g |
| Normal | 700 | 40 g |
| Stor | 900 | 50 g |

Ett tomt värde i inställningarna betyder *saknas*. Värdena kopieras till måltiden, så att en senare ändring i inställningarna inte skriver om gamla veckor. Den korta beskrivningen (t.ex. ”kycklinggryta med ris”) följer med i veckorapporten. Godkänt av användaren.
**Varför:** Ger en användbar veckosummering utan att väga något. Märkningen *uppskattat* gör att det aldrig ser ut som känd näring. Beskrivningen ger coachen ett sammanhang. (Ersätter förslaget att matsal skulle räknas som saknad.)

### 2026-12-07 – Receptbilder skjuts upp

*Ersatt 2026-12-08, se ”Receptbilder införs”.*

**Beslut:** Inga receptbilder i version 1. Godkänt av användaren.
**Varför:** Tar mycket lagringsutrymme, gör säkerhetskopior tunga och ger lite värde i vardagen.

### 2026-12-07 – Namn: Stadig

**Beslut:** Appen heter **Stadig**. Tekniskt namn i kod och filer är fortfarande `halsoapp`. Godkänt av användaren.
**Varför:** Fungerar för viktnedgång, viktstabilitet och träning. Lugnt och vuxet.

### 2026-12-07 – Fas 2: versionsval

**Beslut:** Vite 8, React 19, Dexie 4, vite-plugin-pwa 2, Vitest 5, ESLint 10. TypeScript 6.0 i stället för 7.0, eftersom typescript-eslint ännu inte stöder 7.0. Versionerna låses i `package-lock.json`.
**Varför:** Senaste stabila versioner som fungerar tillsammans.

### 2026-12-07 – Kända varningar i byggverktygen

**Beslut:** `npm audit` visar måttliga varningar i `workbox-build` (via `minimatch`). De accepteras tills vidare.
**Varför:** Det gäller bara byggverktyget som skapar service workern, inte koden som körs i appen. Den föreslagna åtgärden vore att gå ner till en äldre vite-plugin-pwa som inte stöder Vite 8.

### 2026-12-07 – Egen hash-navigering

**Beslut:** Adresser som `#/idag` och `#/installningar`, med en egen liten funktion i stället för ett routingbibliotek.
**Varför:** Fungerar på GitHub Pages utan serverinställningar, även när en undersida laddas om utan nätverk. Fem flikar och inställningar kräver inget bibliotek.

### 2026-12-07 – Alla tabeller i databasversion 1

**Beslut:** Version 1 skapar alla tabeller från `DATAMODELL.md`, även de som används först i senare faser.
**Varför:** Färre schemaändringar och migreringar senare. Tomma tabeller kostar inget.

### 2026-12-07 – Ögonblicksbilder i en egen databas

**Beslut:** Före migrering och före återställning sparas hela databasen i `halsoapp-ogonblicksbilder`. De tre senaste behålls.
**Varför:** En egen databas påverkas inte om uppgraderingen av huvuddatabasen misslyckas.

### 2026-12-07 – Uppdatering bara på användarens begäran

**Beslut:** Service workern installerar nya versioner i bakgrunden men aktiverar dem först när användaren trycker **Uppdatera**. Appen letar efter nya versioner varje timme och när den visas igen.
**Varför:** Briefen kräver att en uppdatering aldrig sker mitt i en registrering.

### 2026-12-07 – Säkerhetskopia: dela eller ladda ner

**Beslut:** Kopian delas via Androids delningsmeny (Web Share med fil). Om det inte går laddas den ner. ”Senaste säkerhetskopia” uppdateras när delningen eller nedladdningen är klar, inte om användaren avbryter.
**Varför:** Delningsmenyn gör det enkelt att spara i Google Drive. Appen kan inte se om filen verkligen hamnade i Drive, så texten ber användaren kontrollera det.

### 2026-12-07 – Lint stoppar `toISOString()`

**Beslut:** ESLint ger fel för alla anrop till `toISOString()`. Tidpunkter skrivs med `tidpunkt()` i lokal tid med tidszon.
**Varför:** Regeln i `CLAUDE.md` kontrolleras då automatiskt i stället för att förlita sig på minnet.

### 2026-12-07 – Appikon

**Beslut:** Ett vitt ”S” på granitgrön botten, ritat som SVG i `public/ikon.svg`. PNG-filerna skapas med `npm run ikoner` och checkas in.
**Varför:** Enkelt, lugnt och läsbart i liten storlek. Inga externa resurser.

### 2026-12-08 – Säkerhetskopian delas som `.txt`

**Beslut:** Säkerhetskopian heter `stadig-ÅÅÅÅ-MM-DD.backup.txt` och delas som `text/plain`. Innehållet är samma JSON som förut. Om webbläsaren nekar delningen visas **Dela nu** (ett nytt tryck), och **Ladda ner i stället** finns som eget val. Återställningen tar emot både `.txt` och `.json` och läser innehållet, inte filnamnet.
**Varför:** Chrome på Android delar bara vissa filtyper, och `.json` finns inte med. Därför laddades filen ner i stället för att delningsmenyn öppnades. Gamla kopior ska fortsätta fungera.

### 2026-12-08 – Fas 3: registrering, graf och mått

**Beslut:**
- Morgonregistreringen är ett blad nerifrån. Vikt och sömn sparas på dagens datum, steg, energi, hunger, mättnad, följsamhet och kommentar på gårdagens. En helt tom dagslogg sparas inte.
- Vikt utanför 25–350 kg och steg över 100 000 stoppas med ett felmeddelande i formuläret (vid import blir det bara en varning).
- Viktgrafen och kroppsmåtten ligger i **Utveckling** (flikarna *Vikt* och *Mått*). Idag visar bara trend, förändring senaste veckan och 14 dagar.
- Trendlinjen bryts vid luckor över 7 dagar, så att grafen inte ser ut att ha data där den saknas. Punkter visas bara för uppmätta dagar.
- Missade dagar ändras via **Utveckling → Vikt → vecka → dag**.
- Import av dagslogg i radformat ligger i **Inställningar** tills den samlade importen byggs i fas 4. Befintliga värden skrivs bara över om användaren bockar i det.
- Följsamhet sparas redan nu. Att **Ja** bekräftar gårdagens måltider kommer i fas 5.

**Varför:** Idag ska vara lätt. Historik och redigering hör hemma i Utveckling. Tydliga datum gör att stegen alltid hamnar på rätt dag.

### 2026-12-08 – ”Följde du kostplanen i går?”

**Beslut:** Följsamhetsfrågan heter ”Följde du kostplanen i går?” i stället för ”matplanen”. Godkänt av användaren. Från fas 5 bekräftar **Ja** fortfarande gårdagens planerade måltider.
**Varför:** Frågan finns redan i fas 3, innan måltidsplanen finns i appen. ”Kostplanen” passar både nu och senare.

### 2026-12-08 – Fas 3-justering: välj fält i morgonregistreringen

**Beslut:** I *Inställningar → Morgonregistrering* väljs vilka frivilliga fält som visas direkt. Energi och hunger är förvalda och visas som knapparna 1–5. Övriga ligger bakom ”+ …”, och har ett dolt fält redan ett värde öppnas det automatiskt. Valet sparas i `meta` – ingen schemaändring.
**Varför:** Användarens önskemål. Snabbt för det man vill registrera varje dag, utan att dölja något som redan har ett värde.

### 2026-12-08 – Receptbilder införs

**Beslut:** Recept kan ha en bild, vald från telefonens galleri. Bilden komprimeras i telefonen till WebP kvalitet 0,6 med längsta sida 720 px (cirka 20–60 kB), plus en miniatyr på 160 px för listan. JPEG används om webbläsaren inte kan skapa WebP. Bilderna sparas som data-URL i två egna tabeller (schemaversion 2) och **följer alltid med i säkerhetskopian** (användarens val). De ingår aldrig i receptfilen och appen hämtar aldrig bilder från nätet. Recept utan bild får en symbol utifrån namn och taggar (tacos, pizza, pasta, soppa, sallad, gryta, ugn, frukost, övrigt).
**Varför:** Användarens önskemål. Kraftig komprimering håller kopian hanterbar även med hundratals bilder. Data-URL fungerar oförändrat i databasen, i säkerhetskopians JSON och i testerna.

### 2026-12-08 – Många bilder matchas via filnamnet

**Beslut:** *Recept → Lägg till bilder* tar emot många bilder på en gång. Filnamnet rensas (ändelse, ”(1)”, ”IMG_”, bindestreck) och jämförs utan å/ä/ö och mellanslag: samma namn ger *Samma namn*, början på namnet eller ett liknande namn ger *Förslag*, jämbördiga träffar ger *Flera möjliga*. Matchningen visas med kryssruta och receptval per bild innan något sparas. Två bilder till samma recept stoppar sparandet tills en är vald. Bilderna komprimeras en i taget.
**Varför:** Användarens önskemål. En i taget så att telefonen inte får slut på minne.

### 2026-12-08 – Receptbiblioteket: sök och filter i minnet

**Beslut:** Alla recept läses in och söks, filtreras och sorteras i minnet. Sökningen tittar i namn, taggar och ingredienser utan hänsyn till å/ä/ö och accenter. Recept där sorteringsvärdet saknas hamnar alltid sist, och ett okänt värde uppfyller aldrig ett filter (t.ex. ”protein minst 30 g”). Vald sortering sparas.
**Varför:** Några hundra recept är under en megabyte och filtreras på några millisekunder. Index i databasen skulle bara göra det krångligare.

### 2026-12-08 – En samlad import

**Beslut:** All import sker i `#/importera` (från Recept och Inställningar): klistra in text eller välj en eller flera filer, sedan förhandsgranskning. Dagsloggimporten från fas 3 flyttas hit. Dubbletter av recept: *Hoppa över* är förval, *Ersätt* behåller receptet (id, bild, betyg, favorit, egna anteckningar) och *Kopia* får namnet ”X (2)”. Dagslogg i JSON importerar bara vikt och steg tills vidare; övriga fält visas som ”Importeras inte än”. Veckomeny, program och träningsprogram visas men sparas inte förrän i fas 5 och 7.
**Varför:** Ett ställe att lära sig. Ersätt ska inte radera det användaren själv har lagt till.

### 2026-12-08 – Kokläge och exempelrecept

**Beslut:** Kokläget visar ingredienserna först och sedan ett steg per skärm, med stegets ingredienser i skalade mängder. Tryck på höger eller vänster halva för att bläddra. Skärmen hålls tänd med Wake Lock, som begärs igen när appen visas; stöds det inte står det i kokläget. Tre exempelrecept (märkta *Exempel*, källa ”Exempel”) läggs in en gång när biblioteket är tomt. *Ta bort exempelrecepten* tar bort dem med bilder, men arkiverar ett exempelrecept som redan används i en tillagning.
**Varför:** Enligt `FASER.md`. Exempelrecepten visar hur appen fungerar utan att bli kvar som skräp.
