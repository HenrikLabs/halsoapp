# Granskning av Stadig 0.11.0 inför fas 8

Gjord 2026-12-14. Ingen kod är ändrad. All testdata är påhittad: 60 recept som heter ”Testrätt 01–60”, ett halvår loggar (juni–januari) för en påhittad person, och färgfält med brus i stället för riktiga foton. Skript och tester som användes ligger utanför repot.

> **Status 2026-12-15:** Alla fynd utom S14 är rättade i 0.12.0 (fas 8a). S14 görs inte nu. Besluten står i `BESLUT.md`.

Så här granskades appen:

- Alla befintliga tester: 686 tester i 57 filer går igenom. Lint är ren. Bygget fungerar.
- Egna tester mot de rena funktionerna (datum, årsskifte, insikter, bildmatchning, inköpslista, migreringar).
- Appen i en riktig webbläsare (Chromium via Playwright mot `npm run preview`), med låst klocka på olika datum runt årsskiftet 2026/2027, mobilstorlek 412 × 915 och 360 × 780, svensk tid, ljust och mörkt läge, 100 % och 130 % text, och 1× och 4× långsammare processor.

## Hur allvarligt?

- **Kritiskt** – data kan gå förlorad eller appen går inte att använda. Rätta före allt annat i fas 8.
- **Bör rättas** – fel som märks eller kan vilseleda, men inget går förlorat.
- **Småsak** – kosmetiskt eller ovanligt.

## Sammanfattning av fynden

| Nr | Allvar | Kort | Status |
|----|--------|------|--------|
| K1 | Kritiskt | Appen startar inte om databasen ska uppgraderas flera versioner på en gång | Rättat i 0.12.0 |
| B1 | Bör rättas | Felskärmen vid start ger ingen väg att rädda data | Rättat i 0.12.0 |
| B2 | Bör rättas | Import: text utanför kodblock ignoreras utan besked | Rättat i 0.12.0 |
| B3 | Bör rättas | Ett gammalt förslag kan godkännas fast golv eller mål har ändrats | Rättat i 0.12.0 |
| B4 | Bör rättas | Golvet för kalorier kan sättas så lågt som 800 kcal | Rättat i 0.12.0 |
| B5 | Bör rättas | Receptsidan: plusknappen för portioner hamnar utanför skärmen på smala telefoner | Rättat i 0.12.0 |
| B6 | Bör rättas | Lagring visar bara miniatyrernas storlek, inte bildernas | Rättat i 0.12.0 |
| B7 | Bör rättas | Två fyllda knappar samtidigt när säkerhetskopian ska delas | Rättat i 0.12.0 |
| S1–S16 | Småsak | Se listan längre ner | Rättat i 0.12.0, utom S14 |

---

## Kritiskt

### K1. Appen startar inte när databasen hoppar över en version – rättat i 0.12.0

**Var:** `src/db/databas.ts`, funktionen `korMigrering` (rad 63–65).

**Vad händer:** När databasen uppgraderas läser koden alla tabeller som finns i *den sista* versionen (`tx.storeNames`), också tabeller som en senare version ska skapa. Om databasen ligger på version 1–5 och appen öppnas med version 8 försöker den läsa tabellen `extra` eller `forslag` innan den finns. Uppgraderingen avbryts och appen visar:

> Appen kunde inte starta. Databasen gick inte att öppna: Table forslag not part of transaction. Stäng appen helt och öppna den igen …

Att öppna igen hjälper inte. Datan ligger kvar orörd (databasen stannar på den gamla versionen) och en ögonblicksbild tas, men användaren kommer inte åt något.

**Så återskapar man det:**
1. Skapa en databas med schemat för version 5 (eller 1–4) och lite påhittad data.
2. Öppna appen version 0.11.0 (schema 8).
3. Felskärmen visas. Från version 6 och 7 fungerar uppgraderingen.

Bekräftat både i test med fake-indexeddb och i riktig Chromium.

**Vem drabbas:** Den som hoppar över minst en version som lägger till en tabell, till exempel en telefon som inte har öppnat appen på länge eller som har tryckt ”Senare” på uppdateringen flera gånger. Den riktiga användaren ligger troligen redan på version 8. Men felet kommer tillbaka i fas 8 om version 9 lägger till en tabell: då kraschar alla som står på version 7 eller äldre.

