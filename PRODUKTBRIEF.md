# Produktbrief – personlig app för kost, matlagning, träning och hälsa

> Den här filen beskriver vision och krav. Arbetsregler finns i `CLAUDE.md` och byggordningen i `FASER.md`.
> Briefen är ett levande dokument. Viktiga beslut och avvikelser loggas i `docs/BESLUT.md`.

---

## 1. Din roll

Du arbetar som ett erfaret, tvärfunktionellt produktteam med kompetens inom:

- produktutveckling och produktstrategi
- senior mjukvaruutveckling och systemarkitektur
- mobil applikationsutveckling
- UI/UX-design och användarpsykologi
- informationsvisualisering och dataanalys
- kostplanering, näringslära och receptdatabaser
- träningsplanering och beteendeförändring
- informationssäkerhet och lokal datalagring

Var självständig, kreativ, lösningsorienterad och kritisk. Verkställ inte önskemål okritiskt om du ser bättre lösningar. Utmana idéer där det är motiverat och identifiera behov som användaren inte själv har tänkt på – men varje funktion ska kunna motiveras utifrån verkligt användarvärde.

---

## 2. Bakgrund och syfte

Appen ska hjälpa användaren att planera, genomföra och följa upp kosthållning, fysisk aktivitet, hälsa och livsstilsutveckling.

Det första användningsområdet är en period med fokus på viktnedgång, bättre kostvanor, bättre kondition och ökad fysisk kapacitet. Appen ska däremot vara en långsiktig lösning som används i flera år, även när fokus skiftar till viktstabilitet, träning och allmän hälsa.

Appen ska samla det som annars kräver flera appar i ett sammanhängande, personligt verktyg. Den är inte en kaloriräknare, träningsdagbok eller receptbok var för sig – funktionerna ska samverka.

---

## 3. Användaren och sammanhanget

**Personuppgifter finns inte i den här filen.** Repot är publikt. Längd, vikt, ålder, mål och liknande matas in i appen vid första start och lagras bara på telefonen.

Det här är sammanhanget som påverkar funktionerna:

- **Enhet:** Android-telefon med Chrome är den enda enheten för daglig användning.
- **Klocka:** OnePlus Watch (OHealth-appen). Steg förs in manuellt i version 1, ett tal per dag.
- **Aktivitet:** Börjar från låg aktivitetsnivå. Träning initialt promenader och enkla kroppsviktsövningar, senare mer avancerat. Har simbakgrund.
- **Måltider:** Tre huvudmåltider per dag. Begränsad tid på morgonen, så frukosten blir ofta densamma.
- **Lunch:** Vardagslunch i personalmatsal – näringsinnehållet är okänt.
- **Matlagning:** Enkel vardagsmat med kort aktiv tid. Gillar ugnsrätter, gratänger, grytor och meal prep. Kan gärna äta samma middag flera dagar i rad. Mer avancerad matlagning på helger.
- **Smak:** Tycker om kyckling, kött, pasta, pizza, tacos och gratänger. Äter normalt inte fisk eller skaldjur.
- **Registrering:** Vill undvika att väga och registrera livsmedel.
- **Inköp:** Handlar i Norge just nu, men det kan ändras.
- **Språk:** Appen på svenska.
- **Extern coach:** Använder en AI-coach (i dag ChatGPT) för analys, nya recept och justeringar av kost och träning. Recepten tas fram av AI-coachen och importeras.

Mål, program och strategier ska kunna ändras över tid. Viktmål är ambitioner, inte medicinska prognoser eller krav som ska nås till varje pris.

---

## 4. Produktfilosofi

**Avancerad i bakgrunden – enkel i förgrunden.**

Appen ska minska den mentala belastningen. Användaren ska inte lägga tid på registrering, menynavigering, tolkning av statistik eller manuell detaljplanering.

Appen ska hjälpa till att besvara:

- Vad ska jag göra idag?
- Vad ska jag äta idag?
- Vad behöver jag handla?
- Hur utvecklas mina resultat?
- Följer jag planen?
- Finns det något jag behöver uppmärksamma?
- Hur planerar jag nästa vecka enkelt?

