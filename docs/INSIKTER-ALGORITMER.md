# Insikter – så räknas de

Fas 7c. Komplement till `docs/INSIKTER.md` (vad och varför). Här står hur. All logik ligger som rena funktioner i `src/insikter/`, med tester i `enheter.test.ts`, `scenarier.test.ts` och `forslag.test.ts`. Alla konstanter finns i `src/insikter/konstanter.ts`.

Grundregler: saknat värde är okänt (aldrig 0). Dagar som är markerade och räknas bort (sjuk och resa som standard) ingår inte i analysen. Appen ändrar aldrig mål själv – den föreslår, och användaren bestämmer.

## Dagdata (`dagdata.ts`)

En serie per dag byggs en gång: vikt, steg, datakvalitet (komplett / delvis / bortraknad), kcal (bara när intaget är komplett), följsamhet, sömn, energi, hunger, extra och alkohol. Indexerad per datum. Perioden är cirka 16 veckor + 6 veckor bakåt.

## Takt (`takt.ts`)

- Linjär regression på trendvikten vid vägningsdagarna de senaste **21 dagarna**.
- Kräver **minst 10 vägningar** och **minst 14 dagars spann**. Annars: ”X av 10 vägningar”.
- **Intervallet (80 %)** tas från de råa vägningarnas spridning kring sin regressionslinje: standardfelet för lutningen × t-värdet för n − 2 frihetsgrader × 7. Trendvärden hänger ihop med varandra och skulle ge ett för smalt intervall.
- **Golv för spridningen (`TAKT_MIN_SD_KG` = 0,2 kg):** spridningen kring linjen räknas som minst 0,2 kg, alltså standardfelet minst 0,2 / √Sxx (Sxx = summan av (dag − snittdag)²). Kroppsvikten varierar med vätska från dag till dag och vägs med en decimal, så helt likadana vägningar bevisar inte att takten är exakt känd. Vanlig data (0,3–0,5 kg) ligger över golvet. Samma golv gäller takten på de enskilda vägningarna (platån). Utan golvet gav konstant vikt ”±0,0 till ±0,0”; med golvet blir det ungefär −0,1 till +0,1 kg/vecka med 21 vägningar, och platån hittas fortfarande.
- Visas i kg/vecka och i procent av kroppsvikten.

## Följsamhet (`foljsamhet.ts`)

- Egen registrering: ja = 1, delvis = ½, nej = 0. Andelen av besvarade dagar.
- Med färre än 7 svar på 14 dagar (skalat efter periodens längd) används i stället andelen kompletta dagar som inte låg över energimålet.

## Förbränning (`forbranning.ts`)

- **Startvärde:** Mifflin–St Jeor (kön, ålder, längd, trendvikt) × aktivitetsfaktor efter stegsnittet de 14 dagarna före: under 5 000 → 1,2 · 5 000–7 499 → 1,3 · 7 500–9 999 → 1,4 · 10 000 eller mer → 1,5. Osäkerhet ±250 kcal (en standardavvikelse). Saknas kön, ålder eller längd finns inget startvärde.
- **Data:** snittintaget på dagar med komplett intag − lutningen på de råa vägningarna × 7 700 kcal/kg, de senaste 28 dagarna. Kräver minst 14 kompletta dagar. Osäkerheten kommer från intagets spridning och lutningens standardfel.
- **Golv för osäkerheten (`FORBRANNING_DATA_MIN_SD` = 50 kcal):** datans osäkerhet (en standardavvikelse) är aldrig mindre än 50 kcal. Förbränningen visas avrundad till 50 kcal, så datan får inte påstå större precision än så. Med golvet väger god data cirka 96 % mot startvärdets ±250, och 80-intervallet blir minst ±64 kcal. Utan golvet gav helt jämna data (samma vikt och samma intag varje dag) spridningen 0, och sammanvägningen nedan blev NaN.
- **Ogiltigt tal:** blir resultatet ändå inte ett ändligt tal används startvärdet ensamt, eller inget värde (okänt).
- **Uppstart räknas bort:** 14 dagar efter varje start av ett huvudprogram, och efter varje ändring av energimålets mitt med minst 300 kcal. Vätska ger då stora viktförändringar som inte är fett.
- **Sammanvägning:** start och data vägs ihop efter osäkerhet (inverterad varians). Med mer data tar datan gradvis över.
- **Vecka för vecka:** en punkt varje söndag (och i dag), högst 16 veckor bakåt. Varje punkt får ändras högst ±150 kcal från föregående. Allt räknas om från historiken – inget sparas.
- Visas avrundat till tiotal med intervall (≈ 80 %).

