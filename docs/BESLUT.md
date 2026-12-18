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

### 2026-12-09 – Taggar: förslagslista och egna taggar

**Beslut:** Taggarna *lågkolhydrat* och *keto* läggs till bland förslagen (`src/recept/taggar.ts`), i importformatet och i AI-instruktionen. Egna taggar har alltid gått att använda; nu visas **alla** taggar med antal recept i filterbladet, och receptredigeringen föreslår taggar som knappar. Nytt filter *Kolhydrater högst, per portion* (10/20/40 g). AI-instruktionen får inga gränsvärden i gram för keto och lågkolhydrat.
**Varför:** Användarens önskemål. Taggen är coachens bedömning, filtret är exakt – de kompletterar varandra.

### 2026-12-09 – Enkla och konsekventa ingrediensnamn

**Beslut:** AI-instruktionen och importformatet kräver enkla ingrediensnamn i grundform, alltid samma för samma råvara (”gul lök”, ”kycklingfilé”, ”krossade tomater”), utan mängd, märke eller förberedelse.
**Varför:** Användarens önskemål. Inköpslistan summerar per normaliserat namn, så olika namn för samma råvara blir olika rader.

### 2026-12-09 – Fas 5: schemaversion 3

**Beslut:** `Portion.tinadDatum`, `Maltid.planerat` och index på `maltid.innehall.portionId`. Inga nya tabeller. Veckomall och startdata för inköp sparas i `meta`.
**Varför:** Kylhållbarheten för en upptinad portion räknas från tiningen. Veckorapporten (fas 6) kan visa ”planerat X, åt Y”.

### 2026-12-09 – Ångra för allt i planen

**Beslut:** Varje ändring i planen samlas som en lista `{ tabell, nyckel, före, efter }` i en arbetskopia och skrivs i en transaktion. *Ångra* skriver tillbaka *före*. Dagsloggens ångra bygger på samma mekanism. Kvittot med Ångra visas efter bland annat åt något annat, flytta/byt, ta bort måltid, släng/ta bort portion, markera lagad, kopiera vecka, fyll i standardmåltider, import av veckomeny, *Börja om* i inköpslistan och *Ja* i morgonregistreringen.
**Varför:** Ett enda sätt att ångra, testat en gång, i stället för specialfall per knapp.

### 2026-12-09 – Släng och ta bort portion

**Beslut:** *Släng* sparar portionen som *kastad* (den syns i historiken). *Ta bort* betyder att portionen aldrig fanns: den raderas och tillagningens antal portioner minskar (och tillagningen försvinner vid 0).
**Varför:** Att kasta mat är information för veckorapporten. Ett felräknat antal är det inte.

### 2026-12-09 – Förslag på fördelning och kylhållbarhet

**Beslut:** När en tillagning planeras föreslås middag samma dag och de följande dagarna så länge kylhållbarheten räcker (förval 3 dagar = dag 0, 1 och 2), bara på lediga middagar. Resten fryses. Allt kan ändras innan *Godkänn*. Påminnelsen *Ät eller frys* kommer när en kylportion legat lika många dagar som hållbarheten.
**Varför:** Gratängscenariot ska gå på några tryck: söndag, 4 portioner → sön, mån, tis och 1 i frysen.

### 2026-12-09 – Ja i morgonregistreringen bekräftar gårdagen

**Beslut:** *Ja* på ”Följde du kostplanen i går?” markerar gårdagens planerade måltider som genomförda (portioner blir uppätna, tillagningen lagad om den inte redan var det). *Delvis* och *Nej* sparar och öppnar gårdagens måltider så att avstegen kan anges med två tryck. Allt kan ångras.
**Varför:** Planerat ska aldrig se ut som känt utan att användaren har bekräftat det, men bekräftelsen ska kosta ett tryck.

### 2026-12-09 – Inköpslistan

**Beslut:** En rad per vara (normaliserat namn), med enhetsgrupperna bredvid varandra: ”2 st + 150 g”. Okänd mängd visas som ”efter behov”, aldrig 0. Avbockning och ”finns hemma” sparas per vara. *Börja om* nollställer bockarna och tar bort avbockade egna varor (kan ångras) – en vanlig ”töm korgen” skulle få köpta varor att dyka upp igen. Kategorier sorteras med upp/ner-knappar i stället för dra och släpp. En vara som flyttas till en annan kategori hamnar där även nästa gång. Förvald period: i dag till och med nästa söndag (på en söndag: till och med söndagen veckan efter).
**Varför:** Säkrare med tummen i butiken. Listan ska aldrig tyst slå ihop olika enheter.

### 2026-12-09 – Import av veckomeny

**Beslut:** Veckomenyer importeras med förhandsgranskning. Recept i samma meny importeras först i receptdelen; först därefter kan menyn importeras. Saknade standardmåltider skapas utan näring. Krock med en planerad måltid: *Behåll befintliga* (förval) eller *Ersätt*, för alla på en gång. En registrerad måltid rörs aldrig. En tillagning av samma recept samma dag som redan finns hoppas över med sina måltider.
**Varför:** Inget skrivs över utan bekräftelse, och samma meny två gånger ska inte ge dubbla ingredienser på inköpslistan.

### 2026-12-09 – Planera från receptsidan

**Beslut:** Receptsidan har knappen **Planera**, som öppnar samma blad som *Vecka → + → Laga ett recept* med receptet redan valt (dag, portioner, fördelning, Godkänn). Kvittot har Ångra. Arkiverade recept visar inte knappen.
**Varför:** Användarens önskemål. Ofta väljer man rätten först och dagen sedan.

### 2026-12-09 – Köksmått på inköpslistan

**Beslut:** Volymer summeras fortfarande i ml, men visas i köksmått: 1 000 ml eller mer som l, 50 ml eller mer som dl, 15 ml eller mer som msk, 5 ml eller mer som tsk, annars krm. Skedmått avrundas till halva (”1 ½ msk”).
**Varför:** Användarens önskemål. ”1 tsk salt” är lättare att förstå än ”5 ml”. Gränsen 50 ml gör att ”0,5 dl” används i stället för ”3 ½ msk”.

### 2026-12-09 – Mål för energi och protein (schemaversion 4)

**Beslut:** Ett mål i programmet kan vara ett intervall (`min`, `max`) och har en giltighetsdag (`fran`). Energi och protein anges i *Inställningar → Mål* som ”från–till”; bara ”från” betyder *minst*, bara ”till” *högst*. Ett första mål gäller sedan programmets start, ett ändrat mål från ändringsdagen – gamla mål ligger kvar för de dagar de gällde. Varje ändring loggas som händelse och syns i veckorapporten. Saknas aktivt program kan ett skapas på samma sida. Appen ändrar aldrig målen själv.
**Varför:** Användarens önskemål: coachen ska kunna jämföra veckan med målen. Intervall passar energi bättre än ett exakt tal, och protein är oftast ett minimum.

### 2026-12-09 – Veckorapportens vecka och jämförelse med målen

**Beslut:** Rapporten gäller en ISO-vecka. Görs den på lördag eller söndag gäller den innevarande vecka, annars förra; veckan kan bytas. Målen och veckans snitt står överst. Snittet räknas **bara på dagar med komplett näring** (minst en måltid, alla bekräftade och med energi); övriga dagar räknas upp med orsak. Protein jämförs bara på dagar där proteinet är känt för alla måltider. Målet som gäller veckans söndag används. Fält som registreras morgonen efter (steg, energi, hunger, mättnad, kostplan) visas som *väntar* i stället för *saknas*. Rapporten skrivs med vanliga mellanslag så att den går lätt att klistra in. Godkänt av användaren.
**Varför:** Ett snitt där okända måltider räknas som 0 skulle se ut som undereating. Söndagens steg kan inte finnas förrän på måndagen.

### 2026-12-09 – Söndagsgenomgångens läge