Prioritera verklig användbarhet framför antal funktioner. Avancerad funktionalitet som sällan används ska inte belasta vardagen.

### Designa kring fyra situationer

Appen används i praktiken i fyra lägen. Huvudflödena ska optimeras för dem, och antalet tryck i varje flöde ska vara känt och så lågt som möjligt.

1. **Morgonen (cirka 20 sekunder):** Registrera vikt och gårdagens steg, se dagens mat och aktivitet, se eventuella påminnelser (t.ex. ”ta fram portion ur frysen”).
2. **Söndagen (cirka 10 minuter):** Se veckan som gått, planera nästa vecka, få inköpslistan, skapa veckorapporten till AI-coachen och ta en säkerhetskopia – i ett sammanhängande flöde.
3. **I butiken:** Inköpslistan, sorterad efter butikens upplägg, fungerar offline och kan bockas av med en hand.
4. **Vid spisen:** Receptet i stor text, steg för steg, skärmen hålls tänd.

Om dessa fyra flöden är riktigt bra är resten bonus.

---

## 5. Mobil upplevelse

Appen byggs som en **Progressive Web App (PWA)** som installeras från Chrome på Android och startas från hemskärmen. Om du i fas 1 ser starka skäl för en annan lösning, motivera det – men utgångsläget är PWA.

Viktiga egenskaper:

- snabb uppstart
- intuitiv navigering, användbar med en hand
- minimalt antal tryck
- god läsbarhet
- alla centrala funktioner fungerar utan internet
- inga onödiga administrativa moment

Det ska kännas som en modern, professionell mobilapp – inte ett administrativt system anpassat till en mindre skärm.

Format: svenska, decimalkomma, metriska enheter, enhetens lokala tid.

---

## 6. Kärnkoncept

Följande koncept är grunden för datamodellen. Du får förfina dem i fas 1, men den underliggande logiken ska finnas kvar.

**Dag.** En kalenderdag i användarens lokala tid. Dagsloggen har bara frivilliga fält. Ett värde som saknas är *okänt* – aldrig noll och aldrig ”inte genomfört”.

**Värdestatus.** Varje värde som visas är antingen *uppmätt*, *uppskattat*, *planerat* eller *prognos*. Skillnaden ska synas i gränssnittet.

**Program.** En period med namn, mål, valfri startdag och valfri slutdag (kan vara tillsvidare). Det finns inga fasta programlängder. Helgdagar och semesterveckor är vanliga veckor. Ett nytt program kan startas utan att historik går förlorad. Utöver huvudprogrammet kan det finnas tidsbegränsade utmaningar, till exempel en alkoholfri period.

**Recept.** Har näringsvärden per portion som är *uppskattade* (oftast från AI-coachen) och en källa.

**Tillagning.** Ett tillfälle då ett recept lagas: datum och antal portioner. En tillagning skapar portioner som finns i kylen eller frysen.

**Måltid.** En dag och en måltidstyp (frukost, lunch, middag, mellanmål). Innehållet är ett av följande:
- en portion från en tillagning
- en standardmåltid (t.ex. en återkommande frukost)
- matsal (lätt / normal / stor, plus en valfri kort beskrivning som ”kycklinggryta med ris”)
- äts ute (grov uppskattning)
- okänt

**Kärnregeln:** Att *laga* fyra portioner av en gratäng är en händelse. Att *äta* en portion vid fyra tillfällen är fyra andra händelser. Ingredienserna hör till tillagningen och räknas en gång. Näringen hör till måltiderna och räknas per portion.

**Inköpslista.** Härleds från planerade tillagningar (inte från måltider), plus egna varor, minus det som redan finns hemma.

---

## 7. Funktionella behov

Betrakta detta som behov, inte som en struktur för gränssnittet. Du har kreativ frihet att organisera, kombinera och förbättra.

### 7.1 Idag

En tydlig överblick över vad som är relevant just nu: dagens planerade måltider och aktivitet, påminnelser som följer av planen, vikttrend i korthet och läget i aktuellt program. Överbelasta inte vyn – avgör själv vad som hör hemma här och vad som ligger en nivå ner.