## Förväntat band (`band.ts`)

- **Ankare:** senaste av programmets start, ändrat energimål och ändrad målvikt (för stabilisering tidigast start + 14 dagar). Startpunkten är trendvikten den dagen.
- Varje dag: mitten flyttas (energimålets mitt − veckans förbränning) / 7 700 kg.
- Bredden: ±0,3 kg + 1,28 × (summerad osäkerhet i förbränningen) / 7 700. Bandet blir bredare ju längre från ankaret.
- Förlängs **14 dagar framåt** och märks som prognos (streckat i grafen).
- **Förväntat mot faktiskt:** förväntad takt = (energimålets mitt − förbränning) / 7 700 × 7. ”I linje med planen” när den ligger inom taktens intervall, annars snabbare eller långsammare.

## Platå (`plata.ts`)

- Takten för platån räknas på **de enskilda vägningarna**, inte på trendvikten. Trendvikten släpar efter, så platån syntes förut först 5–6 veckor efter att vikten slutat sjunka. Nu syns den efter cirka 3–4 veckor (19–31 dagar i testscenariot, median 21).
- Samma fönster och krav som takten: 21 dagar, minst 10 vägningar under minst 14 dagar.
- **Skydd mot avvikare:** en första regression, sedan tas vägningar bort som ligger mer än 3 × robust spridning från linjen (1,4826 × medianen av avvikelserna, minst 0,5 kg). Därefter räknas regressionen om.
- Frågan är om takten går att skilja från noll. Det prövas med ett **95-procentigt intervall**. Det 80-procentiga intervallet som visas för takten utesluter noll ungefär var fjärde dag även när vikten står helt still, så sju dagar i följd skulle nästan aldrig hålla.
- Platå när intervallet innehåller 0 i dag och har gjort det **varje dag de senaste 7 dagarna** (skydd mot fladder).
- Kräver dessutom minst 5 vägningar varje vecka i 21-dagarsfönstret, minst 70 % kompletta dagar och följsamhet minst 80 %. Annars ”osäkert underlag”, med vad som saknas.
- En långsam men verklig nedgång på 0,25 kg/vecka eller mer blir normalt ingen platå. Vid mycket långsam nedgång (cirka 0,15 kg/vecka) och mycket brus kan det bli platå – 21 dagar räcker då inte för att skilja den från noll.
- Har midjan minskat minst 1 cm under perioden nämns det.

## Prognos (`prognos.ts`)

- Bara vid viktnedgång. Mot **nästa hela 5 kg** mot målvikten (aldrig förbi målvikten).
- Kräver minst 28 dagars data och ett taktintervall som inte innehåller 0. Annars ”Prognos visas när det finns mer data.”
- Tiden räknas med intervallets båda gränser: ”troligen vecka 12–16 (mars–april)”. Skulle den långsamma gränsen ta mer än 104 veckor blir det ”tidigast vecka …”.

## Observationer (`observationer.ts`)

De senaste 14 dagarna (till och med i går) mot de 14 före. Neutrala meningar, inga orsaker. Visas bara när skillnaden är tydlig:

| Mått | Tröskel |
|---|---|
| Steg | minst 20 % och minst 1 000 steg |
| Följsamhet | minst 15 procentenheter |
| Alkohol | minst 3 drycker, minst 7 kompletta dagar i båda perioderna |
| Extra | minst 3 poster och minst 300 kcal (eller 20 %), minst 7 kompletta dagar i båda perioderna |
| Sömn | minst 0,5 timmar |
| Energi och hunger | minst 0,7 på skalan |
| Dagar med vikt, kompletta dagar | minst 3 dagar |
| Midja | minst 1 cm |
| Pass | minst 2 och minst 20 % |

## Stabilisering (`stabilisering.ts`)