**Beslut:** Läget (`vecka`, `steg`, `startad`, `klar`) sparas i `meta` under `sondagsflode`. Idag visar **Starta** på söndagsdagen och **Fortsätt** så länge en påbörjad genomgång är högst 6 dagar gammal. Reflektion och frågor sparas per vecka (`rapporttext:<måndag>`). Steg 3 och 4 leder till de vanliga flikarna; en rad överst i Vecka, Handla och Importera leder tillbaka. Godkänt av användaren.
**Varför:** Ingen ny databasversion behövs, och planering och inköp görs i de vyer användaren redan känner.

### 2026-12-09 – Påminnelse om säkerhetskopia

**Beslut:** Idag visar en lugn rad när senaste säkerhetskopian är äldre än 7 dagar eller aldrig tagits.
**Varför:** Söndagsgenomgången tar en kopia varje vecka; raden syns bara när det rytmen brutits.

### 2026-12-09 – Historik som CSV

**Beslut:** En fil med en rad per dag (från första till sista registrerade dagen, luckor som tomma rader) och en fil med kroppsmått. Semikolon, decimalkomma, UTF-8 med BOM och CRLF, så att filerna öppnas rätt i svenska Excel och Google Kalkylark. Text som börjar med `=`, `+`, `-` eller `@` får en apostrof först. Delas som `text/csv` eller laddas ner.
**Varför:** Svenska kalkylprogram tolkar komma som decimaltecken. Tomma celler gör att saknat aldrig blir 0.

### 2026-12-09 – Näring för standardmåltider i veckomenyn

**Beslut:** En veckomeny kan ha listan `standardmaltider` med namn, typ, beskrivning och näring. En standardmåltid som saknas i appen skapas med den näringen; en som redan finns ändras aldrig (din version behålls, och förhandsgranskningen säger det). Saknas näringen helt skapas den utan näring. Standardmåltider utan energi (kcal okänt) markeras **Näring saknas** i veckan, i Idag, i måltidsbladet, i förhandsgranskningen och i *Inställningar → Mat*. AI-instruktionen ber coachen skicka med näringen.
**Varför:** Användarens önskemål. Planerat ska inte se komplett ut när näringen är okänd, och import ska inte skriva över något utan bekräftelse.

### 2026-12-09 – Designfas: tre visuella riktningar (preliminärt)

**Beslut:** Tre riktningar har tagits fram som skisser i `docs/design/`: A – Nordiskt lugn (rekommenderas), B – Klar precision och C – Varm och köksnära. Gemensamt för alla: trendvikten överst på Idag efter registrering, konsekventa markörer för äten, planerad, okänd och tom måltid, ”saknar näring” i dämpad grå i stället för bärnsten, och en rubrik som krymper vid rullning i Vecka. Användaren valde A med Inter – se nästa beslut.
**Varför:** `DESIGNPRINCIPER.md`, avsnitt 10. Skisserna ändrar inga funktioner. Valet styr designsystemet som sedan används i alla vyer.

### 2026-12-09 – Designsystem: riktning A med Inter

**Beslut:** Användaren valde riktning A – Nordiskt lugn, med typsnittet Inter i stället för systemets. Designsystemet ligger i `src/stil/tokens.css` (färger, typskala, avstånd, rundning, rörelse) och `src/stil/stil.css`, och används i alla vyer. Inga funktioner är ändrade.

- **Typsnitt:** Inter (variabelt, SIL Open Font License) följer med appen som en enda fil, ca 80 kB, med latinska tecken plus `≈`, `−`, `→`, `×`, `↑` och `↓`. Ingen hämtning från nätet.
- **Ikoner:** Material Symbols Rounded (Apache 2.0) som inbäddade SVG-banor i `src/komponenter/ikondata.ts`, kontur som standard och fylld för vald flik.
- **Recept:** utan bild visas en liten symbol bredvid namnet så att ingredienserna syns direkt; med bild visas bilden stort överst. Näringen per portion visas som fyra nyckeltal med `≈`.
- **De tre små förslagen:** ”saknar näring” i dämpad grå i stället för bärnsten, en rubrik som krymper när man rullar i Vecka, och knappen **Planera** med text.
- **Markörer för måltider:** fylld punkt = äten, ring = planerad, streckad ring = okänd, streck = inget planerat. Formen bär betydelsen, inte färgen.
- **Färger:** en accent (gran-grön) för knappar och vald flik. Data (trendlinje och vägningar) i blågrått, aldrig grönt eller rött. Bärnsten bara för det som verkligen behöver uppmärksamhet. Ett test (`src/stil/tokens.test.ts`) kontrollerar att färgparen klarar 4,5:1 för text och 3:1 för grafik i både ljust och mörkt läge.
- **Träffytor:** minst 48 × 48 px. Knappar som ser 40 px höga ut har en osynlig träffyta på 48 px.
- **Rörelse:** alla övergångar använder tre tider (150, 220, 320 ms) och stängs av helt med `prefers-reduced-motion`.
- **Appikon och statusfält:** ikonen och startskärmen följer den nya gran-gröna färgen. `theme-color` är `#F4F3EF` i ljust och `#131513` i mörkt läge, samma som bakgrunden. Startskärmen är alltid ljus (`#F4F3EF`), eftersom manifestet bara har en bakgrundsfärg – godkänt av användaren.
- **Inget temaval** i appen. Ljust och mörkt följer telefonen.

**Varför:** `DESIGNPRINCIPER.md`. Inter ger samma utseende på alla telefoner och tydliga siffror med fast bredd. Allt följer med appen, så den fungerar helt offline och utan externa anrop.

### 2026-12-10 – Fas 7: träningsdata som går att analysera (schemaversion 5)

**Beslut:** Varje pass sparar typ, tid i minuter, distans i km, ansträngning 1–5 (intensitet), status och var passet kom ifrån (`kalla`: program, eget eller import). Simning är en egen typ och registreras som **längder × bassäng**; bassängen kommer ihåg senaste värdet (standard 25 m) och distansen räknas fram och sparas också i km, så att alla typer har samma distanskolumn. Fysiska tester får en fast typ (armhävningar, uppresningar 30 s, planka, promenad 2 km, simning 100 m, annat) så att samma test kan följas över tid. Schemaversion 5 med migrering och test. Ny CSV-fil `stadig-traning-<datum>.csv` med en rad per pass.
**Varför:** Användaren vill kunna analysera träningen senare. Längder × bassäng är så man räknar i en simhall, och en gemensam distanskolumn gör analysen enkel. Saknat är `null`, aldrig 0.

### 2026-12-10 – Stegmålet höjs bara efter godkännande

**Beslut:** När stegmålet har nåtts minst 10 av de senaste 14 dagarna föreslår appen +500 steg (högst 15 000). Målet ska ha gällt hela perioden, och dagar utan registrerade steg räknas varken som nådda eller missade. **Höj** sparar ett nytt mål från i dag (gamla veckor behåller sitt mål) och loggas som händelse. **Inte nu** pausar förslaget i 14 dagar. Stegmålet kan också ändras för hand under *Inställningar → Mål*.
**Varför:** Användarens önskemål: gradvis höjning, men aldrig automatiskt. Appen ändrar aldrig mål eller träningsbelastning själv.

### 2026-12-10 – Försiktig progression av träningspass

**Beslut:** När de tre senaste genomförda passen från samma passmall (efter senaste beslutet) alla haft ansträngning 3 eller lägre föreslås en liten ökning: +1 repetition per övning, +5 sekunder för hållövningar, eller +5 minuter för pass utan övningar (promenad, kondition, simning; högst 90 min). Förslaget sparas bara vid **Godkänn** – då ändras passmallen och kommande planerade pass, och det loggas som händelse. **Inte nu** gör att nya pass måste genomföras innan nästa förslag.
**Varför:** Brief och regler: progression ska vara försiktig och användaren bestämmer. Simning ökas med tid i stället för de planerade ”+2 längder”, eftersom passmallen bara har tid – längderna registreras först efter passet.

