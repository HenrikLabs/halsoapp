# Insikter och bättre intagsdata – specifikation

> Underlag för fas 7b (bättre intagsdata) och fas 7c (insikter). Läs hela filen och `docs/DESIGNPRINCIPER.md` innan du planerar.
> Besluten här är tagna tillsammans med användaren. Avvikelser går bra, men motivera dem och logga dem i `docs/BESLUT.md`.

---

## 1. Syfte och principer

Appen ska inte bara samla data. Den ska förstå utvecklingen och hjälpa användaren att fatta bättre beslut. Arbetet delas så här:

- **Appen räknar.** Takt, förbränning, förväntad utveckling, platåer, prognoser och observationer. Exakt, direkt och utan att något behöver kopieras.
- **AI-coachen tolkar.** Varför det går som det går, recept, veckomenyer och fördjupad kunskap. Coachen får appens färdiga beräkningar i veckorapporten och behöver inte räkna själv.

**Principer:**

1. **En sluten loop.** Plan → mätning → uppskattning → förslag → godkännande → utvärdering av förslaget → ny plan. Varje godkänd ändring utvärderas efter några veckor.
2. **Appen föreslår, användaren bestämmer.** Inget ändras automatiskt.
3. **Konsekvens före exakthet.** Uppskattningarna behöver inte vara exakta, men de ska vara konsekventa. Ett systematiskt fel i intaget tas upp av förbränningsuppskattningen (se 4.3).
4. **Ärlig osäkerhet.** Resultat visas som intervall. När underlaget är för svagt säger appen det i stället för att gissa.
5. **Saknade data gissas aldrig.** Dagar utan tillräckliga uppgifter räknas inte med i analysen.
6. **Tonen följer `DESIGNPRINCIPER.md`.** Neutral och saklig, inga värdeladdade färger och inget dömande språk.

---

## 2. Fas 7b – Bättre intagsdata

Målet är att komma så nära sanningen som möjligt **utan vägning**, med så få tryck som möjligt.

### 2.1 Portionsstorlek

- När en måltid bekräftas eller registreras kan användaren välja **¾, 1, 1¼ eller 1½ portion**. Förvalt är 1.
- Appen minns det senaste valet per recept och föreslår det nästa gång.
- Näringen räknas om utifrån vald storlek. Portionsförrådet påverkas inte, eftersom en portion fortfarande är en portion i kylen.

### 2.2 Överhoppad måltid

- **"Åts inte"** ska kunna väljas med ett tryck överallt: i morgonregistreringen, i Vecka och på Idag.
- En överhoppad måltid räknas som **känd: 0 kcal**, inte som saknad. Dagen kan alltså vara komplett trots att en måltid hoppades över.

### 2.3 Mina måltider

- Användarens standardmåltider (till exempel "Proteinshake") visas **först** när en måltid ska väljas.
- **"Spara som min måltid"** finns på varje registrerad måltid och i receptvyn.
- Det ska gå snabbt att ändra kcal och protein på en egen måltid. Tips i gränssnittet: "Väg en gång, aldrig mer". Användaren kan väga en återkommande måltid en enda gång och ange exakta värden.

### 2.4 Extra: snacks, godis, efterrätt och dryck

- Knappen **"+ Extra"** finns för varje dag, på Idag och i Vecka.
- **Kategori:** snacks och godis, efterrätt, dryck (inte alkohol), annat.
- **Storlek:** litet (~150 kcal), mellan (~300 kcal) och stort (~500 kcal). Värdena kan ändras i inställningarna och märks som uppskattade.
- En kort text är valfri, till exempel "chips".
- Det ska gå att registrera flera extra samma dag.
- **Mål:** högst tre tryck.

### 2.5 Alkohol

- Egen knapp **"+ Alkohol"** med snabbval och antal:
  - Öl 33 cl (~140 kcal)
  - Öl 50 cl (~215 kcal)
  - Vin, glas 15 cl (~120 kcal)
  - Drink (~180 kcal)
  - Sprit 4 cl (~95 kcal)
- Värdena kan ändras i inställningarna och märks som uppskattade.
- Alkohol redovisas separat i näringen och i veckorapporten ("Alkohol: 4 enheter ≈ 620 kcal").
- Vanan "alkoholfri dag" (fas 7) räknas automatiskt utifrån registreringarna när det går.

### 2.6 Rester som lunch

- När en tillagning fördelas ska förslaget kunna fylla **luncher** och inte bara middagar.
- Luncher fylls bara på dagar utan matsal enligt veckomallen.
- I veckomallen anger användaren vilka dagar lunchen normalt är "rester hemifrån". Det blir aktuellt efter flytten till Sverige.