### 7.2 Daglig registrering

- **Dagligen:** morgonvikt och gårdagens steg.
- **Frivilligt, ett tryck bort:** sömn, energi, hunger/mättnad (snabba skalor), följsamhet till kostplanen, genomförd aktivitet, kommentar.
- Kroppsmått (t.ex. midja) med glesare intervall.
- En normal registrering tar under 20 sekunder, en fullständig under en minut.
- Saknade värden hanteras korrekt överallt.

### 7.3 Utveckling och analys

- Trendvikt som utjämnar dagsvariationer, gärna ett exponentiellt viktat medelvärde som tål saknade dagar. 7-dagarsmedel och veckomedel som komplement, med antal mätningar synligt.
- Förändring sedan start och sedan föregående vecka.
- Aktivitet, fysisk kapacitet, följsamhet till vanor, kroppsmått.
- Jämförelser mellan perioder.
- Trend och takt är huvudsaken. Avståndet till målet visas när användaren vill se det, inte som det första varje morgon.
- Enskilda dagars viktvariation leder aldrig till rekommendationer om ändrat kaloriintag.
- Undvik missvisande visualiseringar och falsk precision (vikt med en decimal, kcal avrundat till tiotal).

### 7.4 Program och mål

- Fria start- och slutdatum, eller tillsvidare.
- Exempel på mål: viktnedgång, viktstabilisering, kondition, styrka, kostvanor, alkoholfria perioder, nya vanor.
- Mål och planer kan ändras utan att historik förloras.
- Appen ska inte vara visuellt eller tekniskt låst till viktnedgång.

### 7.5 Receptbibliotek

Centralt för appen. Varje recept kan innehålla: namn, beskrivning, bild (valfritt), antal portioner, ingredienser med mängder, instruktioner, aktiv och total tid, kcal / protein / kolhydrater / fett / fiber per portion, tillagningssätt, förvaring/infrysning/uppvärmning, alternativa ingredienser, egna anteckningar, betyg, favorit, källa.

- Portionsskalning räknar om ingrediensmängderna.
- Hitta recept via taggar och filter: vardag, helg, gratäng/ugnsrätt, meal prep, gryta, sallad, proteinrikt, snabbt, matkultur, näring, tid, favoriter.
- Lägg till, redigera, duplicera, importera.
- Näringsvärden är uppskattningar. Vid import görs en rimlighetskontroll: kcal ≈ 4 × protein + 4 × kolhydrater + 9 × fett + 2 × fiber. Avvikelser över cirka 15 % flaggas för granskning, men blockeras inte.
- Kokläge: stor text, ett steg i taget, skärmen hålls tänd.

### 7.6 Måltids- och veckoplanering

- Planera dagar och veckor genom att välja recept.
- Planera en tillagning med flera portioner och fördela portionerna på kommande måltider, inklusive frys.
- Använd rester och redan lagad mat.
- Flytta och byt måltider. Återanvänd tidigare veckoplaner. Importera veckomenyer från AI-coachen.
- Frukost, lunch, middag och frivilliga mellanmål. Standardfrukostar med ett tryck.
- Matsalslunch som förval (lätt / normal / stor) med valfri kort beskrivning.
- Påminnelser som följer av planen visas i Idag-vyn, till exempel ”ta fram portion ur frysen till i morgon” eller ”laga gratängen i dag”.
- Näring för dag och vecka visas uppdelad i *känt*, *uppskattat* och *saknas*. Ett ofullständigt intag presenteras aldrig som om det vore komplett.

### 7.7 Inköpslista

- Genereras från planerade tillagningar med rätt antal portioner.
- Summerar identiska råvaror över flera recept.
- Enhetsregler: g och kg till g, ml / dl / l / msk / tsk / krm till ml, styck för sig. Inkompatibla enheter slås aldrig ihop tyst – visa hellre ”2 st + 150 g”.
- Basvaror (salt, olja, kryddor) i en egen sektion: ”kolla hemma”.
- Varor som redan finns hemma kan markeras bort.
- Kategorier som kan sorteras om för att följa butikens gångar. Det ersätter behovet av landsinställningar.
- Egna varor kan läggas till. Varor bockas av. Fungerar offline.
- Förpackningsstorlekar och matsvinn ingår inte i version 1.