### 2026-12-10 – Planerade pass läggs ut en gång per vecka

**Beslut:** Träningsprogrammets pass läggs ut som planerade pass för innevarande och nästa vecka, en gång per program och vecka (minns i meta `passUtlagda:<måndag>`). Ett pass som flyttats eller tagits bort kommer därför inte tillbaka. Ändras en passmall läggs kommande planerade pass ut på nytt.
**Varför:** Ett planerat pass är en riktig post som kan flyttas, markeras och tas bort, och historiken ska inte skrivas om.

### 2026-12-10 – Vanor och gårdagens pass i morgonregistreringen

**Beslut:** Morgonregistreringen frågar om i går: varje aktiv vana som Ja/Nej, och ”Blev passet av i går?” för planerade pass som inte är markerade. Obesvarat är okänt. Högst 5 aktiva vanor. En vana som avslutas arkiveras (historiken finns kvar); en vana som tas bort samma dag som den skapades raderas. Vanor visas som ”5 av 7 dagar” med sju punkter, utan färgvärdering.
**Varför:** Samma rytm som steg, energi och kostplan, som också gäller i går. Allt sparas i ett steg och kan ångras.

### 2026-12-10 – Ångra med sammansatt nyckel

**Beslut:** En ändring (`Andring`) kan ha en sammansatt nyckel (`[datum, vanaId]`) så att vanregistreringar kan ångras på samma sätt som måltider och pass.
**Varför:** Tabellen `vanregistrering` har nyckeln `[datum+vanaId]`.

### 2026-12-10 – Fas 7b: bättre intagsdata (schemaversion 6)

**Beslut:** Nya tabeller `extra` (snacks, efterrätt, dryck, annat och alkohol) och `dagstagg` (markerade dagar), och nya fält: portionsstorlek på måltider, låsta värden på egna måltider, betyg på tillagningar och koppling på vanor. Schemaversion 6 med migrering och test. Allt nytt kan ångras.
**Varför:** `docs/INSIKTER.md` avsnitt 2: intaget ska komma närmare sanningen utan vägning, så att fas 7c kan räkna på dagar som går att lita på.

### 2026-12-10 – Komplett dag

**Beslut:** Intaget är komplett när frukost, lunch och middag finns och alla dagens måltider (även mellanmål) är bekräftade med näring, eller markerade *åts inte*, som räknas som känt: 0 kcal. En dag är **komplett** när intaget är komplett och vikten finns, **delvis** när något saknas och **bortraknad** när den har en markering som räknas bort. Veckorapporten och CSV:n använder samma definition. Markerade dagar som räknas bort ingår inte i veckans snitt mot målen.
**Varför:** Tidigare räknades en dag med bara middag som komplett, vilket ger för lågt intag i analysen. ”Åts inte” är ett känt värde, inte ett saknat.

### 2026-12-10 – Extra och alkohol

**Beslut:** + Extra är kategori och storlek (litet 150, mellan 300, stort 500 kcal). Storleken sparar direkt, så det blir högst tre tryck. + Alkohol är ett tryck per dryck: öl 33 cl 140 kcal och 1,1 standardglas, öl 50 cl 215 och 1,6, vin 15 cl 120 och 1,2, drink 180 och 1,0, sprit 4 cl 95 och 1,0 (ett standardglas = 12 g alkohol). kcal och standardglas sparas på posten, så ändrade inställningar skriver aldrig om historiken. Allt räknas som uppskattat. Extra och alkohol ingår i energin men aldrig i proteinet. Alkohol visas på båda sätten: ”4 drycker (≈ 5 standardglas) ≈ 620 kcal”.
**Varför:** Snacks och alkohol är de vanligaste luckorna i intaget. Användaren valde att visa både antal drycker och standardglas.

### 2026-12-10 – Mina måltider: ”Från i dag” eller ”Även bakåt”

**Beslut:** Standardmåltider heter *Mina måltider* i gränssnittet och visas först i valet. Får en egen måltid nya kcal eller protein, och den redan använts, frågar appen varje gång: *Från i dag* låser de gamla värdena på tidigare måltider, *Även bakåt* rättar alla. Portionsstorleken (¾, 1, 1¼, 1½) minns per recept och egen måltid.
**Varför:** Användarens val. En ändrad måltid ska inte skriva om historiken, men en felräkning ska kunna rättas.

### 2026-12-10 – Markerade dagar

**Beslut:** Sjuk, resa, fest, hård träning, dålig sömn, salt mat och annat. Sätts med ett tryck i morgonregistreringen (för i går), i Vecka och på Idag. Markeringar av samma typ som ligger intill slås ihop till en period. Sjuk och resa räknas bort från analysen som standard, och det kan ändras under *Inställningar → Mat*.
**Varför:** Dagar som avviker ska kunna sorteras bort i insikterna utan att historiken försvinner.

### 2026-12-10 – Alkoholfri vana kopplad till registreringen

**Beslut:** En vana kan räknas från alkoholregistreringen (förvalt på om namnet innehåller ”alkohol”). Registreras alkohol en dag får vanan Nej i samma ändring. Tas all alkohol bort den dagen tas Nej bort. Ett eget Nej rörs aldrig annars, och utan alkohol frågas vanan som vanligt.
**Varför:** Appen kan inte veta att en dag var alkoholfri bara för att inget registrerades. Saknat är okänt.

### 2026-12-10 – Rester som lunch, betyg, dela lista och midja

**Beslut:** Veckomallen får *Rester hemifrån* per veckodag, aldrig samma dag som matsal. När en tillagning planeras föreslås middag samma dag och sedan lunch eller middag inom kylhållbarheten. Efter lagning frågar appen ”Hur blev den?” (1–5, går att hoppa över). Receptets betyg blir det senaste, och anteckningen läggs till med datum. Dagen efter visar Idag ”Hur smakade … i går?”. Inköpslistan kan delas som ren text, eller kopieras om delning inte går. Midjemåttet föreslås i söndagsgenomgången när senaste mått eller ”Hoppa över” är minst 13 dagar gammalt.
**Varför:** `docs/INSIKTER.md` avsnitt 2. Små steg som ger bättre data utan extra arbete.

### 2026-12-10 – Näring i AI-instruktionen per ingrediens

**Beslut:** AI-coachen räknar näringen per ingrediens från Livsmedelsverkets livsmedelsdatabas (eller Matvaretabellen), med rå vikt, och anger källan i `kalla`. Rimlighetskontrollen (±15 %) finns kvar.
**Varför:** En uppskattning av hela rätten blir ofta fel. Med uppslag per ingrediens går värdet att kontrollera.

### 2026-12-10 – Fas 7b: öppna frågor besvarade

**Beslut:** Användaren behåller alla tre som de är:
1. Markerade dagar som räknas bort (sjuk och resa som standard) ingår inte i veckans snitt mot målen. Rapporten visar vilka dagar det gäller.
2. På tillagningssidan ersätter Ångra för betyget Ångra för ”Markerad som lagad”. Det är godtagbart.
3. När en vana som redan finns kopplas till alkoholregistreringen får äldre dagar med registrerad alkohol Nej direkt.

**Varför:** Användaren bekräftade alla tre efter fas 7b.

### 2026-12-10 – Fas 7c: insikter

**Beslut:** Insikter är första fliken under Utveckling och öppnas direkt. Trendkortet på Idag länkar fortfarande till fliken Vikt. Formler och konstanter står i `docs/INSIKTER-ALGORITMER.md`.
**Varför:** Användarens val. Idag ska inte ändras i fas 7c.

### 2026-12-10 – Programtyp och kön

