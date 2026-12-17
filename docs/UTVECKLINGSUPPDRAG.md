# Stadig · Utvecklingsuppdrag

**Samlad specifikation för kodagenten · 17 december 2026 · Utgåva 1**

## 01. Börja här

Du ska vidareutveckla den befintliga svenska appen Stadig i projektet `henriklabs/halsoapp`. Använd denna specifikation som beställning för en stegvis omarbetning. Allt du behöver från de tidigare granskningarna finns här. En illustrerad PDF med samma text är frivilligt stöd.

### Din första uppgift

1. Läs hela uppdraget, aktuell `CLAUDE.md`, `PRODUKTBRIEF.md`, `FASER.md`, `docs/BESLUT.md` och relevanta projektregler. Kontrollera gren, version, commit, lokala ändringar och senaste ändringslogg. Lämna pågående arbete orört.
2. Jämför med granskad version **0.12.0**, commit `eec2b090ee247153bdb791ba2ca32d66d71ebd85`. Kodställen nedan är ledtrådar i den versionen. Bedöm den faktiska kod du har framför dig.
3. Gör en kort lista över vad som är kvar, redan löst med prov, delvis löst eller avviker genom ett senare medvetet beslut. Behåll fungerande förbättringar. Redovisa verkliga målkonflikter innan du bygger om berörda delar.
4. Föreslå den första ännu olösta etappen i avsnitt 03. Följ projektets arbetssätt med plan, godkännande före filändringar och en fas per session så länge den regeln gäller. Redovisa berörda filer, risk för dataförlust, tester och vad du lämnar till senare.

**Första leveransen är en verifierad nulägesbild och en konkret plan för första etappen.** När den är godkänd ska du genomföra ändringarna och testa dem. Bygg vidare i samma projekt. Skapa ingen parallell app. Gör inga publiceringar på den här beställningen.

### Hur underlaget ska läsas

- **Fynd** avser återgivna prov eller kodgranskning i 0.12.0. Reproducera i din version innan du rättar.
- **Målbild** är den rekommenderade produktlösningen. **Godkänt när** är villkor som kan verifieras. Testtiderna är mål.
- **Senare** betyder utanför första leveransen. Använd exemplen som fiktiva testfall. Genomför alla skrivande prov i en isolerad profil.

## 02. Vad som ska ändras

Stadig hjälper en person att planera mat och träning, göra det som är aktuellt och förstå utvecklingen över tid. En vanlig dag ska gå att genomföra från Idag. Vid spisen, i butiken och under ett pass ska man kunna fortsätta där man var.

### Beslut som ersätter tidigare motstridiga förslag

| Område | Bygg så här |
|---|---|
| Huvudmeny | Fyra fasta flikar i ordningen **Idag, Vecka, Recept, Hälsa**. Detta ersätter det tidigare rådet om fem. |
| Inköp | Egen arbetsvy med ett direkt tryck från både Idag och Vecka. Behåll alla listfunktioner och den gamla adressen. |
| Uppföljning | Hälsa ersätter den synliga rubriken Utveckling. Byt den andra raden med fem flikar mot en översikt med namngivna rader. |
| Startsida | En viktig handling, nästa hållpunkt, fast inköpsväg och dagens plan. Inga fasta energi-, protein- eller stegindikatorer. Ingen permanent viktgraf. |
| Näring | Bevara beräkningar, historik, export och användarens mål. Visa detaljer vid aktivt val. Protein får ingen särskild prioritet som förval. |
| Uttryck | Utgå från koncept C, Bordet. Varm bakgrund, tydlig typografi, matfoto när det hjälper beslutet. Samma kvalitet ska fungera utan foto. |
| Planen spricker | Visa verkliga alternativ, till exempel en ledig portion eller ett kortare pass. Förhandsvisa konsekvenserna och erbjud Ångra. |

### Prioriteringsregel

Fråga för varje uppgift på första skärmen vilket beslut den förbättrar nu, vad som händer om den väntar och om underlaget går att lita på. Visa uppgifter för veckovis eftertanke vid uppföljningen. Behåll sådant som krävs för att förstå vad som sparas.

**Avstå från** en allmän plusknapp i mitten, en flik som heter Mer, flyttande menyval, nya dagliga frågeformulär, aktivitetsserier som straffar avbrott och en separat timer eller känslodagbok. Ett daterat plus i Vecka får finnas när avsikten är tydlig.

## 03. Byggordning och beroenden

Följ etapperna nedan. Dela en stor etapp i mindre granskbara ändringar vid behov. Koppla varje test och redovisad ändring till ett krav-ID. Utvärdera befintliga lösningar innan du skapar nya.

| Etapp | Leverans | Krav och avsnitt |
|---|---|---|
| E1 | Skydda återställning, export och bilder. | S1–S3 i 05 |
| E2 | Rätt passdatum, status och giltiga beräkningar. | D1–D3 i 06 |
| E3 | Samma portionsval och mängd från recept till logg. | P1–P3 i 07 |
| E4 | Säker veckokopiering, inköpsperiod och avbockning. | V1–V3 i 08 |
| E5 | Navigation, tillbaka, fokus, gemensamma komponenter och grundstil. | N1–N3 i 09, U1–U3 i 10 |
| E6 | Ny Idag, registrering och återkomst. | I1–I3 i 11, M1–M3 i 12 |
| E7 | Veckoplan, kyl och frys samt butiksläge. | W1–W2 i 13, B1–B3 i 14 |
| E8 | Recept, bildhantering och matlagning. | R1–R3 i 15, K1–K3 i 16 |
| E9 | Hälsa, träning, vanor, rapport och söndag. | H1–H3 i 17, A1–A3 i 18 |
| E10 | Reservmiddag med följdändringar och Ångra. | W3 i 13, sammanhängande prov i 19 |
| E11 | Slutlig kontroll och beslutsunderlag för leverans. | 19–20 |