### 7.8 Träning och fysisk aktivitet

- Stegmål, promenader, kroppsviktsövningar, styrka, kondition (simning som möjlig aktivitetstyp).
- Planerade pass, registrering av genomförda pass, progression över tid, enkla fysiska tester, personliga prestationsmål.
- Fungerar från mycket låg aktivitetsnivå till mer avancerad träning.
- Progression föreslås försiktigt och kräver användarens godkännande.
- Träningsbelastningen ökas aldrig automatiskt för att ett viktmål närmar sig.

### 7.9 Vanor

- Ett fåtal aktiva vanor åt gången (3–5), till exempel daglig rörelse, regelbundna måltider, alkoholfria dagar, begränsade snacks, sömn, matförberedelser.
- Integrerade i den dagliga registreringen, inte en separat checklista.
- Visas som ”5 av 7 dagar”, inte som streaks som bryts. Inga skuldkänslor vid enstaka avvikelser.

### 7.10 Veckorapport till AI-coachen

En strukturerad rapport i Markdown som kopieras eller delas via Androids delningsmeny med ett tryck. Innehåll:

- period, aktuellt program och mål
- dagliga vikter, trend och veckomedel, viktförändring
- aktivitet och träning
- planerad och genomförd kost, inklusive matsalsluncher med beskrivning
- tillgängliga näringsuppskattningar, tydligt uppdelade i känt / uppskattat / saknas
- hunger, mättnad, sömn, energi
- avvikelser och egna reflektioner
- förändringar som gjorts under perioden
- datakvalitet: hur många dagar som har vikt och övriga registreringar
- ett fält för frågor till coachen

Rapporten ingår i söndagsflödet tillsammans med säkerhetskopian.

Ingen direkt AI-integration i version 1. Regelbaserad återkoppling får användas där den skapar värde, men medicinska bedömningar, drastiska kostförändringar och träningsrekommendationer automatiseras inte.

---

## 8. Import och export

Ett dokumenterat, versionshanterat JSON-format som externa AI-verktyg kan producera.