**Beslut:** Program får typ (viktnedgång, stabilisering, annat). Migreringen ger befintliga huvudprogram typen viktnedgång, eftersom det är appens första användning, och typen kan ändras under *Inställningar → Mål*. Kön läggs till i profilen, frivilligt, och används bara för förbränningens startvärde (Mifflin–St Jeor). Utan kön, ålder eller längd visas förbränningen först när datan räcker.
**Varför:** Användarens val. Insikterna behöver veta vad programmet är till för.

### 2026-12-10 – Takt och dess intervall

**Beslut:** Takten är lutningen på trendvikten de senaste 21 dagarna (minst 10 vägningar under minst 14 dagar). Intervallet räknas från de råa vägningarnas spridning, inte från trendvärdena.
**Varför:** Trendvärden hänger ihop med varandra, så deras spridning ger ett för smalt intervall och för säkra slutsatser.

### 2026-12-10 – Platå, delmål och ”för långsam”

**Beslut:** Platå när taktintervallet har innehållit 0 i minst 7 dagar i följd (och datan är god). Delmål i prognosen är nästa hela 5 kg mot målvikten. ”För långsam” takt för ett förslag om intag är under 0,25 % av kroppsvikten per vecka i 3 veckor.
**Varför:** Användarens val och justering av första planen (platå efter 7 dagar i stället för 21).

### 2026-12-10 – Följsamhet i procent

**Beslut:** Följsamheten är den egna registreringen: ja = 1, delvis = ½, nej = 0. Finns färre än 7 svar på 14 dagar används andelen kompletta dagar som inte låg över energimålet.
**Varför:** Den egna bedömningen är bäst, men det ska gå att räkna även när den saknas.

### 2026-12-10 – Förslag: när, hur och vilka svar

**Beslut:** Nya förslag skapas bara i söndagsgenomgången, så att de kommer högst en gång i veckan (och högst ett var 14:e dag). Ändringsförslag har Godkänn / Avböj / Påminn nästa vecka. Tips som inte ändrar något (datakvalitet, följsamhet, aktivitet) har i stället **Uppfattat** / Påminn nästa vecka – avvikelse från INSIKTER, där alla har Godkänn. Golvet för energimålet är 1 500 kcal som förval och kan ändras. Proteinmålet ändras aldrig.
**Varför:** ”Godkänn” låter som att något ändras, men tips ändrar inget. En gång i veckan ger lugn och tid att se effekten.

### 2026-12-10 – Stabilisering trappas upp

**Beslut:** När målvikten nås föreslås ett nytt stabiliseringsprogram. Energin höjs +150 kcal per vecka i högst 4 steg mot förbränningen, sparat som energimål med kommande datum. De första 14 dagarna räknas bort i bandkontrollen. Ändras energimålet för hand tas de kommande stegen bort, och formuläret säger det.
**Varför:** Användarens justering: vikten stiger av vätska när kolhydraterna ökar, och en stegvis ökning är lättare att följa.

### 2026-12-10 – Insikter som byggs upp

**Beslut:** När datan inte räcker visar Insikter vad som samlas in, med framsteg och ungefär när varje insikt blir tillgänglig. Tiden räknas från hur ofta det registrerats de senaste 14 dagarna. Utan registreringar står det ”när vikt registreras”.
**Varför:** Användarens justering. Fliken ska kännas meningsfull redan i början.

### 2026-12-10 – Tydligare uppdatering

**Beslut:** Uppdatera visar ”Uppdaterar …” och laddar om appen (efter 10 sekunder även om service workern inte gör det). Versionen före sparas i `localStorage`, så att appen efter omstarten kan säga ”Stadig är uppdaterad till version X” med *Vad är nytt*, eller att ingen ny version aktiverades. Senare döljer bannern bara tills appen startas nästa gång. Under *Inställningar → Om appen* finns alltid Uppdatera nu eller Sök efter uppdatering. Versionen höjs och en nyhetspost skrivs vid varje fas eller justering.
**Varför:** Användarens justering. Det ska gå att se att en uppdatering faktiskt blev av.

### 2026-12-10 – Platån räknas på de enskilda vägningarna

**Beslut:** Platån räknas på regression över de enskilda vägningarna, med skydd mot enstaka avvikande vägningar (de som ligger mer än 3 × robust spridning från linjen, minst 0,5 kg, tas bort). Det prövas med ett 95-procentigt intervall om takten går att skilja från noll. Kravet på 7 dagar i följd finns kvar. Takten som visas och förslagen bygger fortfarande på trendvikten.
**Varför:** Användaren tyckte att 5 veckor var för sent. Nu syns platån efter cirka 3 veckor i testscenariot (förut cirka 6). Med 80 % fladdrade platån på helt stilla vikt, eftersom intervallet då utesluter noll ungefär var fjärde dag.

### 2026-12-10 – Uppfattat på tips bekräftat

**Beslut:** Tips som inte ändrar något (datakvalitet, följsamhet, aktivitet) behåller Uppfattat / Påminn nästa vecka.
**Varför:** Användaren bekräftade avvikelsen från INSIKTER efter fas 7c.


### 2026-12-11 – Designrunda 2: samma byggstenar i alla vyer

**Beslut:** Alla vyer byggs av samma byggstenar: huvudbudskap (stort tal bara där det finns ett verkligt nyckeltal), nyckeltalsrad, mätare, avsnitt, rader med pil och ikonruta, och bottenark för val och formulär. Status är text med ikon i stället för chips. Pillerform bara för det som går att trycka på. Knapphierarkin har tre nivåer: fylld huvudknapp (högst en per vy), tonad sekundär och text. Konturknappen tas bort och grundknappen blir tonad. Alla textknappar ser likadana ut, utan understrykning. Reglerna står i `docs/DESIGNPRINCIPER.md`, avsnitt 11, och skärmdumpar av resultatet i `docs/design/runda2/byggt/`.
**Varför:** Användarens godkännande av den reviderade designrunda 2. Vyerna hade vuxit funktion för funktion och såg olika ut för samma sak. Med samma delar överallt blir det viktiga lättare att hitta, och nya funktioner får en färdig form.

### 2026-12-11 – Designrunda 2: rättningar och svar

**Beslut:**
- Vecka: **+ Planera** är vyns enda fyllda knapp. Dagrubrikerna har en diskret plusknapp (48 dp) som öppnar + Lägg till. Arket har också **Laga**. Veckoremsan visar kcal bara för dagar som varit och i dag.
- Förslagskortet (Insikter, söndagen, Aktivitet) är neutralt med ikon. Accentfärgen bara på knappen.
- Handla: **Lägg till vara** syns alltid som flytande knapp nere till höger. Avbockade varor glider ner till I korgen med Ångra. Rätternas namn under varorna visas bara när det väljs i menyn ⋮.
- Säkerhetskopian är en vanlig rad i Inställningar och flyttar upp överst i varningsfärg efter 7 dagar utan kopia.
- Vanor har inget stort tal. Fyraveckorsrutnätet ligger i detaljvyn för varje vana.
- Morgonregistreringen, måltidsbladet och kokläget följer samma byggstenar.
**Varför:** Användarens svar och rättningar till det reviderade förslaget.

### 2026-12-11 – Nya sammanfattningar som rena funktioner

**Beslut:** Talen som byggstenarna visar och som inte fanns förut räknas i rena funktioner med tester: veckoremsan och veckosnittet (`plan/veckoremsa.ts`), planerade huvudmåltider (`sondag/flode.ts`), Handlas rad (`handlaforlopp` i `plan/inkopslista.ts`), Vikts vecka för vecka (`veckotabell` i `lib/vikt.ts`), mätarna för det som samlas in (`insikter/insamling.ts`) och påminnelsernas rubrik (`paminnelsedelar`). Inget av dem är en ny värdering.
**Varför:** Regeln att all beräkning ska vara testade rena funktioner.