### 2.7 Markera dagar och perioder

- **Taggar:** sjuk, resa, fest/julbord, hård träning, dålig sömn, salt mat, annat (med fritext).
- En tagg kan sättas på en dag eller på en period. Ett tryck i dagsvyn eller i registreringen.
- **Räkna bort från analysen:** varje tagg har en inställning för det. Förvalt är ja för *sjuk* och *resa*, och nej för de andra. Taggarna förklarar då bara variationer.
- Taggarna syns som diskreta markeringar i viktgrafen och följer med i veckorapporten.

### 2.8 Betyg efter matlagning

- När användaren trycker **Klar – lagad** visas "Hur blev den?" med 1–5 stjärnor och en valfri anteckning. Det går att hoppa över.
- **Påminnelse:** Har ett lagat recept inte fått betyg visas dagen efter en lugn rad på Idag: "Hur smakade kycklinggratängen i går?" Ett tryck sätter betyget. Raden visas en gång och försvinner annars av sig själv.

### 2.9 Dela inköpslistan

- **"Dela lista"** i Handla skickar listan som ren text via delningsmenyn, sorterad efter kategori, utan avbockade varor.
- Listan i appen ligger kvar så att användaren kan bocka av hemma och dubbelkolla.

### 2.10 Bättre receptvärden från AI-coachen

`docs/AI-INSTRUKTION.md` uppdateras så att coachen:

- räknar näringen **per ingrediens** utifrån en riktig näringsdatabas (Livsmedelsverkets livsmedelsdatabas eller Matvaretabellen), med rå vikt för varje ingrediens
- anger källan i receptets fält för källa
- följer reglerna för ingrediensnamn och rimlighetskontrollen

### 2.11 Datakvalitet per dag

Varje dag får en status för analysen:

- **Komplett:** vikt registrerad, och alla huvudmåltider är bekräftade med näring (känd eller uppskattad) eller markerade som "åts inte". Dagen har ingen tagg som räknas bort.
- **Delvis:** något saknas, men dagen kan användas för vissa beräkningar, till exempel vikt utan komplett intag.
- **Bortraknad:** dagen har en tagg som räknas bort.

Statusen används av algoritmerna och visas diskret, till exempel som en punkt i Vecka och som ett mått på datakvalitet i Insikter.

### 2.12 Midjemått i söndagsgenomgången

Varannan vecka föreslår söndagsgenomgången att användaren mäter midjan. Det tar ett tryck att fylla i, och steget kan hoppas över.

---

## 3. Fas 7c – Insikter: översikt

Nya delar:

- **Utveckling → Insikter:** en ny vy med status, graf, förslag och detaljer
- **Söndagsgenomgången:** en sammanfattning av insikterna och veckans eventuella förslag
- **Veckorapporten:** insikterna överst
- **Programtypen stabilisering:** fullt stöd

**Insikter räknas hela tiden men presenteras en gång i veckan**, i söndagsgenomgången. Under Utveckling → Insikter kan användaren alltid se läget. Idag får inga nya insikter, eftersom den vyn ska förbli lugn.

---

## 4. Algoritmerna

Alla algoritmer skrivs som rena funktioner med tester och dokumenteras med formler i `docs/INSIKTER-ALGORITMER.md`. Konstanterna samlas på ett ställe.

### 4.1 Trendvikt

Den befintliga exponentiellt utjämnade trenden används oförändrad.

### 4.2 Takt

- Linjär regression på trendvikten över de senaste **21 dagarna**. Det kräver minst 14 dagar och minst 10 vägningar i perioden.
- **Resultat:** kg per vecka och procent av kroppsvikten per vecka, med ett ungefärligt 80-procentigt intervall.
- **För lite data:** visa "För lite data för att räkna takt än (X av 10 vägningar)".

### 4.3 Förbränning (adaptiv uppskattning)

Uppskattar användarens faktiska energiförbrukning utifrån energibalansen:

> förbränning ≈ genomsnittligt intag − (förändring i trendvikt × energitäthet) / antal dagar