**Inför varje etapp** ska tester för föregående etapper fortsätta fungera. Om ett avsnitt redan är löst, dokumentera beviset och gå vidare i planeringen.

**Viktigt vid E5.** Gör båda vägarna till inköpslistan användbara med korrekta datum innan Handla försvinner från bottenmenyn. Behåll fem i en mellanversion om det behövs. Behåll motsvarande ingångar till samtliga tidigare undersidor under hela övergången.

**Senare, egna beslut.** Direkt ZIP-import av bilder, fullständigt skafferiregister, ny näringsdatabas, ny träningsmotor och automatisk klocksynk ingår inte. Prioritera en användbar app med tillförlitliga uppgifter.

## 04. Tekniska gränser som ska bevaras

Arbeta inom befintlig Vite, React, strikt TypeScript, Dexie med IndexedDB, Vitest och PWA. Använd projektets svenska begrepp, befintliga datumfunktioner, återanvändbara komponenter och rena beräkningar. Anpassa kodkartan till aktuell version.

### Lagring och historik

- **Lokalt först.** Behåll full offlinefunktion efter första laddningen. Ingen ny server, extern statistik, externa typsnitt eller beroenden som kräver nät vid användning. Bevara basadressen `/halsoapp/`, hashadresser, manifest, uppdateringsflöde och giltig offlineomstart.
- **Privata uppgifter.** Använd enbart konstruerade testposter. Lägg inga riktiga loggar, hälsodata, säkerhetskopior eller privata foton i kod, dokumentation, CI-loggar eller publika testfiler.
- **Versioner.** Granskningen avser databasschema 8. Härled aktuellt schema ur `src/db/schema.ts`. Ny lagringsstruktur kräver versionsbeslut, migrering, lokal ögonblicksbild, import- och exportkontroll samt uppgraderingstest. En ändrad etikett kräver ingen datamigrering.
- **Historik.** Skydda lagade satser, uppätna portioner, genomförda pass, egna standardmåltider och tidigare program. Redigering av ett recept eller mål får aldrig tyst skriva om tidigare utfall. Förhandsvisa berörda framtida bokningar.
- **Sammanhållna ändringar.** Beräkna följderna före skrivning. Kontrollera att underlaget fortfarande stämmer vid bekräftelse. Använd transaktion och befintlig ändringslogg där det går. Ångra hela åtgärden. Ett avbrott ska lämna ett giltigt läge.

### Gemensam betydelse

Använd lokalt kalenderdatum `YYYY-MM-DD`, ISO-vecka med måndag först och ingen UTC-konvertering för kalenderdagar. Acceptera decimalpunkt och decimalkomma, visa svensk form. Bevara precision fram till visning. Okänt är `null`. Noll kan vara uppmätt. Planerad, lagad, uppäten, avstådd, obesvarad och uppskattad är skilda tillstånd.

Behåll importformat och äldre giltiga säkerhetskopior. Versionshantera nödvändiga formatändringar. Appen ska aldrig automatiskt ändra kostmål eller träningsbelastning.

## 05. E1 · Säkerhetskopior och bildskydd

### S1 · Stoppa ofullständig återställning före första skrivningen

**Fynd.** En annars giltig kopia saknade hela recepttabellen. Ersättning tilläts. I den isolerade profilen gick antalet recept från 13 till 0. En komplett kopia fungerade vid motsvarande prov.

Validera format, versionsnummer, obligatoriska tabeller och posternas nycklar mot **filens eget schema** före migrering. Skilj en saknad tabell från en giltig tom lista. Kontrollera därefter migrerat resultat mot målschemat, inklusive obligatoriska referenser och dubbletter. Respektera tillåtna historiska poster och dokumenterade undantag.

Visa antal som ersätts och vad som faller bort. Vid fel, namnge tabellen, spärra Ersätt och lämna databasen orörd. Kontrollera även i skrivfunktionen. Behåll ögonblicksbild och atomisk återställning. Gör en sparad intern kopia möjlig att exportera för räddning genom samma kontroller.

### S2 · Låt filen följa valt bildläge

Ändring mellan Med bilder och Utan bilder ska omedelbart ogiltigförklara väntande fil, delningsunderlag och gamla asynkrona svar. Skapa om filen innan den får delas. Visa faktiskt innehåll. En kopia med `bilder: false` får sakna bildtabeller. Behåll lokala bilder enbart för de recept-ID:n som följer med enligt befintligt avtal.

### S3 · Förhindra tyst bildbyte

En osäker träff, namnkonflikt eller ersättning av befintligt foto ska kräva eget val. Visa aktuell och föreslagen bild, hela filnamnet och tänkt recept. Tillåt manuell koppling utan namnbyte. Hantera original, miniatyr och referens tillsammans.

**Godkänt när** komplett, äldre giltig och avsiktligt bildfri kopia ger rätt resultat efter omstart. Saknad obligatorisk tabell, dubblett, trasig referens eller avbruten skrivning ändrar ingen verksamhetsdata. Växla bildläge i båda riktningar och läs den faktiska filen. Ett tvetydigt bildförslag ska lämna befintligt foto orört.

**Kodspår** `src/sakerhetskopia/format.ts`, `src/sakerhetskopia/databaskopia.ts`, `src/db/ogonblicksbild.ts`, `src/komponenter/SparaSakerhetskopia.tsx`, `src/vyer/recept/Bilder.tsx`, `src/recept/bildmatchning.ts`.

## 06. E2 · Träningsstatus och tillförlitliga värden

### D1 · Framtida pass ska aldrig räknas som utförda