### 2026-12-11 – Ett förslag i taget i Aktivitet

**Beslut:** Utveckling → Aktivitet visar ett förslag i taget, som Insikter. Förslaget om stegmålet kommer först, sedan förslagen om träningsprogrammet i programmets ordning. Under kortet står hur många förslag som väntar. Nästa visas när det första är godkänt eller fått Inte nu. Ordningen räknas i `forslagITur` (`traning/forslag.ts`).
**Varför:** Användarens svar på den öppna frågan efter designrunda 2. Två förslag samtidigt gav två fyllda knappar i samma vy, vilket bryter knapphierarkin.

### 2026-12-14 – Receptets källa och näringens källa är två fält

**Beslut:** `kalla` är receptets källa (webbplats, bok, ”AI-coach”, ”Egen”). Ny `naringskalla` säger var näringsvärdena kommer ifrån. Nya fält också för `upphovsperson`, `receptUrl` och `anpassning`. Schemaversion 8 delar gamla källtexter: ”X, näring från Y” blir källa X och näringskälla Y; ”Näring från Y” eller bara en näringsdatabas blir bara näringskälla; allt annat stannar som källa. Bara ”AI-coach” blir källa ”AI-coach” och näringskällan okänd (`null`). Samma migrering gäller äldre säkerhetskopior.
**Varför:** Fältet blandade två saker. Användarens svar om ”AI-coach”: uppskattad näring har ingen egen källa.

### 2026-12-14 – Länken till originalet öppnas bara vid tryck

**Beslut:** `receptUrl` sparas bara om den börjar med `http://` eller `https://`, annars varning och `null`. Länken visas som **Originalet ↗** och öppnas i webbläsaren när användaren trycker. Appen hämtar aldrig något från adressen, inte heller bilder.
**Varför:** Regeln om inga externa nätverksanrop under körning. Att användaren själv öppnar en länk är inget anrop från appen.

### 2026-12-14 – Kategori är en fast lista med gratäng

**Beslut:** `kategori` är valfri och tar ett av tio värden: pasta, gryta, gratang, ugnsratt, soppa, sallad, tacos, pizza, frukost, ovrigt. Importen tar emot namnen, gemener, utan å/ä/ö och några synonymer. Okänt värde ger en varning och räknas som saknat. Utan kategori räknas symbolen fram som förut. Gratäng ritas med ugnsrättens symbol tills designrunda 4.
**Varför:** Användarens svar. En fast lista ger samma grupper i filter och symboler; gratäng är vanligt nog att få ett eget namn.

### 2026-12-14 – Bildfilsstandard varnar men stoppar inte

**Beslut:** `bildfil` ska bestå av a–z, 0–9 och bindestreck och sluta på `.jpg`, `.png` eller `.webp`, och vara unik. Avvikelser, dubbletter och en ändelse som inte stämmer med filens typ ger varningar med förslag, men receptet och bilden importeras ändå. Lägg till bilder matchar först mot `bildfil`, sedan mot receptnamnet. Detaljer i `docs/BILDER.md`.
**Varför:** Användarens krav. Ett felstavat filnamn ska inte kosta ett helt recept.

### 2026-12-14 – Näringsstatus och provlagat

**Beslut:** Ny `naringsstatus`: uppskattat (förval), beräknat eller kontrollerat. Importen tar emot alla tre. AI-instruktionen säger: ”Sätt aldrig kontrollerat på eget initiativ, bara när jag har granskat receptet och sagt att det är kontrollerat.” Näringen visas alltid med ≈ oavsett status. ”Provlagat” sparas inte utan räknas fram ur lagade tillagningar och visas med antal. Båda går att filtrera på.
**Varför:** Användarens svar. Om coachen själv får kalla sitt arbete kontrollerat betyder ordet ingenting. Instruktionen skrivs i jag-form utan namn eftersom repot är publikt.

### 2026-12-14 – Ersätt vid import

**Beslut:** Ett recept som ersätts behåller id (och därmed bilden), betyg, favorit och anteckningar, och `bildfil`, `bildkalla` och `kategori` om importen saknar dem. Planerade tillagningar som inte är lagade får de nya värdena, och förhandsgranskningen säger hur många tillagningar och måltider det gäller. Lagade tillagningar, ätna måltider och dagloggar ändras aldrig. Varje ersatt recept loggas som en egen händelse som syns i veckorapporten.
**Varför:** Användarens krav och tillägg vid godkännandet. Historiken ska gå att lita på, och det man själv lagt till ska inte försvinna för att coachen skickar en ny version.

### 2026-12-14 – Dagslogg dokumenteras, importeras inte fullt ut

**Beslut:** `IMPORTFORMAT.md` visar ett fullständigt dagsloggexempel men säger ärligt att bara vikt och steg importeras i dag. Övriga fält ignoreras och listas.
**Varför:** Användarens svar. Fullständig dagsloggimport är inte efterfrågad före receptimporten.

### 2026-12-14 – JSON-schema för importformatet, ajv bara i tester

**Beslut:** `docs/import-schema.json` (JSON Schema 2020-12) beskriver kuvertet och alla typer och är striktare än appen: okända fält är fel i schemat men ignoreras och listas av appen. Ett test med `ajv` (bara utvecklingsberoende) kontrollerar att schemat är giltigt, att alla exempel i dokumentationen följer det och att fälten stämmer med koden. Appen själv validerar som förut, utan ajv.
**Varför:** AI-coachen kan kontrollera sin fil mot schemat innan den skickas, och testet hindrar att dokumentation och kod glider isär. Appen blir inte större.

### 2026-12-14 – Måttenheter oförändrade

**Beslut:** Ingen ändring i enheterna. Inköpslistan slår ihop vikt med vikt och volym med volym, men räknar aldrig om mellan styck, vikt och volym. Det dokumenteras i `IMPORTFORMAT.md` och `DATAMODELL.md`.
**Varför:** Inget saknades för receptimporten. Omräkning kräver värden per vara som appen inte har.

### 2026-12-14 – Designrunda 4, del 1: grunden och datavyerna

**Beslut:** Grunden från designrunda 4 byggs (Bricolage Grotesque och Inter som filer i appen, typskala i sju steg, ny palett, 28 px rundning, mjuk skugga i ljust läge, Rutnät och Rundmätare, tal som glider och kort vibration). Idag, registreringen, Vecka, Handla och Utveckling får det nya utseendet. Matvyerna byggs i del 2. Version 0.10.0.
Sex ändringar mot skisserna, enligt användaren:
1. På Idag står uppgifterna med tid (påminnelserna från planen) direkt under översta rutan. Betygsfrågan står under rutnätet.
2. Trendvikten är 60 px på Idag, 80 px på Vikt och för takten i Insikter. Energi-rutan behåller rundmätaren, och proteinet har lika stort tal som kcal (20 px).
3. Spara i morgonregistreringen ska gå att nå med tangentbordet uppe: `interactive-widget=resizes-content` för hela appen, och nedre menyn och flytknappar göms medan tangentbordet är uppe.
4. Veckoremsan visar kcal bara för dagar som har varit och för i dag.
5. Handla är tätare än skissen, och Lägg till vara täcker aldrig sista raden.
6. Förbränningen avrundas till närmaste 50 kcal överallt där den visas (bara visningen, inte beräkningen).
Stegförslagets **Höj** är sekundär på Idag, så att vyn har högst en fylld knapp. Avsnittet *Aktivitet* och det nedre trendkortet på Idag tas bort, eftersom rutnätet visar samma sak.
**Varför:** Konceptet godkändes i designrunda 4. Ändringarna kommer från användarens granskning av skisserna. Avrundningen till 50 kcal visar att förbränningen är en uppskattning och inte ett exakt tal.

### 2026-12-14 – Designrunda 4, del 2: matvyerna