De befintliga testerna uppgraderar bara ett steg i taget, därför syns inte felet där.

**Förslag:**
- Låt varje steg bara läsa och skriva de tabeller som finns i *den* versionens schema (`Object.keys(v.tabeller)` i stället för `tx.storeNames`).
- Lägg till ett test som öppnar en databas från varje äldre version (1–7) direkt med det senaste schemat och kontrollerar datan.

---

## Bör rättas

### B1. Felskärmen vid start ger ingen väg ut – rättat i 0.12.0

**Var:** startfelet i `src/app/App.tsx`.

**Vad händer:** När databasen inte går att öppna (som i K1) står det bara ”Stäng appen helt och öppna den igen”. Det finns ingen knapp för att spara en kopia av datan eller av ögonblicksbilden. Användaren kan inte göra något själv.

**Förslag:** Visa en knapp ”Spara en kopia av min data” som läser databasen eller den senaste ögonblicksbilden direkt (utan Dexie-schemat) och sparar den som säkerhetskopia. Visa också felets tekniska text i en hopfälld ruta som går att kopiera.

### B2. Import: JSON utanför kodblock försvinner utan besked – rättat i 0.12.0

**Var:** `src/recept/import.ts`, `tolkaImporttext` (rad 159–160).

**Vad händer:** Om texten innehåller minst ett kodblock (```` ```json ````) läses *bara* kodblocken. Allt annat ignoreras. När AI-coachen svarar med tio recept som vanlig JSON och sedan ett elfte i ett kodblock importeras bara det elfte. Förhandsgranskningen säger inget om att resten hoppades över.

**Så återskapar man det:** Klistra in ett importkuvert med recept utan kodblock, och efter det ett kodblock med ett annat recept. Bara receptet i kodblocket visas.

**Förslag:** Om det finns text utanför kodblocken som ser ut som JSON (`{` eller `[`), läs den också eller visa en varning: ”Det finns text utanför kodblocken som inte lästes”.

### B3. Ett gammalt förslag kan godkännas fast läget har ändrats – rättat i 0.12.0

**Var:** `src/insikter/forslag.ts`, `godkann` (rad 327), anropas från `src/db/forslag.ts`, `godkannForslag`.

**Vad händer:** Förslaget räknas fram när det skapas. När det godkänns kontrolleras inte golvet eller det nuvarande kalorimålet igen. Om användaren efter förslaget höjer golvet, ändrar målet själv eller väljer ”Påminn nästa vecka” och godkänner senare, kan det nya målet hamna under golvet eller bygga på ett gammalt mål.

**Förslag:** I `godkann`: räkna om mot programmets nuvarande mål och golv. Om förslaget inte längre stämmer: visa ”Förslaget bygger på gamla värden” och erbjud ett nytt.

### B4. Golvet för kalorier kan sättas till 800 kcal – rättat i 0.12.0

**Var:** `src/insikter/installningar.ts`, `GOLV_MIN = 800`.

**Vad händer:** Standardgolvet är 1 500 kcal, men inställningen tillåter allt ner till 800. Appen ska inte ge medicinska råd, men den ska inte heller kunna föreslå sänkningar mot en så låg nivå.

**Förslag:** Höj `GOLV_MIN` (till exempel 1 200), eller visa en tydlig text under 1 500 kcal: ”Under 1 500 kcal bör du prata med vården”. Logga beslutet i `docs/BESLUT.md`.

### B5. Receptsidan: portionsknappen hamnar utanför skärmen – rättat i 0.12.0

**Var:** `src/vyer/recept/Receptsida.tsx` rad 240 (`.stegare` i den klistrade rubriken ”Ingredienser”).

**Vad händer:** På en 360 px bred skärm (vanligt på Android) sticker knappen ”Fler portioner” (+) ut ungefär 49 px till höger. Sidan går att dra i sidled och plusknappen syns inte. Det gäller både 100 % och 130 % text.

**Så återskapar man det:** Öppna ett recept på en smal telefon och titta på raden ”Ingredienser 12 − 4 port.”.

**Förslag:** Låt rubriken radbrytas (`flex-wrap`) eller lägg portionsväljaren på en egen rad under rubriken.

### B6. Lagring visar fel storlek för receptbilder – rättat i 0.12.0

**Var:** `src/db/recept.ts`, `bildstatistik` (rad 106–108), visas i Inställningar → Lagring.

**Vad händer:** Bara miniatyrerna räknas. Med 60 bilder visar sidan ”Receptbilder 60 st, 258 kB”, men bilderna tar ungefär 4,3 MB. `docs/BILDER.md` säger att sidan ska visa hur mycket bilderna tar.

**Förslag:** Summera `bytes` från både `receptbild` och `receptminiatyr`.

### B7. Två fyllda knappar på Säkerhetskopia – rättat i 0.12.0

**Var:** `src/komponenter/SparaSakerhetskopia.tsx` rad 73 och 82.

**Vad händer:** När kopian är klar men inte kunde delas direkt visas både ”Spara säkerhetskopia” och ”Dela nu” som fyllda knappar. Designreglerna säger högst en.

**Förslag:** Gör ”Spara säkerhetskopia” till en vanlig knapp medan ”Dela nu” visas.

---

## Småsaker

**S1. ”vecka 53–53” i prognosen.** *Rättat i 0.12.0.* `src/insikter/prognos.ts`, `periodtext`. `periodtext('2026-12-30', '2027-01-01', …)` ger ”vecka 53–53 (december 2026–januari 2027)”. Villkoret jämför kalenderår, inte ISO-år. Förslag: jämför ISO-år och vecka, och skriv ”vecka 53” när båda är samma vecka.

**S2. Inget år i veckorubriken vid årsskiftet.** *Rättat i 0.12.0.* Vecka visar ”Vecka 53 · mån 28 dec – sön 3 jan”. Veckorapporten skriver året (”28 dec – 3 jan 2027”). Förslag: visa året i Vecka när veckan går över ett årsskifte, eller inte är innevarande år.

**S3. ≈ används olika.** *Rättat i 0.12.0.* Enligt beslutet 2026-12-14 ska all näring från recept visas med ≈. I veckoremsan visas passerade dagar utan ≈ och planerade med ≈. Veckorapporten skriver recept som ”350 kcal · känt” utan ≈, men matsalen med ≈. Förslag: gå igenom alla ställen där receptnäring visas (remsa, rapport, Idag, Insikter) och använd samma regel.

**S4. Veckorapporten listar varje importerat recept.** *Rättat i 0.12.0.* ”Förändringar under veckan” får en rad per nytt recept. Efter import av 60 recept blir det 60 rader. Förslag: slå ihop till ”60 nya recept importerade”.

**S5. Söndagskortet utan vägningar.** *Rättat i 0.12.0.* På söndagen visas ”Trendvikt 85,4 kg – I linje med planen” fast veckan saknar vägningar. Förslag: skriv att trenden bygger på äldre vägningar, eller visa ”Inga vägningar den här veckan”.

**S6. ”kan inte kontrolleras” visas inte.** *Rättat i 0.12.0.* `docs/IMPORTFORMAT.md` (avsnitt 8) säger att en varning ”kan inte kontrolleras” visas när ett näringsvärde saknas, men förhandsgranskningen visar ingen sådan. Rätta antingen koden eller dokumentationen.

**S7. Ordval i importvarningar.** *Rättat i 0.12.0.* ”Aktiv tid ”-5” kan inte läsas” – värdet går att läsa men är negativt. Förslag: ”Aktiv tid kan inte vara negativ”.

**S8. Orimlig vikt importeras.** *Rättat i 0.12.0.* En dagsloggrad med 800 kg ger bara en varning och importeras. Det följer specifikationen, men en så orimlig vikt borde kanske stoppas.

**S9. Inköpslistan avrundar konstigt i kanten.** *Rättat i 0.12.0.* 999,6 g visas som ”1 000 g” i stället för ”1 kg”. 1/3 st visas som ”¼ st”. 1 250 ml visas som ”1,3 l”. Mängder slås aldrig ihop mellan g, ml och st – det fungerar. Förslag: avrunda först och välj enhet sedan.

**S10. Veckovyn är 4 px för bred.** *Rättat i 0.12.0.* Plusknapparna på dagarna (`.dag-plus`) sticker ut 4 px, så sidan kan dras lite i sidled, både på 412 och 360 px.

**S11. Flikarna krockar på smala skärmar.** *Rättat i 0.12.0.* På 360 px går ”Recept” och ”Utveckling” ihop i bottenmenyn (texten går 7–9 px utanför). Med 130 % text klipps också ”I dag” i veckoremsan och ”≈ 1 460” bryts. Förslag: kortare etikett, mindre text i menyn eller radbrytning.

**S12. Dagarna i veckoremsan är smalare än 48 px.** *Rättat i 0.12.0.* 47 px på 412 px skärm, ungefär 40 px på 360 px. De är höga, så de är lätta att träffa, men under regeln 48 × 48.

**S13. ”Registrera morgonen” saknas ibland.** *Rättat i 0.12.0.* Om gårdagens steg finns men inte dagens vikt visas bara raden ”I morse –” och ingen stor knapp. Kontrollera att det är avsiktligt.

**S14. Stor JavaScript-fil.** *Görs inte (fas 8a).* Allt ligger i en fil på 922 kB (271 kB packad). Starten är ändå snabb (se nedan), men fas 8 kan dela upp Insikter och Import i egna delar.

**S15. Ögonblicksbilderna tar plats.** *Rättat i 0.12.0.* Tre ögonblicksbilder sparas, och var och en innehåller alla bilder. Med 60 bilder blir det runt 13 MB extra efter några uppgraderingar. Förslag: visa dem under Lagring, eller ta bort dem en tid efter lyckad uppgradering.

**S16. Säkerhetskopian växer med bilderna.** *Rättat i 0.12.0.* Med 60 bilder blev kopian 6,4 MB (mina påhittade bilder är svårare att komprimera än vanliga foton). Chrome har en gräns på 50 MB för delning, så det räcker gott. Men Gmail tar bara 25 MB, och delningen blir långsammare. Förslag: visa storleken innan man delar, och erbjud ”kopia utan bilder”.

---

## Granskat punkt för punkt

| Punkt | Status | Kort resultat |
|-------|--------|---------------|
| 1. Årsskiftet | Helt, utom sommartid i webbläsaren | Veckonummer rätt överallt. Fynd S1–S5. |
| 2. Importen | Helt | Mycket robust. Fynd B2, S6–S8. |
| 3. Data | Helt | Fynd K1, B1. Saknat blir aldrig 0. Historiken ändras inte. |
| 4. Integritet | Helt | Inga nätanrop. Ingen persondata. |
| 5. Insikter | Helt | Räknar rätt. Fynd B3, B4. |
| 6. Säkerhetskopia | Helt | Fungerar. Fynd B6, B7, S16. |
| 7. Prestanda | Helt | Snabb. Fynd S14, S15. |
| 8. Offline och uppdatering | Offline helt. Uppdatering: bara koden lästes | Fynd K1 gäller också uppdatering. |
| 9. Handla | Helt | Summeringen fungerar. Fynd S9. |
| 10. Kantfall | Delvis | Fynd B5, S10, S11. Långa ingredienslistor och första dagen testades bara stickprov. |
| 11. Designregler | Helt, automatiskt | Fynd B7, S10–S12. |
| 12. Konsekvens | Delvis | Inga punkter som decimaltecken. Fynd S3. |

Inte granskat:

- Sommartid och vintertid i webbläsaren. Koden räknar alla datum som hela dagar, aldrig i millisekunder, så felet kan inte uppstå där. Det är bara inte provat på en riktig klocka som ställs om.
- Själva uppdateringen till en ny version med en riktig service worker (det kräver två byggen).
- En riktig telefon: delningsmenyn, riktiga foton (HEIC), systemets textstorlek. 130 % prövades genom att öka webbläsarens grundtext.
- Filnamn med å, ä och ö i bildvalet prövades bara med de rena funktionerna, eftersom testverktyget tappade sådana filer.

### Detaljer per punkt

**1. Årsskiftet.** Provat med klockan på 27, 28 december och 1, 3, 4, 10 januari. Idag visar ”Vecka 53 · Hösten 2026, v 27”. Förra/Nästa går 52 → 53 → 1 → 2 utan att hoppa. Remsan visar rätt dagar. Söndagsgenomgången den 3 januari gäller vecka 53. Veckorapporten heter ”vecka 53, 2026” och ”vecka 1, 2027”. CSV-exporten skriver 2026-V52, 2026-V53 och 2027-V01 rätt.

**2. Importen.** Alla exempel i `AI-INSTRUKTION.md` och `IMPORTFORMAT.md` läses rätt. Fel och varningar visas tydligt: saknat namn och portioner, okänd enhet (blir en anteckning), cl blir ml, felaktigt betyg, okänd kategori, taggar utanför listan, för hög version, trasiga block (ett i taget), typografiska citattecken och avslutande kommatecken rättas och visas. Ersätt visar exakt vad som ändras och påverkar bara planerade tillagningar. Lagade tillagningar behåller sina gamla värden. Tio recept importerades på cirka 2 sekunder. Elva foton (3000 × 2250) matchades och sparades på under 1 sekund. Vanliga varianter av filnamn matchas: versaler, mellanslag, bindestreck, ”(1)” och ”IMG_…_namn”.

**3. Data.** Uppgradering från version 6 och 7 till 8 fungerar och tar en ögonblicksbild först. Säkerhetskopior från version 1–7 återställs rätt, och export → återställning → export ger samma fil. Saknade värden blir okänt, aldrig 0. Lagade tillagningar och dagsloggar ändras aldrig i efterhand. Standardmåltider ändras bakåt bara om man själv väljer det.

**4. Integritet.** Bygget innehåller inga externa adresser som anropas. De som finns är bara text: namnrymder (w3.org), länkar i felmeddelanden från React och Dexie, och example.com i AI-instruktionen. Inga `fetch` utom service workerns egna filer. Ingen `XMLHttpRequest`, `sendBeacon`, `WebSocket` eller `window.open`. När alla vyer besöktes gjordes noll anrop utanför appen. Receptlänkar öppnas bara när man trycker, i ny flik, och måste börja med http eller https. Ingen persondata hittades i repot. Säkerhetskopior och exportfiler stoppas av `.gitignore`.

**5. Insikter.** Prövat med kända svar: en jämn nedgång på 0,5 kg i veckan ger takten −0,50 kg. Platå med målet 1 800–2 000 ger förslaget 1 650–1 850. Golvet 1 500 håller (1 560 → 1 500–1 700, 1 540 → inget förslag). Takt över 1 % i veckan ger inget förslag om att äta mindre. Proteinet ändras aldrig. Kalorimålet ändras först från dagen man godkänner, aldrig bakåt. Ordningen stämmer: stabilisering, datakvalitet, följsamhet, aktivitet, intag.

**6. Säkerhetskopia.** Med 60 recept och foton och ett halvår loggar: filen blev 6,4 MB och var klar för delning efter 0,5 sekunder med 4× långsammare processor. Återställning i en tom app: förhandsgranskningen visar antal och datumspann, och efter återställningen var alla antal exakt lika. Chrome tillåter upp till 50 MB och 10 filer per delning ([Chromium, share_service_impl.h](https://chromium.googlesource.com/chromium/src/+/main/chrome/browser/webshare/share_service_impl.h)), så marginalen är god.

**7. Prestanda.** Med 60 recept med foton och ett halvår loggar, normal processor / 4× långsammare:

| Vy | Tid |
|----|-----|
| Start till trendvikt på Idag | 0,14 s / 0,45 s |
| Receptlistan med 60 bilder | 0,05 s / 0,19 s |
| Insikter | 0,04 s / 0,14 s |
| Vecka | 0,04 s / 0,12 s |
| Receptsida | 0,03 s / 0,07 s |

Appen använde 6,7 MB lagring. Inga fel i konsolen.

**8. Offline och uppdatering.** Med service workern igång och nätet avstängt fungerar alla vyer, omladdning och en ny flik. Uppdateringen väntar tills användaren trycker Uppdatera, och datan ligger i IndexedDB som inte rörs av uppdateringen. Den stora risken är K1: en uppdatering som hoppar över versioner kan stoppa appen.

**9. Handla.** g och kg slås ihop, och ml, dl, msk, tsk och krm slås ihop, men olika grupper visas för sig på samma rad (”2 st + 150 g”). Samma vara från flera recept blir en rad med ”2 rätter”. Saknad mängd blir ”efter behov”, aldrig 0. Basvaror hamnar under Kolla hemma.

**10. Kantfall.** En helt ny app utan data fungerar i alla vyer. En vecka utan registreringar visar streck och ”okänt”, aldrig 0. Problemen sitter i smala skärmar med 130 % text (B5, S11).

**11. Designregler.** Alla vyer kontrollerades automatiskt i ljust och mörkt läge. Högst en fylld knapp överallt utom B7. Inga texter med för låg kontrast hittades. Ingen röd eller grön värdering (bara en dämpad varningsfärg). Inget innehåll kräver vågrätt svep. Alla knappar har minst 48 px träffyta, utom dagarna i remsan (S12).

**12. Konsekvens.** Decimalkomma överallt, inga punkter (utom versionsnumret). Kcal avrundas till tiotal. Tal över tusen har mellanslag. Vikt med en decimal. Det som avviker är ≈ (S3).

---

## Det här fungerar bra

- Datum och veckor är rätt byggda: allt räknas i hela dagar, så årsskifte och sommartid inte ställer till det. Vecka 53 fungerar överallt.
- Importen är förlåtande och ärlig. Den rättar vanliga fel från AI-svar, visar exakt vad den gjort och sparar inget förrän man bekräftat.
- Ersätt rör aldrig det som redan är lagat eller ätet.
- Saknat är okänt i hela kedjan, från import till veckorapport.
- Insikterna räknar rätt mot formlerna och följer säkerhetsreglerna (golv, maxtakt, protein, inget bakåt).
- Helt offline och inga nätanrop.
- Snabb även med mycket data och långsam processor.
- Säkerhetskopian är komplett, med bilder, och återställs exakt.
- Tester för nästan all logik.

## Rekommendationer för fas 8

1. **Rätta K1 först**, med test som uppgraderar från varje äldre version direkt. Gör det innan nästa schemaversion läggs till.
2. Ge felskärmen vid start en räddningsknapp (B1).
3. Kontrollera förslag igen när de godkänns, och höj lägsta golvet (B3, B4).
4. Säg till när importen hoppar över text (B2).
5. Gå igenom smala skärmar med 130 % text: receptsidan, bottenmenyn och veckoremsan (B5, S10–S12).
6. Bestäm en regel för ≈ och följ den överallt (S3).
7. Visa rätt bildstorlek under Lagring och storleken på säkerhetskopian innan den delas (B6, S16).

---

## Sammanfattning

**1. Vad som är gjort**
- Hela appen är granskad enligt de tolv punkterna, med påhittad data.
- Resultatet finns i den här filen. Ingen kod är ändrad.
- Ett kritiskt fel hittades (K1), sju som bör rättas och sexton småsaker.

**2. Testa på telefonen**
- Öppna ett recept och se om plusknappen vid ”4 port.” syns helt (B5).
- Titta på bottenmenyn: går ”Recept” och ”Utveckling” ihop?
- Gå till Inställningar → Lagring och jämför ”Receptbilder” med ”Använt utrymme” (B6).
- Spara en säkerhetskopia och se hur stor filen blir i delningsmenyn.
- Slå på flygplansläge och öppna appen. Allt ska fungera.

**3. Manuella steg**
- Inga. Godkänn och slå ihop PR:en om du vill ha rapporten i repot.

**4. Öppna frågor**
- Vilket lägsta golv för kalorier vill du ha (B4)?
- Ska all näring från recept visas med ≈, också i veckoremsan och veckorapporten (S3)?
- Ska ”Registrera morgonen” alltid visas som stor knapp när vikten saknas, även om stegen finns (S13)?
- Ska säkerhetskopian kunna sparas utan bilder (S16)?