**Fynd.** Med testdatum 17 december 2026 valdes måndag 21 december i Vecka, därefter plus, Aktivitet, Promenad och 30 minuter. Formuläret erbjöd I dag och I går. Exporten gav 21 december med status `genomford`.

Separera **Planera pass**, **Flytta pass** och **Registrera genomfört pass**. Visa valt datum i rubriken. Framtida datum tillåter planering. Flytt av ett planerat pass behåller `planerad`. Markering som klar kräver ett giltigt faktiskt datum senast i dag. Kontrollera även skrivvägen. Flagga äldre misstänkta poster för granskning utan automatisk ändring.

### D2 · Skydda beräkningar vid noll spridning

**Fynd.** Full fiktiv profil, konstant vikt 90 kg och intag 2 200 kcal i 28 giltiga dagar gav `NaN` i sammanvägningen. Kontrollera spridning innan invers varians beräknas. Använd en dokumenterad giltig reservberäkning med markerad källa eller lämna värdet okänt. Likadana observationer bevisar inte perfekt precision. Skydda serie, intervall, diagram, rapport och export.

### D3 · Skilj okänt från noll och plan från utfall

En registrerad lunch utan känd näring ska ge ”Lunch registrerad. Näring okänd.” Märk delsummor. I provet kunde Idag visa 1 120 kcal ätet och Vecka 1 810 med planerad middag. Namnge båda betydelserna även för skärmläsare. Utan referens fick 1 000, 6 500 och 10 000 steg samma fyllnad på 87 procent. Utelämna mätaren utan meningsfull skala.

**Godkänt när** ett planerat pass förblir planerat i export, statistik och efter omstart. Samtliga numeriska resultat är ändliga eller tydligt okända. Prova även noll steg, utebliven lunch, enbart okänd lunch och känd energi med okänt protein.

**Kodspår** `src/vyer/traning/Passblad.tsx`, `src/traning/pass.ts`, `src/db/traning.ts`, `src/insikter/forbranning.ts`, `src/plan/naring.ts`, `src/plan/veckoremsa.ts`, `src/lib/matare.ts`.

## 07. E3 · Portioner genom hela appen

Håll isär grundrecept, mängd som ska lagas, antal lådor och hur stor del man äter. Varje siffra ska ha en tydlig innebörd och följa med mellan vyerna.

### P1 · Ändra mängden jag lagar

**Fynd.** Receptsidan visade sex portioner efter två tryck på plus. Planera öppnades med grundreceptets fyra. Godkänn direkt gav 600 g på listan i stället för 900 g.

Skicka vald mängd till Planera och Börja laga. Räkna om fördelningen direkt. Använd samma underlag i Vecka, inköpslistan och kokläget. Separera en tillfällig ändring från redigering av grundreceptet.

### P2 · Fördela samma sats

Vid ändrat portionsantal ska användaren kunna skilja ”Laga mer eller mindre” från ”Fördela samma sats”. Om samma sats delas, bevara hela satsens näring och dela kända värden på nytt antal. Skala energi, protein, kolhydrater, fett och fiber med full precision. Okända värden förblir okända. Om ingredienserna ändrats på annat sätt måste näringen räknas om från tillförlitligt underlag eller markeras för granskning.

| Fiktivt prov | Antal | Råvara | Total energi | Per portion |
|---|---|---|---|---|
| Grundrecept | 4 | 600 g | 2 400 kcal | 600 kcal |
| Laga 50 procent mer | 6 | 900 g | 3 600 kcal | 600 kcal |
| Dela samma sats | 6 | 600 g | 2 400 kcal | 400 kcal |

### P3 · Skydda historik och lager

Ändra aldrig redan uppätna portioner. Stoppa minskning som går ut över bokade eller förbrukade portioner tills konflikten är löst. Lås rätt näringsvärden vid lagad sats. Loggad portionsstorlek justerar näringen enligt befintlig regel. Den ska inte skapa eller förbruka ytterligare lådposter.

**Godkänt när** samtliga tre rader stämmer i beräkning, UI och ny export. En loggad 1,5-portion av grundreceptet ger 900 kcal. Öppna originalet igen efter en tillfällig skalning och kontrollera fyra portioner.

**Kodspår** `src/vyer/recept/Receptsida.tsx`, `src/vyer/vecka/Tillagningsblad.tsx`, `src/recept/formular.ts`, `src/plan/tillagning.ts`, `src/plan/portioner.ts`.

## 08. E4 · Veckokopiering och rätt inköp

### V1 · Kopiera med hänsyn till vilka platser som är lediga

**Fynd.** Två kopieringar kunde ge sju måltider men två identiska tillagningar. Inköpet gick från 600 g till 1 200 g. Börja med måltiderna som faktiskt kan fyllas. Skapa därefter bara de satser och portionskopplingar som krävs. Bevara avsiktliga fristående tillagningar genom explicit val. Skydda både mot dubbeltryck och en ny körning efter att den första sparats.

Testa matlådor från söndag före källveckan. Måndag och tisdag får inte tappas tyst. Föreslå tillagning på rätt söndag eller visa vilka dagar som saknar mat. Kontrollera dubbletter, frysportioner och Ångra från både Vecka och söndagsflödet.

### V2 · Visa vilken period listan avser

**Fynd.** Från 17 december planerades en rätt den 21 december. Handla visade tomt för 17–20 december. Byte till 21–27 december gav tolv rader i provet, åtta att köpa och fyra att kontrollera hemma.

Idag öppnar aktiv lista. Vecka öppnar vald veckas datum. Efter planering ska direktlänken täcka tillagningsdatumet. Visa datum och eventuell skillnad mot aktiv lista. Erbjud att visa vald period eller behålla befintlig. Bevara pågående inköp vid byte. Koppla bekräftelser till relevant inköp så att förra veckans vara inte kvitterar nästa veckas behov.