**Beslut:** Receptbläddringen, filterarket, receptet och kokläget byggs enligt designrunda 4, med användarens ändringar. Strukturen och funktionerna är desamma. Version 0.11.0.
Receptbläddringen har, uppifrån och ned:
- sökfältet och knappen **Filter**, som visar antalet valda filter
- en rad med fyra genvägar
- valda filter som chips med × och **Rensa**
- Favoriter som högst två bildkort i en rad, sedan **Visa alla favoriter**. Avsnittet döljs utan favoriter.
- Kategorier som cirklar i ett rutnät med fyra kolumner, bara de som har recept. Inget behöver svepas.
- Alla recept som rader med `≈ kcal · ≈ protein · tid · ★ betyg`.

Med sökning eller filter visas bara träffarna.

**Varför:** Användarens krav. Fyra kolumner gör att alla kategorier syns på en gång. Två favoritkort är en rad, och resten nås med ett tryck.

### 2026-12-14 – Genvägarna slår på befintliga filter

**Beslut:** Genvägarna lägger inte till några egna regler, de slår bara på filter som redan finns. Ett tryck slår på filtret, nästa tryck slår av det. Ett valt filter visas som chip med × under raden.
- **Snabbt** = högst 30 minuters total tid.
- **Proteinrikt** = minst 40 g protein per portion. Valet fanns redan i proteinfiltret.
- **Meal prep** = taggen Meal prep.
- **Helgmat** = taggen Helg.

Det gamla filtret *Snabbt* (30 minuter eller taggen snabbt) tas bort. Nu gäller bara tiden.

En vald genväg har ingen bock, eftersom den gör raden bredare än skärmen. Valet syns i stället med accentfärg, kant i accentfärg, fetare text och chipet under raden.

**Varför:** Användarens krav. Ett filter som syns som chip går alltid att förstå och ta bort. Med samma regel överallt kan *Snabbt* inte betyda olika saker i genvägen och i filterarket.

### 2026-12-14 – Fast tagglista

**Beslut:** Taggarna är **Vardag, Helg, Meal prep och Frysvänligt**, stavade exakt så och med stor första bokstav (`TAGGLISTA` i `src/recept/taggar.ts`).
- **Frysvänligt** står kvar eftersom *Frysvänlig* på receptet räknas fram ur taggen. Det finns inget eget fält.
- **Lågkolhydrat och Keto** tas bort ur förslagen, eftersom kolhydratfiltret täcker dem. Det ersätter beslutet från designrunda 3 om att föreslå dem.
- Kategorin skrivs i `kategori`, inte som tagg. Snabbt och Proteinrikt räknas fram och ska inte heller vara taggar.
- Importen varnar för taggar utanför listan men importerar receptet ändå. Egna taggar går fortfarande att använda.
- Taggarna sparas med gemener som förut, så inga recept behöver ändras. De visas med listans stavning.

Listan står i `AI-INSTRUKTION.md`, `IMPORTFORMAT.md` och schemat.

**Varför:** Användarens svar. Med en kort, fast lista blir genvägarna och filtren pålitliga. En varning i stället för stopp gör att ett recept aldrig går förlorat för en tagg.

### 2026-12-14 – Filterarket: mindre använda filter under Mer

**Beslut:** Filterarket visar sortering, kategori (flera går att välja), tid, protein, kcal och betyg. Raden **Taggar** byter arket mot ett taggark. **Mer** är hopfällt från början och har näringsstatus, provlagade, kolhydrater, bild och arkiverade. Raden visar hur många val som är gjorda där inne, så att ett dolt val ändå syns. Arkets enda fyllda knapp är **Visa N recept**.
**Varför:** Användarens krav. De vanligaste filtren syns direkt, och arket blir kortare.

### 2026-12-14 – Illustrationer i stället för symboler

**Beslut:** Recept utan foto visar kategorins illustration på kategorins bakgrund: i listan, på favoritkorten, i kategoricirklarna, i filterarket, på receptet, i kokläget och på Laga-raden i Vecka. **Gratäng** får en egen illustration i samma stil, en form med handtag och gratinerad yta. Den ersätter ugnsrättens symbol för gratäng. Frukost får aprikos-bakgrund som i skisserna.
**Varför:** Användarens krav. Samma bild för samma kategori överallt gör recepten lätta att känna igen.

### 2026-12-14 – Receptets sidhuvud och knapprad

**Beslut:**
- **Med foto** visas bilden i 4:3 i full bredd. **Utan foto** visas ett sidhuvud som är ungefär hälften så högt (8:3), med illustrationen.
- Tillbaka, favorit och meny ligger på bilden i runda plattor med 48 dp träffyta.
- Under namnet står bara: författare och källa med **Originalet ↗**, betyg, Frysvänlig och tid.
- Provlagat, Anpassat, kategori och taggar flyttas överst i **Bra att veta**.
- **Planera** och **Börja laga** ligger i en knapprad längst ner som alltid syns. Sidan har plats under sista innehållet, så att raden aldrig täcker något.

**Varför:** Användarens krav. Det man behöver för att välja och börja laga syns direkt. Resten finns ett tryck bort.

### 2026-12-14 – Foton dämpas lätt i mörkt läge

**Beslut:** Foton dämpas med `brightness(0.94)` i mörkt läge, utan sänkt mättnad. Illustrationerna dämpas inte, eftersom deras mörka toner redan är anpassade. Värdet är ett startvärde som justeras när användaren har testat med riktiga foton.
**Varför:** Användarens krav. Maten ska se god ut även i mörkt läge. Den tidigare dämpningen (0,86 och lägre mättnad) gjorde fotona grå.

### 2026-12-14 – Målvikt länkar till inställningen

**Beslut:** Rutan Målvikt under Vikt står kvar när inget mål är satt (*inget mål satt*), och dess rubrik är en länk till Inställningar → Mål, som öppnar valet av målvikt direkt. Finns inget aktivt program öppnas sidan Mål.
**Varför:** Användarens krav från del 1. Den som saknar mål hittar dit med ett tryck.

### 2026-12-15 – Fas 8a: varje migreringssteg rör bara sin versions tabeller (K1)

**Beslut:** När databasen uppgraderas läser och skriver varje steg bara tabellerna i *sin* versions schema, och skriver bara om tabeller som steget ändrat. Ett test (`src/db/uppgradering.test.ts`) öppnar en databas från varje äldre version direkt med det senaste schemat och kontrollerar datan. Varje tabell har påhittade poster i `src/test/fiktivaTabeller.ts`; saknas de för en ny tabell blir testet rött. Testet följer med alla framtida versioner.
**Varför:** En databas som hoppade över en version kunde inte öppnas alls (appen startade inte). Felet syntes inte, eftersom testerna bara uppgraderade en version åt gången.

### 2026-12-15 – Fas 8a: räddningsknapp på felskärmen (B1)

**Beslut:** Kan databasen inte öppnas visar felskärmen knappen **Spara en kopia av min data**. Den läser databasen direkt med IndexedDB, utan appens schema, och tar den senaste ögonblicksbilden om databasen inte går att läsa. Kopian är en vanlig säkerhetskopia som kan återställas. Den tekniska feltexten ligger i en hopfälld ruta som går att kopiera.
**Varför:** Användaren ska aldrig stå utan väg att rädda sin data, även om ett fel i appen hindrar den från att starta.

### 2026-12-15 – Fas 8a: förslag räknas om när de godkänns (B3)

**Beslut:** Ett förslag räknas om mot programmets *nuvarande* energimål och golv när det godkänns. Sänkning och höjning lägger samma ändring på dagens mål, aldrig under golvet; stabiliseringen räknas om från dagens mål och från i dag. Kvittot säger om förslaget räknades om. Blir ändringen mindre än 50 kcal ändras inget, och förslaget markeras inaktuellt.
**Varför:** Ett förslag som legat ett tag byggde på ett mål som kan ha ändrats. Appen ändrar ändå aldrig målet utan att användaren godkänner.