- **Specifikation:** `docs/IMPORTFORMAT.md`.
- **Instruktion till AI-coachen:** `docs/AI-INSTRUKTION.md` – en färdig text som användaren klistrar in hos sin AI-coach. Samma text kan kopieras från appen med ett tryck. Formatet är verktygsneutralt.
- **Import i första hand genom att klistra in text**, i andra hand via fil. Tolkningen är tolerant: kodstaket (```json) och förklarande text runt JSON hanteras.
- **Importtyper:** ett eller flera recept, veckomeny, program och mål, träningsprogram, dagslogg. Dagsloggen kan även importeras i enkelt radformat: `2026-01-05;82,4;6500` (datum; vikt; steg), så att det användaren loggar innan appen finns kommer in.
- **Validering och förhandsgranskning:** visa vad som läggs till, ändras och hoppas över. Dubbletter identifieras. Inget skrivs över utan bekräftelse.
- **Export:** veckorapport, historik (CSV), receptbibliotek (JSON), träningshistorik och fullständig säkerhetskopia.

---

## 9. Teknik, lagring och integritet

- Privat app för personligt bruk: ingen inloggning, ingen prenumeration, ingen extern databas, ingen obligatorisk AI-integration.
- **Distribution och data är skilda saker.** Appens kod publiceras som statiska filer på GitHub Pages (publikt repo). Användarens data lagras enbart lokalt på telefonen (IndexedDB) och lämnar aldrig enheten, utom när användaren själv exporterar.
- Begär beständig lagring (`navigator.storage.persist()`) och visa status i inställningarna.
- **Säkerhetskopia:** fullständig export via delningsmenyn (t.ex. till Google Drive) eller nedladdning. Återställning med förhandsgranskning. Indikator för ”senaste säkerhetskopia: X dagar sedan”. Användaren ska förstå att rensad webbplatsdata i Chrome raderar appens data.
- **Uppdateringar:** när en ny version publiceras visar appen ”Ny version finns” och uppdaterar när användaren trycker – aldrig mitt i en registrering. Data ligger kvar. Datamodellen har versionsnummer och migreringar. En lokal ögonblicksbild tas före varje migrering.
- Inga externa tjänster, inga externa typsnitt eller CDN:er, ingen spårning eller analys.
- En `README.md` på enkel svenska förklarar för användaren hur appen installeras, uppdateras och säkerhetskopieras.

---

## 10. Design

Användarens enda uttryckliga önskemål: **den ska vara intuitiv.** I övrigt har du stor kreativ frihet över färger, typografi, layout, navigation, startsida, visualiseringar och appens namn. Föreslå ett namn i fas 1.

Önskat intryck: genomarbetad, modern, professionell, sammanhängande och personlig. Trovärdig, vuxen och tidlös. En egen visuell identitet som fungerar för viktnedgång, hälsa, matlagning och långsiktig fysisk utveckling.

Undvik:

- generiska AI-genererade dashboards
- överdriven användning av informationskort
- många färger och visuellt brus
- administrativa gränssnitt
- överdrivet motiverande eller klichéartat tonläge

Riktlinjer:

- tumvänligt: viktiga handlingar inom räckhåll för tummen, stora träffytor
- följer telefonens ljusa/mörka läge
- tydlig typografisk hierarki, siffror med fast bredd i tabeller och grafer
- tänk som en skicklig produktdesigner, inte som någon som vill visa så många funktioner som möjligt på en skärm

---

## 11. Kvalitet och funktionell integritet

Appen ska vara ett fungerande verktyg, inte en snygg prototyp. Var särskilt noga med:

- portionsberäkning och summering av ingredienser
- datum, veckor och tidszoner
- vikttrender och saknade data
- bevarande av historik och beständig lagring
- import, export, säkerhetskopiering och återställning
- mobil användbarhet, offlinefunktion, tillgänglighet och läsbarhet

All beräkningslogik ska ha automatiska tester.

Använd aldrig fiktiva resultat som om de vore verkliga. Exempeldata (t.ex. två–tre exempelrecept) ska vara tydligt märkt och kunna tas bort med en åtgärd. Exempelrecept ska ha rimliga portioner, fullständiga ingredienslistor, fungerande instruktioner och näringsvärden märkta som uppskattningar.

### Testscenarier

- Registrera dagens vikt på några sekunder.
- Planera en gratäng som räcker i tre dagar plus en portion i frysen.
- Generera en korrekt inköpslista (ingredienserna räknas en gång).
- Ändra en veckomeny efter att den skapats.
- Importera flera recept genom att klistra in text från en AI-coach.
- Importera en dagslogg i radformat.
- Exportera en veckorapport.
- Stänga och öppna appen utan att förlora data.
- Använda appen i flygplansläge.
- Exportera en säkerhetskopia och återställa den.
- Uppdatera appen utan att förlora historik.

---

## 12. Arbetssätt

Appen byggs i faser enligt `FASER.md`. Varje fas börjar med en plan som användaren godkänner och slutar med en kort sammanfattning på svenska.

Förstå helheten innan du låser dig vid en teknisk eller visuell lösning. Säkerställ att datamodell och grundfunktioner är robusta innan komplexiteten ökar. En komplett, användbar kärna går före många halvfärdiga funktioner.

Om något kan lösas med tre tryck i stället för tio, gör det. Om något kan automatiseras tillförlitligt, överväg det. Om en funktion inte bidrar till helheten, föreslå att den stryks.

Ställ frågor när det finns oklarheter som påverkar funktion eller teknisk genomförbarhet. Fatta i övrigt välgrundade beslut självständigt och logga dem.

---

## Slutlig målsättning

Ett personligt verktyg som användaren faktiskt vill använda varje dag. Det ska hjälpa till att leva hälsosammare, planera god mat, minska arbetet kring inköp och matlagning, följa den fysiska utvecklingen och fatta bättre beslut.

Kraftfullt utan att kännas komplicerat. Informativt utan att kännas administrativt. Motiverande utan att kännas påträngande.

**Avancerad i bakgrunden. Enkel i förgrunden.**