### V3 · Bekräfta ökade mängder på nytt

Spara jämförbar kvantitet, enhet och sammanhang när en vara bockas av eller markeras hemma. Vid ökning från 600 g till 900 g ska raden återkomma med ”Behovet har ökat med 300 g” och kräva bekräftelse. Vid okänd tidigare mängd, oförenlig enhet eller osäkert överlapp, fråga på nytt. Behåll egna varor och separera oförenliga enheter.

**Godkänt när** upprepad kopiering ger samma inköp och antal objekt. Byt period fram och tillbaka, ändra mängd, ångra och ladda om. Samma period ska behålla rätt status utan att dölja nya behov.

**Kodspår** `src/plan/maltider.ts`, `src/plan/inkopslista.ts`, `src/db/inkop.ts`, `src/db/typer.ts`, `src/vyer/sondag/Sondagsgenomgang.tsx`.

## 09. E5 · Navigation som minns var jag var

### N1 · Fyra huvudflikar och separata arbetsvyer

| Namn | Ansvar | Teknisk utgångspunkt |
|---|---|---|
| Idag | Genomföra och registrera dagen | `#/idag` |
| Vecka | Mat, pass, tillagningar och fördelning mellan dagar | `#/vecka` |
| Recept | Söka, spara, importera, planera och laga | `#/recept` |
| Hälsa | Trender, mål, träning, mått, vanor och rapporter | Behåll `#/utveckling` och dess underadresser |
| Inköpslista | Butiksläge med egen adress och tydlig retur | Behåll `#/handla` utanför huvudmenyn |

I den granskade koden används `FLIKAR` för att skapa typen `Flik` och listan över giltiga vyer. Om Handla bara tas bort där kan en tidigare fungerande länk hamna på Idag. Skilj huvudflikar från giltiga destinationer. Bevara djupadresser för bland annat kyl, rapport, import, söndag, inställningar och kokläge. Uppdatera även CSS som har fem fasta kolumner.

### N2 · Bevara sammanhang

Flikbyte under samma besök ska minnas vald vecka, söktext, filter, öppet recept, skrolläge och vald undersida i Hälsa. Ett nytt tryck på redan vald flik får gå till dess översikt. En uttrycklig länk med datum eller objekt har företräde. Rensa ogiltigt läge om objekt saknas eller efter återställning.

### N3 · Förutsägbart Bakåt

Stäng översta dialogen först. Fråga vid risk för förlorad inmatning. Återvänd sedan till rätt ursprung, dag och position. Vid direktstart av lista utan föregående sida leder Stäng till Idag. Dölj huvudmenyn i kokläge, butiksläge och fokuserade arbetsflöden. Ge dem en tydlig utgång. Markera aktuell flik på vanliga undersidor.

**Godkänt när** Aktivitet återöppnas efter flikbyte, Vecka behåller vald vecka, Recept minns detalj och lista. Bakåt från passpanelen stannar först på Idag. Testa varje gammal adress vid direktstart och offlineomladdning.

**Kodspår** `src/app/navigering.ts`, `src/app/Bottenmeny.tsx`, `src/app/App.tsx`, `src/komponenter/Blad.tsx`.

## 10. E5 · Visuell riktning och tillgänglighet

### U1 · Gör det tydligt vad som är viktigast

Låt en huvuduppgift dominera varje situation. Vid matval kan ett stort relevant foto följas av rättens namn, aktiv tid, total tid, portioner och en tydlig knapp. För en påminnelse eller ett pass räcker typografi och en väl avgränsad handling. Använd luft och tunna avdelare mellan rader som hör ihop. Undvik flera lika starka kort, dubbla rubriker, dekorgrafer och etiketter på varje rad.

### U2 · Föreslagna gemensamma stilvärden

| Del | Riktvärde i ljust läge |
|---|---|
| Bakgrund och text | Varmt papper `#FFFBF4`, huvudtext `#291F1A`, sekundär text `#584F48` |
| Handlingar och status | Primär `#AE3A20` med vit text, länk `#9F341D`, bekräftelse `#235848`. Fel har text och egen symbol. |
| Rubriker | Fraunces för stora namn och lugna rubriker, cirka 30–34 CSS-pixlar. Lokal serifreserv om typsnitt saknas. |
| UI och siffror | Inter, normalt 16 CSS-pixlar i brödtext. Tydliga måttenheter och stabila sifferbredder. |
| Rytm | Börja med 16–20 pixlars sidmarginal, 8–12 inom en grupp och 20–28 mellan grupper. Anpassa efter innehåll. |

Lägg stilvärden centralt, inte i varje vy. Använd lokala typsnitt med nödvändiga licenser. Behåll mörkt läge, skapa egna mörka färgpar och mät kontrast i båda lägen. Ingen extern hämtning vid körning.

### U3 · Bygg för hand, tangentbord och skärmläsare

Sikta på minst 48 × 48 CSS-pixlar för viktiga tryckytor och minst 4,5 till 1 i brödtextkontrast. Ge ikoner namn. Använd semantiska länkar och knappar, synligt fokus och text utöver färg. Håll fokus i öppna dialoger och lämna tillbaka det vid stängning. Stöd Escape, Bakåt och piltangenter i kvarvarande riktiga flikrader. Respektera minskad rörelse.

**Godkänt när** 320, 360, 390 och 430 pixlars bredd samt förstorad text upp till 200 procent fungerar. Låt raden växa eller brytas vid behov. Ta bort det nuvarande taket på 3,6 vw för fliktext om det hindrar förstoring. Tangentbord, säkra skärmkanter och fasta knappar får inte täcka innehåll.

## 11. E6 · Idag ska välja vad som är relevant

### I1 · En stabil sida med en växlande huvuduppgift