### 2026-12-15 – Fas 8a: golvet för energimålet är lägst 1 500 kcal (B4)

**Beslut:** Golvet för förslagens energimål kan inte sättas under 1 500 kcal, samma som förvalet. Ett sparat golv under 1 500 läses som 1 500.
**Varför:** Användarens beslut. Ett golv på 800 kcal gick att spara, och appen ska inte kunna föreslå så låga mål.

### 2026-12-15 – Fas 8a: all näring från måltider visas med ≈ (S3)

**Beslut:** All näring från måltider – kcal och protein för en måltid, en dag, en summa eller ett snitt – visas med ≈, i veckoremsan, veckorapporten, Idag och Insikter. Mål, vikt och steg visas utan ≈ (steg bara när de är uppskattade). Förklaringen ”≈ planerade kcal” i remsan tas bort; planerat syns på ringarna. Förtydligar beslutet från 2026-12-14 om ≈ på receptnäring.
**Varför:** Användarens beslut. All näring från recept är en uppskattning, och samma regel överallt är lättare att lita på.

### 2026-12-15 – Fas 8a: vikt 30–300 kg, både i import och registrering (S8)

**Beslut:** En vikt under 30 eller över 300 kg stoppar raden vid import (radformat och JSON). Morgonregistreringen har samma gräns. Gränsen finns på ett ställe (`VIKTINTERVALL` i `src/lib/radformat.ts`) och i `docs/import-schema.json`, och ett test kontrollerar att de stämmer. Ersätter 25–350 kg från fas 3.
**Varför:** Användarens beslut. En orimlig vikt (till exempel 800 kg) är nästan alltid ett skrivfel och skulle förstöra trendvikten.

### 2026-12-15 – Fas 8a: inköpslistan avrundar först och väljer enhet sedan (S9)

**Beslut:** Mängden avrundas först och enheten väljs sedan: 999,6 g blir 1 kg och 999,6 ml 1 l. kg och l visas med upp till två decimaler (”1,25 l”). Styck avrundas uppåt till närmaste halva (⅓ st → ½ st).
**Varför:** ”1 000 g” och ”1,3 l” för 1 250 ml såg konstigt ut. Styck avrundas uppåt så att listan aldrig visar mindre än det som behövs.

### 2026-12-15 – Fas 8a: ögonblicksbilder städas efter 30 dagar (S15)

**Beslut:** En ögonblicksbild markeras klar när uppgraderingen eller återställningen lyckats och tas bort 30 dagar senare, när appen startar. Den senaste sparas alltid. En bild från en uppgradering som inte blev klar tas aldrig bort automatiskt. Bilderna visas under *Inställningar → Lagring*. De nya fälten saknar index, så ingen schemaändring behövs.
**Varför:** Varje bild innehåller alla receptbilder och tog flera MB. Den senaste behövs om något går fel, de gamla gör det inte.

### 2026-12-15 – Fas 8a: säkerhetskopia utan bilder (S16)

**Beslut:** Användaren väljer **Med bilder** (förvalt) eller **Utan bilder** och ser storleken för båda innan kopian delas. En kopia utan bilder märks `"bilder": false`; filformatet är fortfarande version 1. Återställs den behålls appens bilder för de recept som finns i kopian, och förhandsgranskningen säger det.
**Varför:** Kopian växer med bilderna (6 MB med 60 bilder). En liten kopia går att mejla och dela snabbt, och bilderna finns kvar i telefonen.

### 2026-12-15 – Fas 8a: smala skärmar och stor text (S10–S12)

**Beslut:** Menyns etiketter krymper med skärmbredden (högst normal storlek), så att ”Recept” och ”Utveckling” inte går ihop. Veckoremsans dagar är minst 48 px breda: mindre mellanrum, och på skärmar under 412 px går kortet nästan ut till kanten. ≈ står ovanför talet i remsan.
**Varför:** Granskningen fann att flikarna krockade och att dagarna var smalare än 48 px på 360 px skärm.

### 2026-12-17 – Utvecklingsuppdraget: ordning och avgränsning

**Beslut:** Utvecklingsuppdraget (`docs/UTVECKLINGSUPPDRAG.md`) genomförs etapp för etapp, en session och en PR per etapp. E1–E4 och K2 är fel som rättas nu. K2 (mängder i kokläget) görs i E3 tillsammans med portionerna. P2 (fördela samma sats) skjuts upp och står under *Senare* i `FASER.md`. Beslut om navigation och design tas före E5.
**Varför:** Ägarens beslut efter nulägesbilden. P2 behövs inte för att P1 och P3 ska bli rätt, och det kräver ett nytt fält på tillagningen.

### 2026-12-17 – E1: säkerhetskopian kontrolleras innan något skrivs (S1)

**Beslut:** En säkerhetskopia kontrolleras mot filens eget schema före migreringen, mot appens schema efter och en gång till i skrivfunktionen. Den stoppas, med tabellens namn, när en tabell saknas (en tom lista är giltig), när en post saknar nyckel eller två poster har samma nyckel, och när en portion, måltid eller tillagning pekar på en tillagning, portion eller ett recept som saknas. Andra trasiga referenser ger bara en varning. Vid stopp skrivs ingenting, inte ens en ögonblicksbild. Förhandsgranskningen visar antal *nu → i kopian* och vad som försvinner. Ingen schemaändring.
**Varför:** En kopia utan recepttabellen tömde alla recept. Bara de referenser som appens egna skrivvägar alltid håller ihop får stoppa, så att en giltig äldre kopia aldrig låses ute. Appens exporter har alltid haft med alla tabeller.

### 2026-12-17 – E1: ögonblicksbilder kan sparas som säkerhetskopia (S1)

**Beslut:** Under *Inställningar → Lagring* har varje ögonblicksbild *Spara som säkerhetskopia*. Filen heter `stadig-ogonblicksbild-<datum>.backup.txt`, behåller bildens databasversion och går igenom samma kontroll som en återställning innan den delas eller laddas ner. *Senaste säkerhetskopia* ändras inte, eftersom datan är äldre än appens.
**Varför:** En sparad intern kopia ska gå att få ut även när appen startar, inte bara från felskärmen.

### 2026-12-17 – E1: filen följer valt bildläge (S2)

**Beslut:** Byte mellan *Med bilder* och *Utan bilder* tömmer en väntande fil (Dela nu, Ladda ner i stället). En fil som skapades före bytet delas aldrig. Beskedet säger filens faktiska innehåll och storlek, till exempel ”med bilder, 6,4 MB”.
**Varför:** Efter bytet kunde den gamla filen delas, med fel innehåll.

### 2026-12-17 – E1: förval i Lägg till bilder (S3)

**Beslut:** Bara en säker träff till ett recept utan foto är förvald. Förslag, flera möjliga, en andra fil till samma recept och ersättning av ett befintligt foto kräver ett eget val. Raden visar då nuvarande bild och hela filnamnet. Manuell koppling ändrar inte receptets `bildfil`.
**Varför:** Ett osäkert förslag kunde tyst ersätta ett foto.

### 2026-12-17 – E2: framtida pass planeras och stoppas som genomförda (D1)

**Beslut:** Ett nytt pass på en kommande dag sparas som **planerat** (eget pass, `kalla: 'eget'`). Passbladet visar valt datum i rubriken (”Planera promenad · mån 21 dec”, ”Promenad · i dag”), och I dag/I går visas bara när bladet öppnas för i dag. Ett planerat pass kan markeras **Klar** först på sin dag; före dess heter knappen *Spara plan* och passet förblir planerat, även när det flyttas. Skrivvägen (`sparaPass`, och därmed `registreraPass` och `markeraPass`) stoppar ett genomfört pass med ett datum efter i dag. ”I dag” är enhetens lokala dag (`idag()` i `src/lib/datum.ts`), aldrig UTC. Äldre genomförda pass som sparades före sin dag flaggas med ”granska” i Vecka, Idag och passbladet, och listas under *Aktivitet → Mer* som ”N pass att granska”. De ändras inte automatiskt och räknas som förut tills användaren sparar, ändrar eller tar bort dem. Ingen schemaändring.
**Varför:** Från Vecka kunde en promenad den 21 december sparas som genomförd den 17 december och räknas i statistik och export. Ångra, återställning och programmets utläggning går inte via stoppet, så äldre data låses aldrig ute.