- **Underlag:** bara dagar som är **kompletta** för intag (2.11), i ett rullande fönster på 21–28 dagar.
- **Energitäthet:** cirka 7 700 kcal/kg som utgångsvärde. De första 14 dagarna i ett nytt program, eller efter en stor ändring av intaget, viktas ned kraftigt eller räknas bort, eftersom viktförändringen då till stor del är vatten och glykogen.
- **Startvärde:** en formelberäkning (Mifflin–St Jeor med en aktivitetsfaktor från stegsnittet) om profilen innehåller kön, ålder och längd. Annars visas ingen uppskattning förrän data räcker.
- **Mjuk övergång:** uppskattningen glider gradvis från startvärdet mot det som datan visar, i takt med att datan blir fler. Den får ändras högst cirka ±150 kcal per vecka, så att den inte hoppar.
- **Resultat:** ett intervall, till exempel "≈ 2 650 kcal/dag (2 500–2 800)".
- **Systematiska fel:** om intagsuppskattningarna konsekvent är för låga eller för höga följer felet med in i förbränningssiffran. Det är avsiktligt, eftersom siffran då blir "förbränning enligt användarens egen bokföring", och det är den som är användbar för beslut. Förklara detta kort i gränssnittet under "Så räknas detta".
- **Förbränningen är inte ett primärt tal.** Den visas under Insikter som sekundär information och i veckorapporten.

### 4.4 Förväntat band

- Planerat intag (mitten av energimålet) jämförs med uppskattad förbränning, och det ger en förväntad viktförändring per vecka.
- I grafen visas det som ett **diskret band** från den senaste plan- eller måländringen, med den faktiska trenden ovanpå.
- Bandets bredd följer osäkerheten. Det räknas om varje vecka, eftersom förbränningen sjunker när vikten sjunker.
- Bandet är ingen dom. Ligger trenden utanför bandet är det en signal om att planen eller uppskattningarna behöver justeras.

### 4.5 Platå

- **Verklig platå:** taktens intervall innehåller 0 under minst **21 dagar**, datakvaliteten är god (till exempel minst 5 vägningar per vecka och minst 70 % kompletta dagar) och följsamheten är god.
- **Osäkert underlag:** som ovan, men med svag datakvalitet. Då visas det i stället för "platå", med vad som saknas.
- **Undantag:** om midjan har minskat under perioden ska insikten säga det, eftersom det kan vara muskeluppbyggnad och fettminskning samtidigt.

### 4.6 Prognos

- Gäller bara **nästa delmål** (till exempel 100 kg), aldrig slutmålet.
- **Visas bara** om det finns minst 28 dagars data och taktens intervall inte innehåller 0.
- **Visas som intervall:** "Troligen vecka 12–16 (mars–april)".
- **Visas bara under Insikter**, aldrig på Idag.
- När villkoren inte uppfylls: "Prognos visas när det finns mer data".

### 4.7 Observationer

Sakliga jämförelser mellan de senaste 14 dagarna och de 14 dagarna före. En observation visas när förändringen är tydlig, till exempel minst 20 % eller minst ett visst absolut värde:

- stegsnitt
- följsamhet
- alkohol (enheter och kcal)
- extra (antal och kcal)
- sömn, energi och hunger (när de registreras)
- antal dagar med vikt och antal kompletta dagar
- midja
- träningspass

**Inga orsakssamband påstås.** Exempel: "Stegen har minskat med 30 %", inte "Du går ner långsammare för att du går mindre".

### 4.8 Stabilisering

- **Programtypen stabilisering:** målet är att hålla vikten inom ett band runt målvikten. Förvalt är ±1,5 kg och det kan ändras.
- **Riktmärke för intaget:** uppskattad förbränning.
- **Förslag:**
  - Ligger trenden under bandet eller sjunker den stadigt föreslås ett ökat intag i steg om 100–150 kcal, inom rimliga nivåer.
  - Ligger trenden över bandet gäller förslagsordningen i 5.1.
- När ett viktnedgångsprogram når sitt mål föreslår appen att ett stabiliseringsprogram startas. Användaren godkänner.

### 4.9 Milstolpar

Stillsamma och sakliga. Inga animationer, troféer eller konfetti. Milstolparna kan stängas av i inställningarna.

- **Vikt:** trenden under nya hela 5 kg, eller ett delmål nått.
- **Kontinuitet:** totalt antal dagar med registrerad vikt (30, 100, 365). Det är **kumulativt**, aldrig i följd, så det finns inga streaks som bryts.
- **Kapacitet:** nytt bästa stegsnitt för en vecka, förbättring i ett fysiskt test, nytt längsta pass.
- **Visas** i söndagsgenomgången och under Insikter, aldrig som en avbrytande ruta.

---

## 5. Förslag för att komma tillbaka på spåret

### 5.1 Ordning

Förslagen följer en fast ordning. Det första villkoret som uppfylls avgör förslaget:

1. **Datakvalitet:** "Analysen blir säkrare med vikt fler dagar i veckan" eller "4 dagar saknar näring".
2. **Följsamhet:** "Följsamheten har sjunkit från 90 % till 70 %. Det enklaste är ofta att planera fler tillagningar för nästa vecka."
3. **Aktivitet:** "Stegsnittet har minskat från 7 400 till 5 200. Att komma tillbaka motsvarar ungefär X kcal per dag."
4. **Intag:** först när punkt 1–3 är uppfyllda. "Trenden har legat på −0,1 kg/vecka i 3 veckor med god följsamhet. Ett alternativ är att sänka energimålet med 150 kcal."