Behåll samma grova ordning. Datum och inställningar, aktuell uppgift, namngiven inköpsväg med period, dagens måltider och aktivitet, tidigare uppgifter och ändringar. Gör vägen till Inköpslista synlig utan skroll vid normal text på vanliga mobiler. Krymp bilden först på kort skärm. Lägg inga fasta rutor med näringsmätare eller tom träningsstatistik ovanför planen.

### I2 · Regler för vad som får ta huvudplatsen

1. Bevara pågående arbete som användaren just valt. Vid återkomst till Idag kan man återuppta kokläge eller inköp. En gammal pausad söndagsgenomgång får inte blockera dagen.
2. Visa en tidskritisk förberedelse som påverkar nästa måltid, exempelvis ”Ta fram en låda chili”. Koppla till rätt portion. Avvisa, flytta och utför är skilda handlingar.
3. På morgonen erbjud registrering. Vid nästa aktuella måltid visa Laga, Värm eller Registrera beroende på verklig status. Låt ett närmare planerat pass få företräde när det är mer aktuellt.
4. Efter tillagning visa det som återstår att fördela eller lägga undan. När uppgifterna är klara får skärmen avslutas med ”Klart för i dag” och en väg att ändra något.

### I3 · Undvik falska antaganden

Använd en testbar funktion med lokal dag, tid, plan, status och valda inställningar. Den ska kunna svara med en huvuduppgift, skäl och rätt åtgärd. Bygg vidare på befintliga påminnelser. Om planerad klocktid saknas, använd försiktig ordning efter del av dagen och manuell väg till hela planen. Ändra aldrig historik på grund av klockslag.

**Godkänt när** en obekräftad frukost finns kvar under Tidigare i dag klockan 18 medan en relevant middag visas först. Vikt eller steg upprepas inte efter Spara. En genomförd uppgift lämnar plats åt nästa. Vid tom plan erbjud Välj middag och Registrera pass. Efter fem dagars uppehåll går det att använda dagens plan utan att fylla luckor.

**Kodspår** `src/vyer/Idag.tsx`, `src/vyer/IdagPlan.tsx`, `src/vyer/IdagRutor.tsx`, `src/plan/paminnelser.ts`, `src/plan/maltider.ts`.

## 12. E6 · Morgonregistrering och första besöket

### M1 · Kort panel från nederkanten

Behåll den befintliga registreringslogiken. Öppna en kompakt panel med fokus i viktfältet, numeriskt tangentbord, dagens datum för vikt och gårdagens datum för steg. Enter går från vikt till steg. Spara ska vara synlig och nåbar med tangentbordet öppet. Vid stor text kan panelen bli en helskärmsvy med intern skrollning.

För en ny användare visas först **Vikt i dag** och **Steg i går**. Förlägg ork, sömn, hunger, mättnad, anteckningar och markeringar till frivillig fördjupning. Respektera tidigare aktiva inställningar, valda vanor och kopplingar. Undvik att fråga om något som redan loggats. Använd Ork när frågan gäller upplevd energi och håll isär detta från kcal.

### M2 · Gör det tryggt att bara fylla i en sak

Spara ett enda ifyllt värde. Skilj tomt, oförändrat, noll och aktiv radering. En komplettering får inte tömma det andra värdet eller dolda fält. Visa valideringsfel intill rätt fält och behåll inmatning. Efter Spara stängs panelen, en kompakt rad visar vad som sparats med Ändra och dagens nästa uppgift får utrymme.

**Prov.** Lås testdagen till 17 december. Skriv 85,4 och sedan 6 500 steg. Kontrollera den 17 respektive 16 december. Upprepa med decimalpunkt, enbart steg, noll steg och tidigare sparad vikt. Prova även över lokal midnatt. Visa datum tydligt om dagen ändras under inmatning. Kontrollera efter omstart.

### M3 · Första start och återkomst

Behåll förklaringen om lokal lagring. Erbjud Välj middag, Registrera morgonen eller Återställ kopia. Profil- och programuppgifter får efterfrågas när en vald funktion behöver dem. Gör tomma vyer användbara utan fabriksmål. Lägg förklaringar om exempeldata där de behövs och låt användaren ta bort exemplen.

**Godkänt när** rätt datum sparas med en eller två uppgifter. Arbetsmålet är under 20 sekunder i median under fem normala morgonprov från öppnad app till sparat. Mät på telefon innan det kallas uppnått.

**Kodspår** `src/vyer/Registrering.tsx`, `src/db/dagslogg.ts`, `src/db/morgonfalt.ts`, `src/vyer/Onboarding.tsx`, `src/app/tangentbord.ts`.

## 13. E7 och E10 · Vecka, lager och reservmiddag

### W1 · Visa arbetet som veckan kräver

Visa vald vecka, datumintervall, planerade tillagningar och pass samt när färdig mat finns. Gör det lätt att se vilka kvällar som kräver matlagning. Visa i dag och framåt först i pågående vecka. Låt användaren öppna en dag för alla måltider, pass och ändringar. Behåll historik och tidigare veckor. Flytta förklaringar av färgprickar, detaljerade näringssummeringar och loggkvalitet från huvudytan till fördjupning.

Planera börjar med Måltid och Träningspass. Behåll Kopiera, standardfrukost, matsalsdagar och import. När ett datum redan är valt följer det med. En vecka med endast träning har en plan. Visa ”Inga måltider planerade” när det är just maten som saknas.

### W2 · Gör befintlig mat användbar

Visa Kyl och frys från Vecka och vid byte av middag. Skilj tillgänglig, framtida, bokad, uppäten och kastad portion. En låda med en framtida bokning är inte fritt lager. Visa vad som blir ledigt om en bokning flyttas. Behåll befintliga regler för upptining och datum.