- Bandet är målvikten ± `stabiliseringsbandKg` (förval 1,5 kg). Trenden jämförs: inom, under eller över.
- **De första 14 dagarna** efter starten räknas bort i bandkontrollen och för förslag: vikten stiger då av vätska när kolhydraterna ökar. Under tiden: ”Bandet följs upp från <datum>”.
- **Upptrappning:** när målvikten nås föreslås ett nytt stabiliseringsprogram. Energin höjs +150 kcal per vecka, högst 4 steg (är skillnaden större än 600 kcal delas den på 4). Sista steget är förbränningen avrundad till tiotal, ±100 kcal. Stegen sparas som energimål med kommande `fran`-datum. Ändras energimålet för hand tas de kommande stegen bort.

## Milstolpar (`milstolpar.ts`)

Härleds ur historiken, inget sparas: trenden under en ny hel 5 kg, målvikten nådd, 30/100/365/500/1 000 dagar med vikt, bästa stegvecka (minst 4 dagar med steg och minst 3 veckor tidigare att jämföra med), förbättrat test (bara testtyper med känd riktning) och längsta pass. Under Insikter visas de senaste 60 dagarna. Kan stängas av.

## Insamling (`insamling.ts`)

När datan inte räcker visas en rad per insikt: framsteg (”6 av 10 vägningar”) och ungefär när den blir tillgänglig. Tiden räknas från hur ofta det registrerats de senaste 14 dagarna (”om cirka 5 dagar”, ”om cirka 3 veckor”). Utan registreringar står det ”när vikt registreras” i stället för en gissning.

## Förslag (`forslag.ts`)

**Ordning** – det första som gäller blir förslaget:

1. *Starta stabilisering:* viktnedgång, trenden har nått målvikten och förbränningen är känd.
2. *Datakvalitet:* färre än 12 vägningar på 21 dagar, eller minst 4 av de senaste 7 dagarna utan komplett intag.
3. *Följsamhet:* under 80 % och sjunkit minst 15 procentenheter jämfört med de 14 dagarna före.
4. *Aktivitet:* stegsnittet har minskat minst 20 % och minst 1 000 steg. Visar ungefär hur många kcal det motsvarar (0,0005 kcal per steg och kg).
5. *Intag:* vid viktnedgång bara med god följsamhet (minst 80 %), när takten är långsammare än 0,25 % av kroppsvikten per vecka i 21 dagar. Sänkning 150 kcal. Vid stabilisering: över bandet → sänk, under → höj 150, sjunker stadigt under målvikten → höj 100. Höjningen stannar vid förbränningen + 200.

**Regler:**

- Nya förslag skapas bara i söndagsgenomgången. Högst ett väntande åt gången, högst ett nytt var 14:e dag och minst 21 dagars data sedan senaste ändring (programstart, ändrat energimål eller godkänt förslag).
- Energimålets lägre gräns går **aldrig under golvet** (förval 1 500 kcal, ändras under *Inställningar → Mål*, lägst 1 500 kcal). Blir sänkningen mindre än 50 kcal blir det inget förslag.
- **När ett förslag godkänns räknas det om** mot programmets energimål och golvet just då. Sänk/höj: samma ändring i kcal läggs på dagens mål, och en sänkning går aldrig under golvet. Stabilisering: upptrappningen räknas om från dagens mål mot samma slutvärde och börjar samma dag. Blir ändringen mindre än 50 kcal ändras inget och förslaget blir inaktuellt. Kvittot säger när förslaget räknats om.
- **Ingen sänkning** när takten redan är 1 % av kroppsvikten per vecka eller snabbare.
- **Proteinmålet ändras aldrig.**
- Har energimålet legat högst 100 kcal över golvet i 28 dagar visas en neutral rad om det.
- Ändringsförslag: Godkänn / Avböj / Påminn nästa vecka (visas igen efter 7 dagar). Tips: Uppfattat / Påminn nästa vecka. Allt kan ångras.
- Ett väntande förslag som inte längre stämmer markeras ”inte längre aktuellt” vid nästa söndagsgenomgång.

**Utvärdering:** 21 dagar efter ett godkänt förslag räknas takten om och jämförs med takten före: ”Efter att energimålet sänktes med 150 kcal den 17 februari 2027 ändrades takten från −0,1 till −0,4 kg/vecka.” Är underlaget för svagt står det i stället. Sparas på förslaget, en gång.