### 5.2 Regler

- **Högst ett aktivt förslag** åt gången.
- **Högst ett nytt förslag var 14:e dag**, och bara om det finns minst 21 dagars data sedan den senaste ändringen.
- **Golv för intaget:** förslag går aldrig under användarens golv. Förvalt är 1 500 kcal, valt av användaren och ändringsbart under Inställningar → Mål.
- **Maxtakt:** intaget föreslås aldrig sänkas om takten redan är cirka 1 % av kroppsvikten per vecka eller mer.
- **Proteinmålet sänks aldrig.** En sänkning tas från kolhydrater och fett.
- **Varje förslag visar varför** ("Därför föreslås detta"), med siffrorna det bygger på.
- **Svarsalternativ:** Godkänn, Avböj eller Påminn nästa vecka.
- **Godkända ändringar** blir en händelse som syns i grafen och i rapporten.
- **Ingen medicinsk rådgivning.** Ligger intaget nära golvet under en längre tid visas en saklig rad om att stämma av med läkare.

### 5.3 Utvärdering av ändringar

- **21 dagar efter en godkänd ändring:** "Efter att energimålet sänktes med 150 kcal den 1 december ändrades takten från −0,2 till −0,5 kg/vecka."
- **Om underlaget är för svagt:** säg det i stället.
- **Utvärderingarna sparas** och kan ses i en historik under Insikter.

---

## 6. Presentation

### 6.1 Utveckling → Insikter

Från överst till nederst:

1. **Status i en mening:** till exempel "Du går ner i en takt av −0,6 kg/vecka (−0,4 till −0,8), i linje med planen."
2. **Viktgraf:** trend, förväntat band, diskret målband, markeringar för plan- och måländringar och för taggade dagar.
3. **Aktivt förslag**, om det finns ett.
4. **Utvärdering av den senaste ändringen**, om det finns en.
5. **Observationer.**
6. **Prognos** till nästa delmål, eller texten om att den visas när det finns mer data.
7. **Förbränning** som intervall, sekundärt.
8. **Datakvalitet:** till exempel "Senaste 21 dagarna: 19 vägningar, 16 kompletta dagar".
9. **"Så räknas detta":** en kort, begriplig förklaring av metoderna.

### 6.2 Söndagsgenomgången

- **Steg 1 (Veckan som gått):** insikterna i kort form, plus eventuella milstolpar.
- **Det aktiva förslaget** presenteras här, med Godkänn, Avböj och Påminn nästa vecka.
- **Midjemåttet** varannan vecka (2.12).

### 6.3 Veckorapporten

Överst, efter målen:

- takt, förbränning och förväntat jämfört med faktiskt
- observationer
- aktivt förslag och utvärdering av den senaste ändringen
- datakvalitet
- taggade dagar

I kostavsnittet ingår extra och alkohol.

### 6.4 Grafik och ton

- Följ `DESIGNPRINCIPER.md` avsnitt 2 och 6.
- **Färger:** bandet i en ljus nyans av datafärgen. Ingen röd eller grön värdering.
- **Formuleringar:** "i linje med planen", "snabbare än planen", "långsammare än planen", aldrig "bra" eller "dåligt".

---

## 7. Kvalitetskrav och tester

- **Testscenarier med syntetiska data** för algoritmerna:
  - jämn nedgång
  - snabb vattennedgång de första två veckorna
  - platå med god data
  - platå med dålig data
  - systematiskt för lågt registrerat intag
  - sjukdagar som räknas bort
  - luckor i vägningarna
  - stabilisering inom och utanför bandet
- **Test för gränserna:** inget förslag går under golvet, ökar takten över maxtakten eller sänker proteinet.
- **Nya fält och tabeller:** ny databasversion, migrering, test som migrerar data från föregående version och återställning av äldre säkerhetskopior.
- **Konstanter och trösklar** samlas och dokumenteras, så att de kan justeras efter erfarenhet.

---

## 8. Senare (inte i 7b eller 7c)

- Genvägar på hemskärmen (manifest shortcuts)
- Timer i kokläget
- Streckkodsläsning för förpackade livsmedel (kräver nätverk)
- Påminnelser som notiser (kräver en riktig Android-app)
- Framstegsbilder

## 9. Medvetet utanför

Sociala funktioner, poäng och utmärkelser, AI-chatt i appen och direkt AI-integration (hälsodata ska inte lämna telefonen).