### W3 · Reservmiddag efter att grundflödet fungerar

Erbjud ”Välj något enklare” när det finns ett verkligt alternativ. Prioritera ledig mat. Visa före Spara vilka måltider, tillagningar, passkonflikter, frysportioner och inköp som berörs. Om ingen lösning finns, erbjud eget byte eller behåll planen.

**Prov.** Onsdagens tillagning av tre portioner skulle räcka onsdag–fredag. En ledig chili finns i frysen. Ta chili på onsdag, flytta tillagningen till torsdag, behåll torsdag och fredag som middagar och lägg den tredje portionen i frysen. I samma inköpsperiod ändras inget råvarubehov.

**Godkänt när** förhandsbild och sparat resultat stämmer. Ångra återställer allt. Om torsdag är upptagen, tillagningen redan lagad eller chilin bokad på måndag ska appen stoppa eller förklara konflikten före ändring. Testa även byte över periodgräns.

**Kodspår** `src/vyer/vecka/Veckoplan.tsx`, `src/vyer/vecka/KylFrys.tsx`, `src/plan/andringar.ts`, `src/plan/tillagning.ts`, `src/plan/portioner.ts`.

## 14. E7 · Inköpslistan som egen arbetsvy

### B1 · Gör det lätt att komma in

- Från Idag ska länken heta **Inköpslista** och visa datum samt hur många varor som återstår. Den finns även vid tom lista så att egna varor kan läggas till.
- Från Vecka ska vald period följa med. Ge en direktväg från sparad tillagning och från söndagens inköpssteg. Samma uppgifter används i alla ingångar.
- Förhandsvisning för en annan period ska inte tyst ändra den aktiva listan. Vid avvikelse ska det framgå om man tittar på en annan vecka eller byter aktiv inköpsperiod.

### B2 · Skydda den som står i butiken

Visa rubrik, period, kvar att köpa och separat antal att kontrollera hemma. Behåll egen gångordning, egna varor, återkommande varor, basvaror, gruppering, enhetsomräkning, dela och Ångra. Hela varuraden ska gå att trycka på. Undvik hopp när någon bockar av en vara. Den sista raden ska kunna nås ovanför Lägg till vara.

Gör det möjligt att se vilka rätter som kräver en vara. Öppna relevant recept med återgång till samma rad. Behåll avbockningar och datum efter omstart. Dölj analys, betyg, viktfrågor och störande uppdateringar under arbetet. Inga nya nätkrav.

### B3 · Fel och tomma lägen

Förklara om perioden saknar planerade tillagningar, allt redan är avbockat, ett recept saknas eller enheten behöver granskas. Visa ”Visa nästa veckas inköp” vid en relevant plan i annan period. En ändrad avbockad mängd följer V3. Förklara konsekvensen innan en lista nollställs.

**Godkänt när** en person med en hand kan öppna listan från Idag med ett tryck, bocka av, ångra, se ett recept och fortsätta på samma plats i flygplansläge. Kontrollera även att Kolla hemma inte räknas dubbelt, att en period inte ärver fel kvittens och att en egen rad överlever flikbyte.

**Kodspår** `src/vyer/Handla.tsx`, `src/db/inkop.ts`, `src/plan/inkopslista.ts`, `src/vyer/sondag/Sondagsgenomgang.tsx`.

## 15. E8 · Recept, sökning och import

### R1 · Visa mat direkt

Recept är en egen destination för spontan sökning, favoriter och import. Låt sökfält, filter och minst en valbar rätt synas på första skärmen när det finns recept vid 390 × 844 och normal text. Flytta långa exempeltexter och stora kategorirutor längre ned. Vid tomt bibliotek erbjud Importera och Skapa recept.

Visa bild när en relevant bild finns. Utan bild ska typografi, namn och tider bära raden. Behåll favoriter, kategorier, taggar, betyg, receptkälla, portionsstorlek och näringsstatus. Noll träffar ska visa aktiva villkor och ett enkelt sätt att ta bort dem.

### R2 · Två olika tidsbehov

| Snabbval | Urvalsregel |
|---|---|
| Klart på 30 min | Känd total tid över noll och högst 30 minuter. Använd aldrig aktiv tid som ersättning här. |
| Lite jobb | Känd aktiv tid högst 20 minuter. Visa alltid total tid eller ”Total tid okänd”. |
| Favoriter | Användarens markerade recept. Ett högt betyg skapar inte automatiskt en favorit. |

I urvalet med tio pilotrecept klarade sju gränsen för aktiv tid, två gränsen för total tid och alla tio proteinfiltret. Behåll protein och övriga näringsfilter i Filter. Visa det valda värdet på sökträffarna när det är ett aktivt kriterium. Ett generellt makromål ska inte ta över receptlistan.

### R3 · Importera och byt utan att tappa arbetet

Behåll JSON-import, export, förhandsgranskning, dubblettval och källor. Förändra inga format i onödan. Vid bildimport ska osäkra träffar prioriteras enligt S3. Vid receptval från Vecka ska dag och måltid följa med. Avbryt ska återgå utan ändrad bokning. Från biblioteket ska samma recept kunna användas direkt.

**Godkänt när** 20 min aktivt och 155 min totalt bara klarar Lite jobb av tidsvalen. 20 och 30 klarar båda. 20 med okänd total tid får ingen utfästelse om 30 minuter. Sökning, filter och skrolläge överlever detaljvy och återgång.

**Kodspår** `src/vyer/recept/Receptlista.tsx`, `src/recept/genvagar.ts`, `src/recept/lista.ts`, `src/recept/import.ts`, `src/vyer/Import.tsx`.

## 16. E8 · Receptsida och kokläge

### K1 · Två tydliga vägar från receptet