### 2026-12-17 – E2: golv för spridningen i förbränning och takt (D2)

**Beslut:** Förbränningen från data har minst 50 kcal i osäkerhet (en standardavvikelse), och takten räknar vägningarnas spridning kring linjen som minst 0,2 kg. Ett tal som ändå inte är ändligt blir aldrig en uppskattning. Formlerna står i `docs/INSIKTER-ALGORITMER.md`.
**Varför:** Helt jämna data (samma vikt och samma intag varje dag) gav spridningen 0. Förbränningen blev NaN och takten ”±0,0 till ±0,0”. Likadana observationer bevisar inte perfekt precision. 50 kcal är samma steg som förbränningen visas med; 0,2 kg ligger under vanlig daglig variation (0,3–0,5 kg), så vanlig data påverkas inte.

### 2026-12-17 – E2: okänd näring syns, ingen mätare utan skala (D3)

**Beslut:** En bekräftad måltid utan känd energi visas på Idag som ”Lunch registrerad. Näring okänd.” (flera: ”Frukost och lunch registrerade. Näring okänd.”), i stället för ”inget ätet”. Finns känd energi samma dag står summan kvar, och raden visar att den är en delsumma. Skärmläsaren får samma text. En mätare utan mål och utan max har ingen meningsfull skala och ritas inte (`matarlage` ger `null`); talet och texten står kvar. Det gäller Steg i går utan stegmål, protein utan mål, Energi-ringen utan energimål och söndagens veckosnitt utan mål.
**Varför:** Skalan räknades från värdet självt, så 1 000, 6 500 och 10 000 steg fyllde alla 87 %. En registrerad lunch utan näring såg ut som att inget ätits. Okänt är inte noll och inte inget.

### 2026-12-17 – E3: Planera tar med valt antal portioner (P1)

**Beslut:** Antalet som väljs med plus och minus på receptsidan följer med till *Planera* (och som förut till *Börja laga*). Planera startar med det antalet och fördelar portionerna direkt. Tillagningen sparar antalet, och Vecka, inköpslistan och kokläget från Vecka räknar med det. Valet på receptsidan är tillfälligt: det skrivs aldrig till receptet, och receptet visar sitt eget antal nästa gång det öppnas. Att ändra grundreceptet görs bara i *Redigera*. Ingen schemaändring.
**Varför:** Receptsidan visade 6 portioner, men Planera öppnades med receptets 4 och inköpslistan räknade 600 g i stället för 900 g.

### 2026-12-17 – E3: portioner och historik skyddas med tester (P3)

**Beslut:** Ingen kodändring. Det som redan fungerade skyddas nu med tester: en loggad portion på 1½ av ett recept med 600 kcal per portion ger 900 kcal och förbrukar bara en låda; en minskning av antalet portioner som skulle ta bort uppätna eller bokade portioner stoppas, och ingenting skrivs; en lagad sats behåller sin näring när receptet ändras, även i dagssumman för en uppäten måltid.
**Varför:** Kraven var uppfyllda i koden men saknade tester för just de fallen.

### 2026-12-17 – E3: mängder och kopplingar i kokläget (K2)

**Beslut:**
- Nämns en ingrediens i flera steg visas den i varje sådant steg som **”Totalt i receptet: 30 g”**, inte som stegets mängd. Nämns den i ett enda steg visas mängden som förut. Ägarens val.
- Stegtexten ändras aldrig, inte heller siffror för temperatur och tid. När antalet portioner är ändrat och texten anger en mängd med enhet (till exempel ”17 g”, ”1,5 dl”) står det *Mängderna i texten gäller grundreceptet, 4 portioner* under steget i kokläget och under *Gör så här* på receptet. Temperatur (”225 grader”, ”200 °C”) och tid räknas inte som mängder.
- Kopplingen mellan steg och ingrediens tar ett namn med flera ord i följd först (”de krossade tomaterna”), sedan samma ord och sedan samma ord böjt (”tomaten”, ”tomaterna”, ”salta”). En del av ett ord (”kycklingen” → kycklingfilé, ”grädden” → matlagningsgrädde) används bara när inget helt ord passar och bara en ingrediens är möjlig. Ägarens val.
- Exakta mängder per steg (till exempel 25,5 g och 4,5 g olja) kräver mängder kopplade till stegen i receptet. Det finns inte i datamodellen eller importformatet och väntar till senare.

**Varför:** När 20 g olja skalades till 30 g stod 30 g i båda stegen medan texten sa 17 g och 3 g. Ordet ”tomat” kopplade in både tomatpuré och krossade tomater.

### 2026-12-18 – E4: kopiera vecka fyller bara lediga platser (V1)

**Beslut:** Kopiera vecka tar först de måltider som får plats och skapar sedan bara de tillagningar som behövs: minst en måltid får plats, eller originalet hade lediga frysportioner. Samma recept samma dag hoppas över, som vid import av veckomeny. Matlådor från en tillagning före veckan (söndagen före) lämnas tomma, och kvittot säger vilka dagar som saknar mat: ”Saknar mat: mån 21 dec (middag), tis 22 dec (middag).” En tillagning utan måltider och utan frys kopieras inte, och kvittot nämner den. Ägarens val. Alla planändringar läser, räknar och skriver nu i en transaktion, och ett andra tryck på Kopiera medan kopieringen pågår ignoreras. Kvittot och Ångra är desamma i Vecka och i söndagsflödet.
**Varför:** Två kopieringar gav två identiska tillagningar, och inköpet gick från 600 g till 1 200 g. Matlådorna från söndagen före försvann utan att det syntes.

### 2026-12-18 – E4: inköpslistan visar sin period (V2)

**Beslut:** `#/handla/<från>/<till>` visar en annan period än den aktiva utan att ändra den. Rutan ”Du tittar på … Aktiv lista: …” har *Gör till aktiv lista* och *Behåll aktiv lista*. Vecka har pillret **Inköpslista** för vald vecka, från i dag om veckan har börjat. Den aktiva listan säger när nästa planerade rätt lagas efter perioden, med en länk till den veckan. Idag och Handla-fliken öppnar som förut den aktiva listan.
**Varför:** Från 17 december planerades en rätt den 21 december, och Handla stod tom för 17–20 december utan förklaring. Att titta på en annan vecka fick inte tyst byta den lista man handlar efter.

### 2026-12-18 – E4: avbockning sparar mängden per tillagning (V3)

**Beslut:** En bock eller ”finns hemma” sparar mängden per källa (tillagning, eller återkommande vara per vecka) i det nya fältet `inkopsstatus.bekraftat`. Fältet har inget index, så ingen ny databasversion och ingen migrering behövs. Säkerhetskopian kontrollerar bara nycklar och tar med fältet. Ett större behov ger ”Behovet har ökat med 300 g”. En ny enhet eller ”efter behov” frågas på nytt, och en bock från före uppdateringen, utan mängd, frågas på nytt (ägarens val). Bara bekräftelser för raderade tillagningar städas bort, så att en ångrad lagning inte tar tillbaka redan köpta varor (ägarens tillägg). Egna varor är oförändrade.
**Varför:** Bocken sparades per varunamn utan mängd. En ökning från 600 g till 900 g syntes inte, och förra veckans bock kvitterade nästa veckas behov.
