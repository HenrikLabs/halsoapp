# Designrunda 2: struktur och hierarki

> Steg 1 av designrunda 2. Underlag för beslut – inget i appen är ändrat ännu.
> Färger och typsnitt från designfasen ligger kvar. Den här rundan handlar om **vad som visas var, i vilken ordning och i vilken form**.
> All data i bilderna är påhittad.
>
> **Allt i en fil:** [`designrunda-2.pdf`](designrunda-2.pdf) har hela texten och alla bilder, med före och efter sida vid sida. Den kan laddas upp direkt hos en AI-assistent.

## Innehåll

1. [Så togs bilderna fram](#1-så-togs-bilderna-fram)
2. [Det övergripande problemet](#2-det-övergripande-problemet)
3. [Förslaget i korthet: sju byggstenar](#3-förslaget-i-korthet-sju-byggstenar)
4. [Vy för vy: granskning och förslag](#4-vy-för-vy-granskning-och-förslag)
5. [Vad som inte ändras](#5-vad-som-inte-ändras)
6. [Öppna frågor](#6-öppna-frågor)
7. [Skapa om bilderna](#7-skapa-om-bilderna)

---

## 1. Så togs bilderna fram

**Data.** Appen fylldes med drygt åtta veckors påhittad data (12 oktober – 10 december 2026) med appens egna funktioner: ett viktnedgångsprogram med ändrat energimål, vägningar med luckor, steg, sömn och skalor, tio påhittade recept, tillagningar och måltider varje vecka, matsalsluncher, restaurang och julbord, extra och alkohol, sjukdagar och andra markerade dagar, ett träningsprogram med pass och tester, fyra vanor, midjemått, ett godkänt och utvärderat förslag och ett aktivt förslag. Skriptet som fyller appen ligger **utanför repot**, som du bad om.

**Före** (`fore/`): skärmdumpar av den riktiga appen, torsdag 10 december kl. 07.50. Söndagsgenomgången är tagen söndag 6 december.

**Efter** (`efter/`): skisser av förslaget som statiska sidor. De använder appens egna färger, typsnitt, avstånd och rundning från `src/stil/tokens.css`, så de ser ut som appen skulle göra. Bara ljust läge.

**Den rosa streckade linjen** visar var första skärmen slutar på en vanlig Android-telefon (412 × 915 punkter, ovanför menyn). Allt under linjen kräver att man rullar. Bilderna visar hela sidan, så att man ser hur lång den är.

---

## 2. Det övergripande problemet

Appen fungerar och ser lugn ut, men varje vy har vuxit funktion för funktion. Det syns i fem mönster som går igen överallt:

| Mönster | Exempel |
|---|---|
| **Inget huvudbudskap.** Vyerna börjar med en rubrik och sedan en lista. Bara Idag har ett stort tal. | Insikter börjar med en mening i fetstil. Vanor börjar med en lista. |
| **Meningar där det räcker med tal.** Information skrivs ut som löptext. | ”Alkohol: 15 drycker ≈ 1 870 kcal de senaste 14 dagarna, mot 4 drycker ≈ 520 kcal de 14 dagarna före.” |
| **Allt på samma nivå.** Sällan använda delar (formulär, historik, förklaringar, inställningsknappar) ligger lika synligt som det viktiga. | Mått börjar med formuläret för nytt mått. Receptet slutar med sex knappar. Aktivitet visar åtta veckor i fulltext. |
| **Olika form för samma sak.** Ett nyckeltal ser olika ut i olika flikar. | Takt visas som mening i Insikter, som tabellrad under Siffrorna och som text i söndagsgenomgången. ”Vecka för vecka” är en tabell i Vikt men ett textblock i Aktivitet. |
| **Lösa textknappar.** Små länkar utan tydlig form. | ”+ Extra”, ”+ Alkohol”, ”Markera dag” och ”+ Mellanmål” på varje dag. |

---

## 3. Förslaget i korthet: sju byggstenar

Varje vy byggs av samma sju delar, i samma ordning. Då ser samma sorts innehåll likadant ut i alla flikar.

| Byggsten | Vad | Används för |
|---|---|---|
| **1. Huvudbudskap** | Tonad yta med en kort etikett, **ett stort tal**, 1–2 chips och vid behov en liten graf. Alltid överst. | Trendvikt, takt, steg, kvar att handla, säkerhetskopia |
| **2. Nyckeltalsrad** | 2–4 tal i en rad med korta etiketter under. Ingen löptext. | Förbränning · följsamhet · prognos. Kcal · protein · tid · portioner. |
| **3. Mätare** | En vågrät stapel: fylld del = känt, randig del = planerat, en markering för målet (streck eller intervall). Neutral datafärg. | Energi och protein i dag och i veckan, steg mot stegmål, underlag |
| **4. Chips** | Små runda etiketter för status och snabbval. Blågrå för data, kontur för fakta, gran för val. | ”I linje med planen”, ”−0,6 kg senaste veckan”, ”Vikt 5 av 7” |
| **5. Avsnitt** | Liten grå rubrik + en tonad grupp med rader. Till höger högst en länk (”Alla veckor ›”). | Alla listor |
| **6. Rad med pil** | Titel, en kort undertext och › . Leder ett steg in till detaljer, historik eller förklaringar. | Tidigare förslag, Så räknas detta, Träningsprogram, Vecka för vecka |
| **7. Bottenark** | Val och formulär öppnas nerifrån i stället för att ligga öppna på sidan. | **+ Lägg till**, nytt mått, ändra mål, receptets meny |

**Ordningen i varje vy:** huvudbudskap → nyckeltal → det som kräver handling (förslag, att göra) → avsnitt → rader med pil till det som sällan behövs.

**Sidans längd i skärmar** (ungefär, med den här datan):

| Vy | Före | Efter |
|---|---|---|
| Idag | 1,6 | 1,4 |
| Vecka | 3,7 | 1,8 |
| Handla | 2,4 | 1,7 |
| Recept, ett recept | 2,4 | 1,2 |
| Insikter | 3,0 | 2,1 |
| Aktivitet | 2,9 | 1,5 |
| Vanor | 2,2 | 1,0 |
| Söndag, steg 1 | 2,1 | 1,9 |
| Inställningar | 2,7 | 1,5 |

Jämförelsen är ungefärlig: skissen av Vecka visar torsdag–lördag (söndagen är utelämnad) och receptet visar bara ingrediensfliken.

**Tonen är densamma som i dag:** blågrått för data, aldrig grönt eller rött. ”I linje med planen”, inte ”bra”. ”5 av 7”, inga streaks.

---

## 4. Vy för vy: granskning och förslag

### 4.1 Idag

| Före | Efter |
|---|---|
| ![Idag före](fore/idag.png) | ![Idag efter](efter/idag.png) |
| ![Idag före registrering, före](fore/idag-fore.png) | ![Idag före registrering, efter](efter/idag-fore.png) |

**Granskning**
- Trendkortet överst är bra och är redan det huvudbudskap som resten av appen saknar.
- Betygsfrågan (”Hur smakade pasta med kalkonfärssås i går?”) står fritt mellan *Att göra* och *Mat i dag*, med fem stora stjärnor. Den tar mycket plats och har en egen form.
- Raden **+ Extra · + Alkohol · Markera dag** ser ut som tre länkar utan knappform och hamnar mitt mellan maten och näringen.
- Näringen är två rader liten grå text (”≈ 420 kcal · ≈ 28 g protein / planerat ≈ 1 280 kcal …”). Det går inte att se hur dagen ligger mot målet utan att räkna.
- Stegmålet är en rad med text (”Stegmål 8 000 per dag”), men gårdagens steg står bara i kortet överst. De två hör ihop men ligger långt ifrån varandra.
- **+ Aktivitet** är en stor knapp längst ner som konkurrerar med **Klar**.
- Före registreringen ligger ”Vikt – Steg i går –” som lös text under knappen.

**Förslag**
- Trendkortet behålls. ”−0,6 kg senaste veckan” blir ett chip.
- **Att göra** samlar allt som väntar på ett tryck, i samma form: frysportionen och betyget (med små stjärnor i raden). En siffra i rubriken (”Att göra · 2”).
- **Mat i dag** får kcal per måltid till höger och en **mätare** för energi och protein: ätet, planerat och målet syns i en blick. Markörerna förklaras under gruppen.
- En tydlig knapp **+ Lägg till** till höger under maten ersätter de tre lösa raderna (se 4.2).
- **Aktivitet** får dagens pass och en mätare för gårdagens steg mot stegmålet. ”+ Pass” blir en liten länk i rubriken.
- Före registreringen ligger huvudhandlingen i samma tonade yta som trendkortet sedan tar, med chips för det som saknas.

### 4.2 Nytt: + Lägg till

| Idag | Vecka |
|---|---|
| ![Lägg till från Idag](efter/idag-lagg-till.png) | ![Lägg till från Vecka](efter/vecka-lagg-till.png) |

Ett bottenark med fyra stora val: **Extra**, **Alkohol**, **Mellanmål** och **Markera dag**. Varje val öppnar samma blad som i dag – inget ändras i hur man registrerar. Under valen syns det som redan lagts till den dagen, så att det går att se och ta bort utan att leta.

Bladen för Extra och Markera dag ser ut så här i dag: [extra-blad](fore/extra-blad.png), [taggblad](fore/taggblad.png).

### 4.3 Vecka

| Före | Efter |
|---|---|
| ![Vecka före](fore/vecka.png) | ![Vecka efter](efter/vecka.png) |

**Granskning**
- Längst upp ligger två länkrader (Veckorapport, Kyl och frys) och två rader liten text med veckans näring, där ”(3 grova uppskattningar)” är svårt att förstå. Det finns ingen överblick över veckan.
- Varje dag har fyra textlänkar (**Markera**, **+ Mellanmål**, **+ Extra**, **+ Alkohol**) och en näringsrad. Sju dagar ger 35 lösa rader text.
- Dagar som har varit tar lika mycket plats som dagar som kommer.
- Punkten efter datumet (◑ ●) för datakvalitet förklaras inte.
- Sidan är över tre skärmar lång.

**Förslag**
- **Huvudbudskap: Veckan i korthet.** En remsa med sju dagar: tre markörer per dag (frukost, lunch, middag) och dagens kcal. I dag har en ram. Bläddra mellan veckor med pilarna i remsan.
- **Nyckeltal:** kcal per dag, protein per dag, pass klara.
- **Chips** för Kyl och frys, Veckorapport och det som ska lagas.
- **Dagar som varit fälls ihop** till en rad var med markörer och kcal. Ett tryck fäller ut.
- **Varje dag har en knapp + Lägg till** i rubriken, i stället för fyra länkar. Mellanmål flyttar in i arket.
- Tillagningen visas som en tonad rad överst i dagen (”Laga · Kycklingtacos i ugn”).
- Kyl och frys ([före](fore/kyl.png)) behåller sin form i den här rundan.

### 4.4 Handla

| Före | Efter |
|---|---|
| ![Handla före](fore/handla.png) | ![Handla efter](efter/handla.png) |

**Granskning**
- Handla fungerar redan bra: stora rader, mängden till höger, tydliga kategorier.
- Under nästan varje vara står receptets namn (”Kycklinggratäng med potatis”). Det fördubblar textmängden och gör listan längre än den behöver vara i butiken.
- Det syns inte hur mycket som är kvar.
- **Lägg till vara** och **Dela lista** ligger längst ner efter *Kolla hemma*, så man måste rulla hela listan för att lägga till något.

**Förslag**
- **Huvudbudskap:** ”16 av 17 varor kvar” med en mätare (i korgen, att kolla hemma).
- Raderna visar bara namn och mängd. Receptet visas bara när en vara kommer från flera rätter (”2 rätter”). Var varorna kommer ifrån kan visas med ett val i menyn ⋮.
- **Kolla hemma** blir chips, som i konceptskissen.
- **Dela** blir en ikon i sidhuvudet. **Lägg till vara** blir en bred knapp som ligger kvar längst ner, nära tummen.
- Antal varor står till höger i varje kategorirubrik.

### 4.5 Recept – listan

| Före | Efter |
|---|---|
| ![Receptlistan före](fore/receptlista.png) | ![Receptlistan efter](efter/receptlista.png) |

**Granskning**
- Listan är redan tydlig. Det som stör är små inkonsekvenser: tre nyckeluppgifter per rad (kcal, protein, tid), hjärta och stjärnor staplade till höger, och långa tider som bryts på två rader (”1 tim 30 min”).
- Sorteringen ”Namn A–Ö” svävar fritt till höger utan rubrik.

**Förslag**
- Två nyckeluppgifter per rad, som `DESIGNPRINCIPER.md` säger: tid (med klocka) och protein. Hjärta och betyg på samma rad, efter.
- Listan får en avsnittsrubrik ”Alla recept” med sorteringen som länk till höger.
- Sök och filter är oförändrade.

### 4.6 Recept – ett recept

| Före | Efter | Menyn ⋮ |
|---|---|---|
| ![Receptet före](fore/recept.png) | ![Receptet efter](efter/recept.png) | ![Receptets meny](efter/recept-meny.png) |

**Granskning**
- Toppen är tät: symbol, namn, sex taggar, hjärta, fem stora stjärnor, tid, tillagningssätt och beskrivning – innan näringen.
- Fiber står ensam under näringsrutan.
- Allt ligger efter varandra: ingredienser, instruktioner och *Bra att veta*. Sidan är tre skärmar lång.
- Längst ner ligger **sex knappar** (Planera, Redigera, Lägg till bild, Duplicera, Spara som min måltid, Arkivera) med lika stor vikt.

**Förslag**
- Bild eller symbol överst, sedan namn, betyg och högst tre taggar (+3).
- **Nyckeltalsrad:** kcal, protein, tid, portioner – ”Per portion · uppskattat”. Fiber, kolhydrater och fett ligger under *Bra att veta*.
- **Flikar:** Ingredienser · Gör så här · Bra att veta. Portionsväljaren ligger i ingrediensfliken.
- **Två handlingar ligger fast längst ner:** Planera och Börja laga. De fem andra flyttar till menyn ⋮ uppe till höger.

### 4.7 Utveckling – gemensam form

Alla fem flikar får samma ordning: **huvudbudskap med stort tal → nyckeltalsrad → det som kräver handling → avsnitt → rader med pil till historik och förklaringar.** Flikarna får samma sidhuvud med programmets namn och vecka.

### 4.8 Utveckling → Insikter

| Före | Efter |
|---|---|
| ![Insikter före](fore/insikter.png) | ![Insikter efter](efter/insikter.png) |

**Granskning** – den vy som mest känns som en vägg av text:
- **Huvudbudskapet är en mening** (”Du går ner i en takt av −0,6 kg/vecka (−0,8 till −0,5), i linje med planen.”). Det viktigaste talet är gömt mitt i meningen.
- **Samma tal står på tre ställen:** takten i meningen, i grafens etikett och under *Siffrorna*. Förbränningen står både i tabellen och i en fotnot under.
- **Observationerna är fem meningar** med två tal och två perioder vardera. Jämförelsen kräver att man läser och räknar.
- **Uppföljningen av ändringen** och **Tidigare förslag** säger samma sak två gånger, på olika ställen och i olika form (den sista som en trång tabell).
- **Prognosen** är en ensam rad text med en fotnot.
- **Milstolpar** är långa rader med datum under, i en egen form.
- **Datakvaliteten** är en grå fotnot (”Senaste 21 dagarna: 17 vägningar, 16 kompletta dagar.”) som lätt missas.
- **Så räknas detta** ligger sist som en rubrik utan pil.
- Tidsväljaren **4 v | 3 mån** har en annan form än den i Vikt (**4 v | 3 mån | 1 år | Allt**).
- Över tre skärmar lång, nästan bara text.

**Förslag**
- **Huvudbudskap: Takt −0,6 kg/vecka** som stort tal, med chips för ”I linje med planen” och intervallet. Grafen med förväntat band ligger i samma yta, med förklaringen direkt under.
- **Nyckeltalsrad:** förbränning, följsamhet och prognos. Mer om varje tal ett tryck bort.
- **Förslaget** visas med en mätare (nu, förut, mål) och en rad text. ”Därför ›” öppnar underlaget.
- **Förändringar** blir rader med ikon, ”förut → nu” och två små staplar. Fem rader i stället för fem meningar.
- **Senaste ändringen** blir en rad: ”Energimål −150 kcal · takt −0,3 → −0,6 kg/v ›”.
- **Milstolpar** blir chips i en rad som går att svepa.
- **Underlag** blir två mätare (vägningar, kompletta dagar).
- **Tidigare förslag** och **Så räknas detta** blir rader med pil längst ner.
- Resultat: läget, grafen, nyckeltalen och förslaget ryms på första skärmen, och sidan blir nästan en tredjedel kortare.

### 4.9 Utveckling → Vikt

| Före | Efter |
|---|---|
| ![Vikt före](fore/vikt.png) | ![Vikt efter](efter/vikt.png) |

**Granskning**
- Grafen är bra. Men trendvikten, som är huvudsaken, står först i en tabell under grafen, lika stor som övriga rader.
- *Vecka för vecka* blandar vikt och steg i samma cell, med antal dagar inom parentes och en förklaring längst ner (”Inom parentes: antal dagar med värde”).

**Förslag**
- **Huvudbudskap:** trendvikten stort, med chips för senaste veckan och sedan start. Tidsväljaren och grafen ligger i samma yta. Markerade dagar syns i grafen.
- **Nyckeltalsrad:** 7-dagarsmedel (med antal vägningar), i morse och målvikt.
- **Vecka för vecka** blir en riktig tabell med kolumner: medel, ändring och vägningar (”5 av 7”). Steg flyttar till Aktivitet, där de hör hemma.

### 4.10 Utveckling → Aktivitet

| Före | Efter |
|---|---|
| ![Aktivitet före](fore/aktivitet.png) | ![Aktivitet efter](efter/aktivitet.png) |

**Granskning**
- Inget stort tal – vyn börjar med en graf utan värden.
- *Vecka för vecka* är **åtta textblock** med tre rader var (”Steg: 5 240 per dag, 3 av 3 dagar · målet nått 1 av 3 / 3 pass · 105 min · 2 planerade / Promenad 2 (8,6 km) …”). Det är den längsta texten i appen.
- Stegmålet står som en lös rad mellan grafen och förslaget.

**Förslag**
- **Huvudbudskap:** veckans stegsnitt stort, chips för mål och hur många dagar det nåtts, staplarna med veckan markerad.
- **Nyckeltalsrad:** pass den här veckan, minuter, senaste simdistans.
- **Fysiska tester** med en liten kurva och ”9 → 14 → 17” per test.
- **Vecka för vecka, Träningsprogram och Stegmål** blir rader med pil. Innehållet finns kvar, ett tryck in.

### 4.11 Utveckling → Vanor

| Före | Efter |
|---|---|
| ![Vanor före](fore/vanor.png) | ![Vanor efter](efter/vanor.png) |

**Granskning**
- *Den här veckan* är bra.
- *Veckorna bakåt* är **fyra listor med fem rader var** – tjugo rader med samma form. Det går inte att se mönster över tid.

**Förslag**
- **Huvudbudskap:** de senaste fyra veckorna sammanfattade (registrerade dagar och dagar utan svar).
- **En rad per vana:** veckans punkter och ”3 av 3” som i dag, plus en remsa med 28 små rutor för de senaste fyra veckorna. Ja, nej och inte registrerat har olika form, inte bara färg.
- Hela historiken vecka för vecka finns ett tryck bort.

### 4.12 Utveckling → Mått

| Före | Efter |
|---|---|
| ![Mått före](fore/matt.png) | ![Mått efter](efter/matt.png) |

**Granskning**
- Vyn börjar med **formuläret** för ett nytt mått, som används varannan vecka. Det man vill se – hur midjan utvecklas – ligger under.

**Förslag**
- **Huvudbudskap:** senaste midjemåttet, chips för förändringen och en liten kurva.
- **Alla mått** som rader med senaste värdet och förändringen sedan start.
- **Nytt mått** blir en knapp som öppnar formuläret i ett bottenark.

### 4.13 Söndagsgenomgången

| Steg 1 före | Steg 1 efter |
|---|---|
| ![Steg 1 före](fore/sondag-1.png) | ![Steg 1 efter](efter/sondag-1.png) |

| Steg 3 före | Steg 3 efter |
|---|---|
| ![Steg 3 före](fore/sondag-3.png) | ![Steg 3 efter](efter/sondag-3.png) |

Övriga steg i dag: [steg 2](fore/sondag-2.png), [steg 4](fore/sondag-4.png), [steg 5](fore/sondag-5.png). De är redan korta och följer samma form.

**Granskning**
- Steg 1 är **en lång tabell** med 17 rader i samma storlek, följd av en grå textrad om datakvalitet och en upprepning av Insikter.
- Energi och protein står som en mening (”Snitt 2 210 kcal/dag · över målet, 112 g protein · under målet – räknat på 6 av 7 dagar …”). Läget mot målet syns inte.
- Vanorna står som ”4 av 5 registrerade dagar” i tabellen, inte med punkterna som används i Vanor.
- Stegindikatorn visar bara streck – stegens namn står bara i rubriken.
- **Nästa** ligger längst ner, efter tre skärmar.
- Steg 3 har tre tal på tre rader och valen som en vanlig lista.

**Förslag**
- **Stegindikatorn** får stegens namn under strecken och ”Steg 1 av 5” uppe till höger.
- **Huvudbudskap:** trendvikten på söndagen med chips för veckans förändring och läget mot planen.
- **Veckan i siffror:** fyra nyckeltal i ett rutnät (veckomedel, steg, pass, alkohol).
- **Mat:** mätare för energi och protein mot målet.
- **Vanor:** samma punkter som i Vanor.
- **Förslaget** med sina svarsknappar, och **underlaget** som chips.
- Förändringar och avvikelser ett tryck in.
- **Nästa** heter vad som kommer (”Nästa: Rapport till coachen”).
- **Steg 3:** huvudbudskapet ”21 av 21 måltider redan planerade” och de tre sätten att börja som stora val.

### 4.14 Inställningar

| Före | Efter |
|---|---|
| ![Inställningar före](fore/installningar.png) | ![Inställningar efter](efter/installningar.png) |
| ![Mål före](fore/installningar-mal.png) | ![Mål efter](efter/installningar-mal.png) |

Ändra ett mål: ![Ark för ett mål](efter/installningar-mal-ark.png)

**Granskning**
- Huvudsidan blandar tre former: länkrader (Mål, Mat, Inköp), sju kryssrutor direkt på sidan (Morgonregistrering), och **sex stora knappar** (Spara säkerhetskopia, Återställ, Importera, Kopiera instruktion, Exportera recept, Exportera historik). Allt har samma vikt.
- Varningen om rensad webbplatsdata och lagringsstatus ligger långt ner.
- **Mål** är ett långt formulär med **fyra separata Spara-knappar** och förklarande text mellan fälten. Det är svårt att se vilka målen *är*, eftersom de står i redigerbara fält.
- Övriga undersidor: [Mat](fore/installningar-mat.png), [Inköp](fore/installningar-inkop.png).

**Förslag**
- **Huvudbudskap:** säkerhetskopian – hur länge sedan, och knappen för att spara.
- Resten blir **grupperade rader med ikon, undertext med aktuellt värde och pil**: Plan och mål · Registrering och insikter · Import och export · Telefonen och appen. Morgonregistreringens kryssrutor och knapparna för import och export flyttar ett steg in.
- Lagring får ett diskret chip ”Åtgärda” när beständig lagring är av.
- **Mål** visar målen som rader med värdet till höger. Ett tryck öppnar ett bottenark med fälten och en Spara-knapp. Förklaringen står en gång, under gruppen.
- Mat och Inköp följer samma mönster i nästa steg.

---

## 5. Vad som inte ändras

- **Inga funktioner läggs till eller tas bort.** Allt som finns i dag finns kvar, ibland ett tryck längre in (se tabellen nedan).
- Färger, typsnitt, ikoner, menyn och tonen från designfasen.
- Datamodell, beräkningar, import och export.
- Kokläget, morgonregistreringen och bladen för måltider, extra och markerade dagar ([före](fore/koklage.png), [registrering](fore/registrering.png), [måltid](fore/maltidsblad.png)).

**Det som flyttar ett steg in**

| Vy | Flyttar till |
|---|---|
| Idag | + Extra, + Alkohol, Markera dag → arket **+ Lägg till** |
| Vecka | Markera, + Mellanmål, + Extra, + Alkohol → arket **+ Lägg till**. Dagar som varit fälls ihop. |
| Handla | Receptnamn under varje vara → val i menyn ⋮. Dela → ikon i sidhuvudet. |
| Recept | Redigera, Lägg till bild, Duplicera, Spara som min måltid, Arkivera → menyn ⋮. Instruktioner och Bra att veta → flikar. |
| Insikter | Tidigare förslag, Så räknas detta → rader med pil |
| Aktivitet | Vecka för vecka, Träningsprogram, Stegmål → rader med pil |
| Vanor | Veckorna bakåt → rad med pil |
| Mått | Formuläret → bottenark |
| Söndag, steg 1 | Förändringar, avvikelser och kommentarer → rader med pil |
| Inställningar | Morgonregistrering, import och export, lagring → egna undersidor. Varje mål → bottenark. |

**Nya sammanfattningar.** Några huvudbudskap och mätare visar tal som räknas fram ur befintlig data men inte visas i dag: veckans kcal per dag och pass i Vecka, ”16 av 17 varor kvar” i Handla, de fyra veckorna i Vanor, energi och protein mot målet som mätare. De skrivs som rena funktioner med tester när förslaget byggs. Inget av dem är en ny värdering.

---

## 6. Öppna frågor

1. **Ska + Aktivitet också ligga i arket + Lägg till** (som femte val), eller ligga kvar under Aktivitet på Idag? Förslaget har den kvar som en liten länk ”+ Pass”.
2. **Flikar i receptet:** bra vid spisen, men det blir ett tryck till för att se instruktionerna innan man börjar. Alternativet är att ha kvar allt efter varandra och bara flytta knapparna till menyn.
3. **Dagar som varit i Vecka:** ska de fällas ihop även under söndagsgenomgången, när man vill se hela veckan?
4. **Vanor, huvudbudskapet:** ”74 av 100 registrerade dagar” sammanfattar alla vanor. Om det känns för mycket som ett betyg kan huvudbudskapet i stället vara veckans punkter.
5. **Ordningen att bygga i.** Förslag: (a) byggstenarna som komponenter, (b) Insikter och söndagsgenomgången, (c) Idag och Vecka med + Lägg till, (d) Recept och Handla, (e) Vikt, Aktivitet, Vanor och Mått, (f) Inställningar. Mörkt läge kontrolleras i varje steg.

---

## 7. Skapa om bilderna

**Efter** (skisserna): koden finns i `skisskod/`. Den behöver paketet `@material-symbols/svg-400` i en egen mapp och Playwright:

```bash
SKISS_PAKET=<mapp med node_modules> node docs/design/runda2/skisskod/skisser.mjs docs/design/runda2/efter
```

- `komponenter.mjs` – de sju byggstenarna, stilmallen och graferna
- `skisser.mjs` – varje vy och bildtagningen

**PDF:en** skapas med `SKISS_PAKET=<mapp med node_modules> node docs/design/runda2/skisskod/dokument.mjs` (kräver paketet `marked`). Den läser README och bilderna, så den ska skapas om när de ändras.

**Före:** tas från den riktiga appen (`npm run dev`) med ett skript som först fyller appen med den påhittade datan. Skriptet ligger utanför repot. Bilderna är komprimerade till 128 färger för att hålla nere storleken.