Visa namn, foto när det tillför något, aktiv och total tid, grundrecept och valt antal portioner. Ha Planera och Börja laga tillgängliga när användaren skrollar. Ge den mest relevanta handlingen högst visuell vikt. Från ett valt datum kan knappen heta ”Lägg till på måndag”. Visa näring per portion på begäran, med källa och osäkerhet.

I kokläget ska en stor instruktion, stegnummer, relevanta ingredienser och Föregående eller Nästa dominera. Behåll skärmlås där enheten stöder det. Förklara när skärmen kan släckas. Återuppta rätt steg och rätt sats efter avbrott. Om receptet ändrats ska användaren få välja om det är lämpligt att fortsätta.

### K2 · Märk mängder korrekt

**Fynd.** När grundreceptets 20 g olja skalades till 30 g stod 17 g och 3 g kvar i två instruktioner samtidigt som 30 g syntes i båda stegen. Visa ”Totalt i receptet” där exakta stegmängder saknas. Markera att fri instruktionstext gäller grundreceptet när den inte kan skalas säkert.

Vid säkra strukturerade kopplingar blir samma fördelning 25,5 g och 4,5 g. Ändra inte ugnstemperaturer, tider eller andra siffror genom generell textersättning. Koppla på stabil identitet när det finns stöd. Ordet tomat ska inte ensamt koppla in både tomatpuré och krossade tomater.

### K3 · Samma avslut oavsett ingång

Länka till planerad tillagning när den är entydig och bekräfta vid konflikt. Om ingen sats finns erbjud att spara tillagningen eller bara avsluta läsningen. Vid Lagat bekräftas faktiskt antal och fördelning. Markera aldrig maten som uppäten automatiskt. Gör betyg frivilligt efter måltiden.

**Godkänt när** samma planerade rätt från Idag, Vecka eller Recept uppdaterar en enda sats. Dubbeltryck på Klar skapar ingen extra sats. Backa, återuppta och slutför offline. Kontrollera att frys, bokningar och faktisk konsumtion stämmer.

**Kodspår** `src/vyer/recept/Koklage.tsx`, `src/recept/steg.ts`, `src/recept/skalning.ts`, `src/vyer/vecka/Tillagningssida.tsx`.

## 17. E9 · Hälsa, träning och vanor

### H1 · En översikt med begripliga ingångar

Ersätt Insikter, Vikt, Aktivitet, Vanor och Mått som horisontell undernavigation. Samla i stället ämnena i rader med kort sammanfattning och en tydlig väg till detaljer, vald period och historik. Behåll åtkomst till befintliga insikter, förslag, mål och egna program. Lägg relevanta insikter vid rätt ämne. Teknik och lagring ligger i Inställningar.

| Ingång | Vad man hittar där |
|---|---|
| Träning | Planerade och genomförda pass, program, simning, tester, historik, nästa pass |
| Vikt och mått | Vägningar, trend, mätningar och ändring av en felregistrering |
| Steg | Jämförbara perioder, antal registrerade dagar och frivilligt mål |
| Vanor | Valda vanor, gjort, avstått, obesvarat, paus och historik |
| Veckorapport | Samma rapport och period som vid ingång från Vecka |

### H2 · Låt hälsomålet skifta

En planerad aktivitet kan vara dagens viktigaste uppgift. Erbjud Klar, Korta och Flytta. Behåll planerad mängd separat från utfall. En promenad på 20 i stället för 30 minuter ska kunna registreras ärligt. Vanor, ork och sömn ska vara valbara och kunna pausas utan att historik raderas. Vid träningsfokus kan träningsutveckling få första platsen i Hälsa.

### H3 · Presentera vad underlaget faktiskt visar

Visa en ensam vägning som ett värde. Visa vikttrend och förändringstakt enligt de skilda befintliga reglerna. I granskad version kräver takten minst tio vägningar med minst 14 dagars spann under 21 dagar. Visa datatäckning per mått, exempelvis ”Snitt för 4 registrerade dagar”. Låt prognoser, förbränning och antaganden ligga i fördjupning.

**Godkänt när** nya och gamla användare når samtliga funktioner, även via äldre länkar. Visa inga tomma grafer, falska mål, ogrundade samband eller nollor som ersättning för okända observationer.

**Kodspår** `src/vyer/Utveckling.tsx`, `src/vyer/traning/Aktivitetsflik.tsx`, `src/vyer/traning/Vanflik.tsx`, `src/insikter/konstanter.ts`.

## 18. E9 · Söndag, rapport och återkomst

### A1 · Behåll det sammanhängande veckoflödet

| Steg | Tid att pröva | Resultat |
|---|---|---|
| Veckan | 2 min | Relevant trend, pass och vad som går att bedöma |
| Rapport | 1 min | Förhandsgranska och välj vad som ska delas |
| Planering | 5 min | Utnyttja portioner, kopiera fungerande dagar, fyll luckor |
| Inköp | 1 min | Kontrollera datum, förändringar och rätt lista |
| Kopia | 1 min | Visa bildläge, exportera och erbjud kontroll av filen |

Tiderna är förslag för en vanlig vecka. Tillåt att ett steg hoppas över och att arbetet pausas. Behåll steg, aktuell vecka och svar vid byte till Vecka, Inköpslista eller Import. Visa en tydlig Fortsätt-länk vid återkomst. En pausad genomgång får aldrig bli ett krav för att använda dagens vy.

### A2 · Rapportera begripligt

Använd ”Trend hittills” med datum för en pågående vecka. Skilj planerat, genomfört, uppskattat, helt okänt och delvis känt. Visa exempelvis ”5 vägningar och 2 dagar med full matlogg”. Redovisa proteinunderlag separat. Förklara om indata för en uppskattning nästan bara gäller vardagar. En utebliven lunch ska inte underkänna en vägning. Behåll gällande regler för vilka dagar som ingår i en måljämförelse.

### A3 · Användaren styr vad som lämnar telefonen

Behåll veckorapport i Markdown och befintlig export. Låt användaren se och välja bort privata anteckningar innan rapporten delas. Inga automatiska utskick. En skapad fil, en påbörjad delning och en återläst verifierad kopia är skilda händelser. Säg inte att kopian är kontrollerad förrän den faktiskt är det.

**Godkänt när** stegen kan pausas och återupptas efter omstart, även på steg två. Prova söndag–måndag och en veckogräns vid nyår. Säkerställ att upprepad kopiering förblir säker och att fel eller avbruten delning inte förlorar arbete. Tidmål för hela provet är cirka tio minuter.

**Kodspår** `src/sondag/flode.ts`, `src/vyer/sondag/Sondagsgenomgang.tsx`, `src/vyer/sondag/Veckosammanfattning.tsx`, `src/rapport/markdown.ts`, `src/rapport/veckodata.ts`.

## 19. E11 · Sammanhängande godkännandeprov

Följande prov kompletterar villkoren i varje avsnitt. Automatisera stabila steg mot det byggda resultatet med fiktiva data. Gör även manuella prov på telefon. Skriv för varje prov vad som faktiskt observerades, version och miljö. Markera väntande telefonprov som oprövade.

| ID | Uppgift | Förväntat utfall |
|---|---|---|
| T01 | Öppna en äldre giltig profil, uppgradera, exportera och återläs i ren testprofil. | Bevarade data, bilder, länkar och inställningar. S1–S3 klarar även skadade filer. |
| T02 | Öppna efter fem dagars paus, registrera bara steg och ändra därefter vikten. | Rätt datum och inga raderade värden. Dagens plan syns direkt efteråt. |
| T03 | Planera måndagens promenad från torsdag. Flytta den och registrera senare kortare tid. | Rätt plan och datum. Enbart utfört pass i utfall. Ingen dubblett. |
| T04 | Importera ett fiktivt recept, välj sex i stället för fyra, planera nästa vecka, öppna inköp. | Rätt period, en tillagning, 900 g. Lager, inköp och kokläge stämmer. |
| T05 | Bocka av 600 g, höj till 900 g, byt period, återgå och ångra. | 300 g ökning syns. Ingen tyst kvittens eller förlorad egen vara. |
| T06 | Avbryt kokläget, fortsätt och dela samma sats i sex lådor. | Rätt steg och näring, samma råvaror. Ingen påhittad konsumtion. |
| T07 | Kopiera en vecka två gånger och byt middag mot en ledig frysportion. | Inga extrasatser. Bokade portioner skyddas. Hela bytet kan ångras. |
| T08 | Registrera lunch utan näring och prova konstant serie enligt D2. | Synlig registrering, rätt delsummor, inga ogiltiga tal i rapporten. |
| T09 | Gå från söndagsflödet till listan, avbryt och återuppta offline. | Rätt steg, period och status. Ändrat bildval påverkar verklig fil. |
| T10 | Använd Bakåt i dialog och byt flik mitt i sökning och hälsoundersida. | Föregående sammanhang bevaras. Giltiga gamla länkar fungerar. |

**Särskild kontroll.** Testa en helt tom profil, en äldre profil och en innehållsrik profil utan bilder. Verifiera dessutom hur appen återhämtar sig efter fel vid lagring eller uppdatering. Gör aldrig ett raderande prov i användarens installation.

## 20. Leveranskrav och beslut efter prov

### Kontroll före varje leverans

- Följ repots verktygsversioner. Vid granskningen använde CI Node 22. Installera med `npm ci` i ren arbetskopia vid behov. Kör `npm run lint`, `npm test` och `npm run build`. Prova produktionsbygget med `npm run preview` under rätt basadress. Ange vilka kontroller som körts och exakta resultat.
- Skriv tester för beräkningar, databasuppgraderingar och berörda flöden. Visa att varje ny felkontroll fångar ursprungsfelet där det går. Låt inte ett godkänt enhetstest ersätta prov genom flera vyer.
- Prova Android med Chrome och installerad PWA. Kontrollera liten och stor text, ljust och mörkt läge, TalkBack, tangentbord, en hand, Bakåt, flygplansläge efter omstart, skärmlås, delning, filval och uppdatering under pågående arbete.
- Uppdatera beslut, dokumentation, version och `src/app/nyheter.ts` enligt aktuella reporegler. Kontrollera relevanta importanvisningar och exempel vid formatändring. Separera publiceringsbeslut från lokal implementation. Push till main publicerar i det granskade arbetsflödet.

### Vad måste bevisas för fyra flikar?

Från Idag och Vecka ska rätt inköp nås med ett tryck. Från Recept och Hälsa accepterar förslaget upp till två tryck via Idag. Fem flikar har kortare väg där. Fyra ger 25 procent större bredd per plats. Tre skulle gömma både bibliotek och inköp. Namnet Hälsa behöver prövas mot Utveckling.

Pröva samma uppgifter med fyra och med förbättrade fem flikar. Håll innehåll och genvägar lika. Be någon hitta butikens varor, en tidigare rätt, steghistorik och måndagens simpass utan att nämna menyval. Anteckna första tryck, fel, omtag och tid. Behåll fem om listan ofta missas eller kräver omvägar i vardagen. Dokumentera utfallet.

### Svara efter varje etapp på enkel svenska

Redovisa ändrade krav-ID:n och filer, tester med resultat, datarisker och återgång, korta telefonprov, kvarstående hinder och nästa etapp. Markera vad som är byggt, vad som bara föreslås och vad som faktiskt är verifierat. Ett kvarvarande fel som kan radera data eller registrera fel utfall blockerar publicering.
